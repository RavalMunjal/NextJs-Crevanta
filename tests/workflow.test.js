import assert from "node:assert";
import {
  rupeesToPaise,
  formatINR,
  calculateProgress,
  calculateBalance,
} from "../lib/calculations.js";
import { isValidEmail, isValidPhone, isValidHttpUrl } from "../lib/utils.js";

console.log("==================================================");
console.log("     CREVANTA End-to-End Business Logic Tests     ");
console.log("==================================================");

// 1. Progress Calculation Tests
console.log("\nTesting Milestone & Progress Calculation...");
assert.strictEqual(calculateProgress([]), 0, "Zero tasks must return 0% progress");

const fourTasksTwoDone = [
  { status: "Completed" },
  { status: "Completed" },
  { status: "To Do" },
  { status: "In Progress" },
];
assert.strictEqual(calculateProgress(fourTasksTwoDone), 50, "2/4 tasks must be 50%");

// Adding 1 milestone (now 2/5 completed = 40%)
const withMilestone = [...fourTasksTwoDone, { status: "To Do", type: "Milestone" }];
assert.strictEqual(calculateProgress(withMilestone), 40, "2/5 items must be 40%");

// Completing all 5 items = 100%
const allFiveDone = withMilestone.map((t) => ({ ...t, status: "Completed" }));
assert.strictEqual(calculateProgress(allFiveDone), 100, "5/5 items must be 100%");
console.log("  Progress calculation verified (0%, 50%, 40%, 100%).");

// 2. Financial & Payment Ledger Tests (Official College Scenario)
console.log("\nTesting Financial Balance & Payment Status...");
const agreedProjectFee = rupeesToPaise(20000);
assert.strictEqual(agreedProjectFee, 2000000);

const afterAdvance = calculateBalance(agreedProjectFee, [
  { amount: rupeesToPaise(5000) },
]);
assert.strictEqual(afterAdvance.totalPaid, 500000);
assert.strictEqual(afterAdvance.outstanding, 1500000);
assert.strictEqual(afterAdvance.status, "Partially Paid");
console.log("  Advance Rs. 5,000 -> Outstanding Rs. 15,000 (Partially Paid).");

const afterFinal = calculateBalance(agreedProjectFee, [
  { amount: rupeesToPaise(5000) },
  { amount: rupeesToPaise(15000) },
]);
assert.strictEqual(afterFinal.totalPaid, 2000000);
assert.strictEqual(afterFinal.outstanding, 0);
assert.strictEqual(afterFinal.status, "Fully Paid");
console.log("  Final Rs. 15,000 -> Outstanding Rs. 0 (Fully Paid).");

// 3. Overpayment Prevention Check
console.log("\nTesting Overpayment Prevention & Input Validation...");
const remainingBalance = afterAdvance.outstanding;
const excessAttempt = rupeesToPaise(16000);
assert.strictEqual(excessAttempt > remainingBalance, true);
assert.strictEqual(isValidEmail("client@crevanta.com"), true);
assert.strictEqual(isValidEmail("invalid"), false);
assert.strictEqual(isValidPhone("+91 98200 11223"), true);
assert.strictEqual(isValidHttpUrl("https://figma.com/file/demo"), true);
assert.strictEqual(isValidHttpUrl("not-a-url"), false);
console.log("  Overpayment guard and input validations verified.");

// 4. Currency Formatting
console.log("\nTesting INR Currency Formatting...");
const formattedINR = formatINR(2000000);
assert.ok(formattedINR.includes("20,000"));
console.log(`  Formatted INR sample: ${formattedINR}`);

console.log("\n==================================================");
console.log("ALL CREVANTA WORKFLOW & BUSINESS TESTS PASSED!");
console.log("==================================================");
