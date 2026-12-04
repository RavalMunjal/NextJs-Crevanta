import Payment from "@/models/Payment";
import Project from "@/models/Project";
import { paiseToRupees } from "@/lib/calculations";

// Simple flag so two simultaneous payment requests wait in line and cannot overpay
let isSavingPayment = false;

function waitBriefly() {
  return new Promise((resolve) => setTimeout(resolve, 25));
}

export async function createPaymentSafely({
  projectId,
  amountPaise,
  paymentDate,
  paymentMethod,
  paymentType,
  referenceNumber,
  notes,
}) {
  while (isSavingPayment) {
    await waitBriefly();
  }

  isSavingPayment = true;
  try {
    const project = await Project.findById(projectId);
    if (!project) {
      return { ok: false, status: 404, message: "Selected project does not exist" };
    }

    const existingPayments = await Payment.find({ project: projectId });
    let totalPaid = 0;
    for (const item of existingPayments) {
      totalPaid += Number(item.amount) || 0;
    }

    const agreed = Number(project.agreedAmount) || 0;
    const outstanding = Math.max(0, agreed - totalPaid);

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
    isSavingPayment = false;
  }
}
