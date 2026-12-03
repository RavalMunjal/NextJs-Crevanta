import mongoose from "mongoose";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import { paiseToRupees } from "@/lib/calculations";

/**
 * Simple in-memory per-project lock queue to serialize concurrent payment
 * writes within the same Node.js process, paired with a Mongoose transaction
 * when MongoDB runs as a replica set (e.g., MongoDB Atlas).
 */
const projectQueues = new Map();

function runWithProjectLock(projectId, taskFn) {
  const key = String(projectId);
  const previous = projectQueues.get(key) || Promise.resolve();

  const next = previous
    .catch(() => {})
    .then(() => taskFn())
    .finally(() => {
      if (projectQueues.get(key) === next) {
        projectQueues.delete(key);
      }
    });

  projectQueues.set(key, next);
  return next;
}

/**
 * Safely create a payment while preventing concurrent overpayments.
 */
export async function createPaymentSafely({
  projectId,
  amountPaise,
  paymentDate,
  paymentMethod,
  paymentType,
  referenceNumber,
  notes,
}) {
  return runWithProjectLock(projectId, async () => {
    const session = await mongoose.startSession();
    let createdPayment = null;

    try {
      // Attempt atomic transaction (works on MongoDB Atlas replica sets)
      await session.withTransaction(async () => {
        const projectRecord = await Project.findById(projectId).session(session);
        if (!projectRecord) {
          throw Object.assign(new Error("Selected project does not exist"), { status: 404 });
        }

        const existingPayments = await Payment.find({ project: projectId }).session(session);
        const totalPaidSoFar = existingPayments.reduce(
          (sum, item) => sum + (Number(item.amount) || 0),
          0
        );

        const agreedPaise = Number(projectRecord.agreedAmount) || 0;
        const outstandingPaise = Math.max(0, agreedPaise - totalPaidSoFar);

        if (amountPaise > outstandingPaise) {
          const outstandingRupees = paiseToRupees(outstandingPaise);
          throw Object.assign(
            new Error(
              `Payment amount exceeds outstanding balance (Rs. ${outstandingRupees.toLocaleString("en-IN")})`
            ),
            { status: 400 }
          );
        }

        const [doc] = await Payment.create(
          [
            {
              project: projectId,
              amount: amountPaise,
              paymentDate,
              paymentMethod,
              paymentType,
              referenceNumber,
              notes,
            },
          ],
          { session }
        );
        createdPayment = doc;
      });
    } catch (error) {
      // Fallback for standalone local MongoDB instances that do not support replica-set transactions
      const isStandaloneError =
        error?.code === 20 ||
        (error?.message && error.message.includes("Transaction numbers are only allowed on a replica set"));

      if (!isStandaloneError) {
        throw error;
      }

      const projectRecord = await Project.findById(projectId);
      if (!projectRecord) {
        throw Object.assign(new Error("Selected project does not exist"), { status: 404 });
      }

      const existingPayments = await Payment.find({ project: projectId });
      const totalPaidSoFar = existingPayments.reduce(
        (sum, item) => sum + (Number(item.amount) || 0),
        0
      );

      const agreedPaise = Number(projectRecord.agreedAmount) || 0;
      const outstandingPaise = Math.max(0, agreedPaise - totalPaidSoFar);

      if (amountPaise > outstandingPaise) {
        const outstandingRupees = paiseToRupees(outstandingPaise);
        throw Object.assign(
          new Error(
            `Payment amount exceeds outstanding balance (Rs. ${outstandingRupees.toLocaleString("en-IN")})`
          ),
          { status: 400 }
        );
      }

      createdPayment = await Payment.create({
        project: projectId,
        amount: amountPaise,
        paymentDate,
        paymentMethod,
        paymentType,
        referenceNumber,
        notes,
      });
    } finally {
      await session.endSession();
    }

    return createdPayment;
  });
}
