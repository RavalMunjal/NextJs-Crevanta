/**
 * Calculation Utilities for CREVANTA
 * Simple, readable functions with integer paise math for exact financial accuracy.
 */

/**
 * Convert Rupees to Integer Paise (1 INR = 100 Paise)
 * Storing integer paise avoids JavaScript floating-point rounding bugs.
 */
export function rupeesToPaise(rupees) {
  const num = Number(rupees);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

/**
 * Convert Integer Paise back to Rupees
 */
export function paiseToRupees(paise) {
  const num = Number(paise);
  if (isNaN(num)) return 0;
  return num / 100;
}

/**
 * Format currency to Indian Rupee (INR) format for UI display
 * Example: 500000 paise -> ₹5,000
 */
export function formatINR(amount, isPaise = true) {
  const inRupees = isPaise ? paiseToRupees(amount) : Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(inRupees);
}

/**
 * Format currency with "Rs." prefix for jsPDF (where ₹ glyph may not render)
 */
export function formatRsPlain(amount, isPaise = true) {
  const inRupees = isPaise ? paiseToRupees(amount) : Number(amount) || 0;
  return `Rs. ${inRupees.toLocaleString("en-IN")}`;
}

/**
 * Calculate Project Progress Percentage
 * Formula: (Completed Tasks & Milestones / Total Tasks & Milestones) * 100
 * Always clamped between 0 and 100. Returns 0 when there are no tasks.
 */
export function calculateProgress(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) {
    return 0;
  }

  const completedCount = tasks.filter((task) => task.status === "Completed").length;
  const percent = Math.round((completedCount / tasks.length) * 100);

  if (percent < 0) return 0;
  if (percent > 100) return 100;
  return percent;
}

/**
 * Determine Payment Status from agreed amount and total paid
 * Returns "Unpaid", "Partially Paid", or "Fully Paid"
 */
export function getPaymentStatus(agreedAmountPaise, totalPaidPaise) {
  const agreed = Number(agreedAmountPaise) || 0;
  const paid = Number(totalPaidPaise) || 0;

  if (agreed <= 0) {
    return "Fully Paid";
  }
  if (paid <= 0) {
    return "Unpaid";
  }
  if (paid >= agreed) {
    return "Fully Paid";
  }
  return "Partially Paid";
}

/**
 * Calculate total paid, outstanding balance, and payment status for a project
 */
export function calculateBalance(agreedAmountPaise, payments = []) {
  const agreed = Number(agreedAmountPaise) || 0;

  // Sum all valid payment amounts
  const totalPaid = payments.reduce((sum, item) => {
    return sum + (Number(item.amount) || 0);
  }, 0);

  // Outstanding balance cannot drop below zero
  const outstanding = Math.max(0, agreed - totalPaid);
  const status = getPaymentStatus(agreed, totalPaid);

  return {
    agreedAmount: agreed,
    totalPaid,
    outstanding,
    status,
  };
}

// Keep alias so existing callers continue working smoothly
export const calculatePaymentSummary = calculateBalance;
