import assert from "node:assert";
import {
  rupeesToPaise,
  paiseToRupees,
  calculateProgress,
  getPaymentStatus,
  calculateBalance,
} from "../lib/calculations.js";
import {
  isValidEmail,
  isValidPhone,
  isValidHttpUrl,
  isOverdue,
} from "../lib/utils.js";

console.log("--- Starting CREVANTA Unit Calculation & Validation Tests ---");

// 1. Currency Conversion
assert.strictEqual(rupeesToPaise(5000), 500000);
assert.strictEqual(paiseToRupees(500000), 5000);
assert.strictEqual(rupeesToPaise(0), 0);
assert.strictEqual(rupeesToPaise("invalid"), 0);

// 2. Progress Calculation
assert.strictEqual(calculateProgress([]), 0);
assert.strictEqual(
  calculateProgress([
    { status: "Completed" },
    { status: "Completed" },
    { status: "To Do" },
    { status: "In Progress" },
  ]),
  50
);
assert.strictEqual(
  calculateProgress([
    { status: "Completed" },
    { status: "Completed" },
    { status: "To Do" },
    { status: "In Progress" },
    { status: "To Do" },
  ]),
  40
);
assert.strictEqual(
  calculateProgress([{ status: "Completed" }, { status: "Completed" }]),
  100
);

// 3. Payment Status & Balance Calculation
assert.strictEqual(getPaymentStatus(2000000, 0), "Unpaid");
assert.strictEqual(getPaymentStatus(2000000, 500000), "Partially Paid");
assert.strictEqual(getPaymentStatus(2000000, 2000000), "Fully Paid");
assert.strictEqual(getPaymentStatus(0, 0), "Fully Paid");

const balance = calculateBalance(2000000, [
  { amount: 500000 },
  { amount: 1500000 },
]);
assert.strictEqual(balance.agreedAmount, 2000000);
assert.strictEqual(balance.totalPaid, 2000000);
assert.strictEqual(balance.outstanding, 0);
assert.strictEqual(balance.status, "Fully Paid");

// 4. Input Validation Helpers
assert.strictEqual(isValidEmail("student@crevanta.in"), true);
assert.strictEqual(isValidEmail("bad-email"), false);
assert.strictEqual(isValidEmail(""), false);

assert.strictEqual(isValidPhone("+91 98200 11223"), true);
assert.strictEqual(isValidPhone(""), true); // optional
assert.strictEqual(isValidPhone("123"), false);

assert.strictEqual(isValidHttpUrl("https://drive.google.com/file/123"), true);
assert.strictEqual(isValidHttpUrl("ftp://invalid.com"), false);
assert.strictEqual(isValidHttpUrl(""), true); // optional

// 5. Overdue Detection
const yesterday = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
assert.strictEqual(isOverdue(yesterday, "In Progress"), true);
assert.strictEqual(isOverdue(yesterday, "Completed"), false);
assert.strictEqual(isOverdue(nextWeek, "In Progress"), false);

console.log("All CREVANTA unit calculation & validation tests passed!");
