import { jsPDF } from "jspdf";
import { formatRsPlain, paiseToRupees, calculateBalance } from "./calculations";
import { formatDate } from "./utils";

// Shared helper to draw the CREVANTA PDF header banner
function drawHeader(doc, subtitle) {
  doc.setFillColor(48, 39, 53); // Midnight Plum
  doc.rect(0, 0, 210, 36, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CREVANTA", 20, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(206, 117, 93); // Burnt Clay
  doc.text(subtitle, 20, 27);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(`Generated: ${formatDate(new Date())}`, 190, 20, { align: "right" });
}

// Shared helper to draw one summary box
function drawSummaryBox(doc, x, y, label, value, isSuccess = false, isError = false) {
  doc.setFillColor(250, 246, 240);
  doc.rect(x, y, 53, 24, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(x, y, 53, 24, "S");

  doc.setTextColor(119, 113, 122);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.text(label, x + 4, y + 8);

  doc.setFontSize(12);
  if (isSuccess) {
    doc.setTextColor(85, 125, 101);
  } else if (isError) {
    doc.setTextColor(186, 85, 89);
  } else {
    doc.setTextColor(41, 38, 49);
  }
  doc.text(value, x + 4, y + 17);
}

/**
 * Download CREVANTA Financial Summary PDF
 */
export function generateFinancialSummaryPDF(reportData) {
  if (!reportData) return;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawHeader(doc, "CREATE. MANAGE. GROW. - FINANCIAL SUMMARY");

  const summary = reportData.summary || {};
  drawSummaryBox(doc, 20, 46, "TOTAL CONTRACT VALUE", formatRsPlain(summary.totalAgreedPaise || 0));
  drawSummaryBox(doc, 78.5, 46, "COLLECTED REVENUE", formatRsPlain(summary.totalPaidPaise || 0), true, false);
  drawSummaryBox(doc, 137, 46, "OUTSTANDING BALANCE", formatRsPlain(summary.outstandingPaise || 0), false, true);

  let y = 82;
  doc.setTextColor(48, 39, 53);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Project Financial Breakdown", 20, y);
  y += 5;

  doc.setFillColor(48, 39, 53);
  doc.rect(20, y, 170, 8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text("PROJECT", 24, y + 5.5);
  doc.text("CLIENT", 80, y + 5.5);
  doc.text("STATUS", 115, y + 5.5);
  doc.text("AGREED", 148, y + 5.5, { align: "right" });
  doc.text("COLLECTED", 170, y + 5.5, { align: "right" });
  doc.text("DUE", 188, y + 5.5, { align: "right" });
  y += 8;

  const projects = (reportData.projectEarnings || []).slice(0, 15);
  for (const item of projects) {
    doc.setDrawColor(233, 226, 220);
    doc.rect(20, y, 170, 7.5, "S");
    doc.setTextColor(41, 38, 49);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    doc.text(item.title.substring(0, 26), 24, y + 5);
    doc.text(item.client.substring(0, 18), 80, y + 5);
    doc.text(item.status, 115, y + 5);
    doc.text(formatRsPlain(item.agreedPaise), 148, y + 5, { align: "right" });
    doc.text(formatRsPlain(item.collectedPaise), 170, y + 5, { align: "right" });
    doc.text(formatRsPlain(item.duePaise), 188, y + 5, { align: "right" });
    y += 7.5;
  }

  doc.setFontSize(8);
  doc.setTextColor(119, 113, 122);
  doc.text("CREVANTA — Freelance Project & Client Management Platform.", 20, 280);
  doc.save(`CREVANTA_Financial_Report_${Date.now()}.pdf`);
}

/**
 * Download CREVANTA Project Summary PDF
 */
export function generateProjectSummaryPDF(project, tasks = [], deliverables = [], payments = []) {
  if (!project) return;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  drawHeader(doc, "CREATE. MANAGE. GROW. - PROJECT SUMMARY");

  const balance = calculateBalance(project.agreedAmount, payments);

  // Project Info Box
  doc.setFillColor(250, 246, 240);
  doc.rect(20, 44, 170, 38, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, 44, 170, 38, "S");

  doc.setTextColor(48, 39, 53);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(project.title.substring(0, 45), 25, 53);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(41, 38, 49);
  doc.text(`Client: ${project.client?.fullName || "Unassigned"}`, 25, 61);
  doc.text(`Status: ${project.status} | Priority: ${project.priority}`, 25, 68);
  doc.text(`Deadline: ${formatDate(project.deadline)} | Progress: ${project.progress || 0}%`, 25, 75);

  doc.text(`Agreed Fee: ${formatRsPlain(balance.agreedAmount)}`, 125, 61);
  doc.text(`Total Paid: ${formatRsPlain(balance.totalPaid)}`, 125, 68);
  doc.text(`Outstanding: ${formatRsPlain(balance.outstanding)}`, 125, 75);

  // Tasks List
  let y = 92;
  doc.setTextColor(48, 39, 53);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Tasks & Milestones (${tasks.length})`, 20, y);
  y += 5;

  for (const task of tasks.slice(0, 10)) {
    doc.setDrawColor(233, 226, 220);
    doc.rect(20, y, 170, 7, "S");
    doc.setTextColor(41, 38, 49);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.text(task.title.substring(0, 45), 24, y + 5);
    doc.text(task.type, 120, y + 5);
    doc.text(task.status, 150, y + 5);
    y += 7;
  }

  doc.setFontSize(8);
  doc.setTextColor(119, 113, 122);
  doc.text(`Generated by CREVANTA | Deliverables: ${deliverables.length} | Payments: ${payments.length}`, 20, 280);

  const safeTitle = project.title.replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`CREVANTA_Project_Summary_${safeTitle}.pdf`);
}

/**
 * Download filtered payment records as a real CSV file
 */
export function generatePaymentsCSV(payments = []) {
  if (!payments || payments.length === 0) {
    return false;
  }

  const headers = ["Date", "Reference", "Project", "Client", "Amount (INR)", "Type", "Method", "Notes"];
  const rows = payments.map((p) => [
    formatDate(p.paymentDate),
    `"${(p.referenceNumber || "").replace(/"/g, '""')}"`,
    `"${(p.project?.title || "").replace(/"/g, '""')}"`,
    `"${(p.project?.client?.fullName || "").replace(/"/g, '""')}"`,
    paiseToRupees(p.amount),
    p.paymentType,
    p.paymentMethod,
    `"${(p.notes || "").replace(/"/g, '""')}"`,
  ]);

  const csvText = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = `CREVANTA_Payments_${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return true;
}
