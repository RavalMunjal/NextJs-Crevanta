import Payment from "@/models/Payment";
import Project from "@/models/Project";
import { paiseToRupees } from "@/lib/calculations";

// Simple lock variable so two payment requests at the exact same moment wait in line
let isSavingPayment = false;

function waitBriefly() {
  return new Promise((resolve) => setTimeout(resolve, 25));
}

/**
 * Check project balance and save a payment safely.
 * Prevents concurrent requests from exceeding the project's agreed amount.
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
  // Wait if another payment is currently being saved
  while (isSavingPayment) {
    await waitBriefly();
  }

  isSavingPayment = true;

  try {
    const project = await Project.findById(projectId);
    if (!project) {
      return { ok: false, status: 404, message: "Selected project does not exist" };
    }

    // Add up all existing payments for this project
    const existingPayments = await Payment.find({ project: projectId });
    let totalPaid = 0;
    for (const item of existingPayments) {
      totalPaid += Number(item.amount) || 0;
    }

    const agreed = Number(project.agreedAmount) || 0;
    const outstanding = Math.max(0, agreed - totalPaid);

    // Block overpayment
    if (amountPaise > outstanding) {
      const remainingRupees = paiseToRupees(outstanding);
      return {
        ok: false,
        status: 400,
        message: `Payment exceeds remaining balance (Rs. ${remainingRupees.toLocaleString("en-IN")})`,
      };
    }

    const payment = await Payment.create({
      project: projectId,
      amount: amountPaise,
      paymentDate,
      paymentMethod,
      paymentType,
      referenceNumber,
      notes,
    });

    return { ok: true, status: 201, payment };
  } finally {
    // Always release the lock even if an error happens
    isSavingPayment = false;
  }
}
