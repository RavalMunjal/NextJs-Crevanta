export function formatDate(dateString) {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateForInput(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

export function isOverdue(dueDate, status) {
  if (!dueDate) return false;
  if (status === "Completed" || status === "Approved" || status === "Cancelled") return false;

  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return false;

  due.setHours(23, 59, 59, 999);
  return due < new Date();
}

export function jsonResponse(success, message, data = null, status = 200) {
  return Response.json({ success, message, data }, { status });
}

export function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  const dotIndex = trimmed.lastIndexOf(".");
  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < trimmed.length - 1;
}

export function isValidPhone(phone) {
  if (!phone || !String(phone).trim()) return true;
  const digitsOnly = String(phone).replace(/[^0-9]/g, "");
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

export function isValidHttpUrl(url) {
  if (!url || !String(url).trim()) return true;
  const lower = String(url).trim().toLowerCase();
  return lower.startsWith("http://") || lower.startsWith("https://");
}

const STATUS_BADGES = {
  Completed: "bg-sage-light text-sage border-sage-border",
  Approved: "bg-sage-light text-sage border-sage-border",
  "Fully Paid": "bg-sage-light text-sage border-sage-border",
  "In Progress": "bg-plum/10 text-plum border-plum/20",
  Submitted: "bg-plum/10 text-plum border-plum/20",
  Planning: "bg-ivory-hover text-ink border-ivory-border",
  Pending: "bg-gold-light text-gold border-gold-border",
  "Partially Paid": "bg-gold-light text-gold border-gold-border",
  "Revision Required": "bg-crimson-light text-crimson border-crimson-border",
  Cancelled: "bg-crimson-light text-crimson border-crimson-border",
  Overdue: "bg-crimson-light text-crimson border-crimson-border",
  Unpaid: "bg-crimson-light text-crimson border-crimson-border",
  "On Hold": "bg-mauve-light text-mauve-dark border-mauve/30",
};

const PRIORITY_BADGES = {
  High: "bg-crimson-light text-crimson border-crimson-border",
  Medium: "bg-gold-light text-gold border-gold-border",
  Low: "bg-sage-light text-sage border-sage-border",
};

export function getStatusBadgeClasses(status) {
  return STATUS_BADGES[status] || "bg-ivory-hover text-ink-muted border-ivory-border";
}

export function getPriorityBadgeClasses(priority) {
  return PRIORITY_BADGES[priority] || "bg-ivory-hover text-ink-muted border-ivory-border";
}
