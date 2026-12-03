/**
 * Utility helper functions for CREVANTA
 */

/**
 * Format Date into readable string, e.g., "15 Oct 2026"
 */
export function formatDate(dateString) {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "N/A";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Format Date for HTML <input type="date"> (YYYY-MM-DD)
 */
export function formatDateForInput(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

/**
 * Check if a due date has passed while item is still incomplete
 */
export function isOverdue(dueDate, status) {
  if (!dueDate) return false;
  if (status === "Completed" || status === "Approved" || status === "Cancelled") {
    return false;
  }

  const due = new Date(dueDate);
  if (isNaN(due.getTime())) return false;

  const now = new Date();
  due.setHours(23, 59, 59, 999);
  return due < now;
}

/**
 * Standard API JSON response helper
 */
export function jsonResponse(success, message, data = null, status = 200) {
  return Response.json(
    {
      success,
      message,
      data,
    },
    { status }
  );
}

/**
 * Simple email validation helper
 */
export function isValidEmail(email) {
  if (!email || typeof email !== "string") return false;
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  const dotIndex = trimmed.lastIndexOf(".");
  return atIndex > 0 && dotIndex > atIndex + 1 && dotIndex < trimmed.length - 1;
}

/**
 * Simple phone validation helper (optional field: valid if empty or 7-15 digits)
 */
export function isValidPhone(phone) {
  if (!phone || !String(phone).trim()) return true;
  const digitsOnly = String(phone).replace(/[^0-9]/g, "");
  return digitsOnly.length >= 7 && digitsOnly.length <= 15;
}

/**
 * Simple HTTP/HTTPS URL validation helper
 */
export function isValidHttpUrl(url) {
  if (!url || !String(url).trim()) return true;
  const trimmed = String(url).trim().toLowerCase();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

/**
 * Status badge classes matching CREVANTA color palette
 */
export function getStatusBadgeClasses(status) {
  switch (status) {
    case "Completed":
    case "Approved":
    case "Fully Paid":
      return "bg-sage-light text-sage border-sage-border";
    case "In Progress":
    case "Submitted":
      return "bg-plum/10 text-plum border-plum/20";
    case "Planning":
      return "bg-ivory-hover text-ink border-ivory-border";
    case "Pending":
    case "Partially Paid":
      return "bg-gold-light text-gold border-gold-border";
    case "Revision Required":
    case "Cancelled":
    case "Overdue":
    case "Unpaid":
      return "bg-crimson-light text-crimson border-crimson-border";
    case "On Hold":
      return "bg-mauve-light text-mauve-dark border-mauve/30";
    default:
      return "bg-ivory-hover text-ink-muted border-ivory-border";
  }
}

/**
 * Priority badge classes matching CREVANTA color palette
 */
export function getPriorityBadgeClasses(priority) {
  switch (priority) {
    case "High":
      return "bg-crimson-light text-crimson border-crimson-border";
    case "Medium":
      return "bg-gold-light text-gold border-gold-border";
    case "Low":
      return "bg-sage-light text-sage border-sage-border";
    default:
      return "bg-ivory-hover text-ink-muted border-ivory-border";
  }
}
