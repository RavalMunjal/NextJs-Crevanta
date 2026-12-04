// Money is stored in integer paise (1 Rupee = 100 Paise) to avoid decimal bugs

export function rupeesToPaise(rupees) {
  const num = Number(rupees);
  if (isNaN(num)) return 0;
  return Math.round(num * 100);
}

export function paiseToRupees(paise) {
  const num = Number(paise);
  if (isNaN(num)) return 0;
  return num / 100;
}

export function formatINR(amount, isPaise = true) {
  const rupees = isPaise ? paiseToRupees(amount) : Number(amount) || 0;
  return `₹${Math.round(rupees).toLocaleString("en-IN")}`;
}

export function formatRsPlain(amount, isPaise = true) {
  const rupees = isPaise ? paiseToRupees(amount) : Number(amount) || 0;
  return `Rs. ${rupees.toLocaleString("en-IN")}`;
}

export function calculateProgress(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) return 0;

  let completedCount = 0;
  for (const task of tasks) {
    if (task.status === "Completed") completedCount += 1;
  }

  const percent = Math.round((completedCount / tasks.length) * 100);
  if (percent < 0) return 0;
  if (percent > 100) return 100;
  return percent;
}

export function getPaymentStatus(agreedAmountPaise, totalPaidPaise) {
  const agreed = Number(agreedAmountPaise) || 0;
  const paid = Number(totalPaidPaise) || 0;

  if (agreed <= 0 || paid >= agreed) return "Fully Paid";
  if (paid <= 0) return "Unpaid";
  return "Partially Paid";
}

export function calculateBalance(agreedAmountPaise, payments = []) {
  const agreed = Number(agreedAmountPaise) || 0;

  let totalPaid = 0;
  for (const item of payments) {
    totalPaid += Number(item.amount) || 0;
  }

  const outstanding = Math.max(0, agreed - totalPaid);
  const status = getPaymentStatus(agreed, totalPaid);

  return { agreedAmount: agreed, totalPaid, outstanding, status };
}

export const calculatePaymentSummary = calculateBalance;
