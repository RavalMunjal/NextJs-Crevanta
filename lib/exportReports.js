import { jsPDF } from "jspdf";
import { formatRsPlain, paiseToRupees, calculateBalance } from "./calculations";
import { formatDate } from "./utils";

// CREVANTA Color Palette RGB
const MIDNIGHT_PLUM = [48, 39, 53]; // #302735
const BURNT_CLAY = [206, 117, 93]; // #CE755D
const WARM_IVORY = [250, 246, 240]; // #FAF6F0
const DEEP_INK = [41, 38, 49]; // #292631
const MUTED_TAUPE = [119, 113, 122]; // #77717A
const BOTANICAL_SAGE = [85, 125, 101]; // #557D65
const MUTED_RED = [186, 85, 89]; // #BA5559

/**
 * Generate and download a CREVANTA Financial Summary PDF report
 */
export function generateFinancialSummaryPDF(reportData, filterInfo = {}) {
  if (!reportData) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // Header Banner
  doc.setFillColor(...MIDNIGHT_PLUM);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CREVANTA", 20, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...BURNT_CLAY);
  doc.text("CREATE. MANAGE. GROW. — FINANCIAL SUMMARY REPORT", 20, 28);

  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`Generated: ${formatDate(new Date())}`, 190, 18, { align: "right" });
  const scopeText =
    filterInfo.clientName || filterInfo.status || filterInfo.startDate || filterInfo.endDate
      ? "Scope: Filtered Analytics"
      : "Scope: All Business Records";
  doc.text(scopeText, 190, 26, { align: "right" });

  // Executive KPI Boxes
  const kpiY = 48;
  const summary = reportData.summary || {};

  // Box 1: Contract Value
  doc.setFillColor(...WARM_IVORY);
  doc.rect(20, kpiY, 53, 26, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, kpiY, 53, 26, "S");
  doc.setTextColor(...MUTED_TAUPE);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "bold");
  doc.text("TOTAL CONTRACT VALUE", 24, kpiY + 8);
  doc.setFontSize(12);
  doc.setTextColor(...DEEP_INK);
  doc.text(formatRsPlain(summary.totalAgreedPaise || 0), 24, kpiY + 18);

  // Box 2: Total Collected
  doc.setFillColor(...WARM_IVORY);
  doc.rect(78.5, kpiY, 53, 26, "F");
  doc.rect(78.5, kpiY, 53, 26, "S");
  doc.setTextColor(...MUTED_TAUPE);
  doc.setFontSize(7.5);
  doc.text("COLLECTED REVENUE", 82.5, kpiY + 8);
  doc.setFontSize(12);
  doc.setTextColor(...BOTANICAL_SAGE);
  doc.text(formatRsPlain(summary.totalPaidPaise || 0), 82.5, kpiY + 18);

  // Box 3: Outstanding Balance
  doc.setFillColor(...WARM_IVORY);
  doc.rect(137, kpiY, 53, 26, "F");
  doc.rect(137, kpiY, 53, 26, "S");
  doc.setTextColor(...MUTED_TAUPE);
  doc.setFontSize(7.5);
  doc.text("OUTSTANDING BALANCE", 141, kpiY + 8);
  doc.setFontSize(12);
  doc.setTextColor(...MUTED_RED);
  doc.text(formatRsPlain(summary.outstandingPaise || 0), 141, kpiY + 18);

  // Project Breakdown Table
  let currentY = 86;
  doc.setTextColor(...MIDNIGHT_PLUM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Project Financial Breakdown", 20, currentY);
  currentY += 5;

  doc.setFillColor(...MIDNIGHT_PLUM);
  doc.rect(20, currentY, 170, 8, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text("PROJECT", 24, currentY + 5.5);
  doc.text("CLIENT", 78, currentY + 5.5);
  doc.text("STATUS", 114, currentY + 5.5);
  doc.text("AGREED", 146, currentY + 5.5, { align: "right" });
  doc.text("COLLECTED", 168, currentY + 5.5, { align: "right" });
  doc.text("DUE", 188, currentY + 5.5, { align: "right" });
  currentY += 8;

  const projectList = (reportData.projectEarnings || []).slice(0, 14);
  projectList.forEach((p, idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 240);
    doc.rect(20, currentY, 170, 7.5, "F");
    doc.setDrawColor(233, 226, 220);
    doc.rect(20, currentY, 170, 7.5, "S");

    doc.setTextColor(...DEEP_INK);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);

    const titleStr = p.title.length > 26 ? p.title.substring(0, 24) + "..." : p.title;
    const clientStr = p.client.length > 18 ? p.client.substring(0, 16) + "..." : p.client;

    doc.text(titleStr, 24, currentY + 5);
    doc.text(clientStr, 78, currentY + 5);
    doc.text(p.status, 114, currentY + 5);
    doc.text(formatRsPlain(p.agreedPaise), 146, currentY + 5, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(...BOTANICAL_SAGE);
    doc.text(formatRsPlain(p.collectedPaise), 168, currentY + 5, { align: "right" });

    doc.setTextColor(...(p.duePaise > 0 ? MUTED_RED : BOTANICAL_SAGE));
    doc.text(formatRsPlain(p.duePaise), 188, currentY + 5, { align: "right" });

    currentY += 7.5;
  });

  // Top Client Earnings
  currentY += 10;
  if (currentY < 235) {
    doc.setTextColor(...MIDNIGHT_PLUM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Client Revenue Contribution", 20, currentY);
    currentY += 5;

    doc.setFillColor(...BURNT_CLAY);
    doc.rect(20, currentY, 170, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text("CLIENT / COMPANY", 24, currentY + 5.5);
    doc.text("TOTAL COLLECTED", 188, currentY + 5.5, { align: "right" });
    currentY += 8;

    const topClients = (reportData.clientEarnings || []).slice(0, 5);
    topClients.forEach((c, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 240);
      doc.rect(20, currentY, 170, 7, "F");
      doc.setDrawColor(233, 226, 220);
      doc.rect(20, currentY, 170, 7, "S");

      doc.setTextColor(...DEEP_INK);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(`${c.name} (${c.company})`, 24, currentY + 5);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(...BOTANICAL_SAGE);
      doc.text(formatRsPlain(c.totalEarnedPaise), 188, currentY + 5, { align: "right" });

      currentY += 7;
    });
  }

  // Footer
  const footerY = 278;
  doc.setDrawColor(233, 226, 220);
  doc.line(20, footerY, 190, footerY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED_TAUPE);
  doc.text(
    "CREVANTA — Freelance Project & Client Management Platform. Create. Manage. Grow.",
    20,
    footerY + 6
  );

  doc.save(`CREVANTA_Financial_Report_${Date.now()}.pdf`);
}

/**
 * Generate and download a CREVANTA Project Summary PDF
 */
export function generateProjectSummaryPDF(
  project,
  tasks = [],
  deliverables = [],
  payments = []
) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const balance = calculateBalance(project.agreedAmount, payments);

  // Header Banner
  doc.setFillColor(...MIDNIGHT_PLUM);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CREVANTA", 20, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...BURNT_CLAY);
  doc.text("CREATE. MANAGE. GROW. — PROJECT SUMMARY REPORT", 20, 28);

  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(`Generated: ${formatDate(new Date())}`, 190, 22, { align: "right" });

  // Project & Financial Summary Box
  doc.setFillColor(...WARM_IVORY);
  doc.rect(20, 46, 170, 42, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, 46, 170, 42, "S");

  doc.setTextColor(...MIDNIGHT_PLUM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(project.title.substring(0, 48), 26, 56);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...DEEP_INK);
  doc.text(`Client: ${project.client?.fullName || "Unassigned"}`, 26, 64);
  doc.text(`Status: ${project.status} | Priority: ${project.priority}`, 26, 71);
  doc.text(`Deadline: ${formatDate(project.deadline)} | Progress: ${project.progress || 0}%`, 26, 78);

  doc.text(`Agreed Fee: ${formatRsPlain(balance.agreedAmount)}`, 125, 64);
  doc.setTextColor(...BOTANICAL_SAGE);
  doc.text(`Total Paid: ${formatRsPlain(balance.totalPaid)}`, 125, 71);
  doc.setTextColor(...(balance.outstanding > 0 ? MUTED_RED : BOTANICAL_SAGE));
  doc.text(`Outstanding: ${formatRsPlain(balance.outstanding)}`, 125, 78);

  // Tasks Section
  let currentY = 98;
  doc.setTextColor(...MIDNIGHT_PLUM);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text(`Tasks & Milestones (${tasks.length})`, 20, currentY);
  currentY += 5;

  doc.setFillColor(...MIDNIGHT_PLUM);
  doc.rect(20, currentY, 170, 7.5, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text("TITLE", 24, currentY + 5);
  doc.text("TYPE", 108, currentY + 5);
  doc.text("STATUS", 136, currentY + 5);
  doc.text("DUE DATE", 166, currentY + 5);
  currentY += 7.5;

  if (tasks.length === 0) {
    doc.setTextColor(...MUTED_TAUPE);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(8.5);
    doc.text("No tasks or milestones recorded.", 24, currentY + 6);
    currentY += 10;
  } else {
    tasks.slice(0, 10).forEach((t, idx) => {
      doc.setFillColor(idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 240);
      doc.rect(20, currentY, 170, 7, "F");
      doc.setDrawColor(233, 226, 220);
      doc.rect(20, currentY, 170, 7, "S");

      doc.setTextColor(...DEEP_INK);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(t.title.substring(0, 42), 24, currentY + 5);
      doc.text(t.type, 108, currentY + 5);
      doc.text(t.status, 136, currentY + 5);
      doc.text(formatDate(t.dueDate), 166, currentY + 5);
      currentY += 7;
    });
  }

  // Payments Section
  currentY += 8;
  if (currentY < 235) {
    doc.setTextColor(...MIDNIGHT_PLUM);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`Payment History (${payments.length})`, 20, currentY);
    currentY += 5;

    doc.setFillColor(...BURNT_CLAY);
    doc.rect(20, currentY, 170, 7.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(8);
    doc.text("DATE", 24, currentY + 5);
    doc.text("TYPE", 65, currentY + 5);
    doc.text("METHOD", 102, currentY + 5);
    doc.text("REFERENCE", 136, currentY + 5);
    doc.text("AMOUNT", 186, currentY + 5, { align: "right" });
    currentY += 7.5;

    if (payments.length === 0) {
      doc.setTextColor(...MUTED_TAUPE);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.text("No payments recorded yet.", 24, currentY + 6);
    } else {
      payments.slice(0, 6).forEach((pmt, idx) => {
        doc.setFillColor(idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 246, idx % 2 === 0 ? 255 : 240);
        doc.rect(20, currentY, 170, 7, "F");
        doc.setDrawColor(233, 226, 220);
        doc.rect(20, currentY, 170, 7, "S");

        doc.setTextColor(...DEEP_INK);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.text(formatDate(pmt.paymentDate), 24, currentY + 5);
        doc.text(pmt.paymentType, 65, currentY + 5);
        doc.text(pmt.paymentMethod, 102, currentY + 5);
        doc.text(pmt.referenceNumber || "-", 136, currentY + 5);

        doc.setFont("helvetica", "bold");
        doc.setTextColor(...BOTANICAL_SAGE);
        doc.text(formatRsPlain(pmt.amount), 186, currentY + 5, { align: "right" });
        currentY += 7;
      });
    }
  }

  // Footer
  const footerY = 278;
  doc.setDrawColor(233, 226, 220);
  doc.line(20, footerY, 190, footerY);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...MUTED_TAUPE);
  doc.text(
    `Generated by CREVANTA | Deliverables Tracked: ${deliverables.length}`,
    20,
    footerY + 6
  );

  const safeTitle = project.title.replace(/[^a-zA-Z0-9_-]/g, "_");
  doc.save(`CREVANTA_Project_Summary_${safeTitle}.pdf`);
}

/**
 * Generate and download a real CSV file containing filtered payment records
 * Returns true if exported, false if empty.
 */
export function generatePaymentsCSV(payments = []) {
  if (!payments || payments.length === 0) {
    return false;
  }

  const headers = [
    "Payment Date",
    "Reference Number",
    "Project Title",
    "Client Name",
    "Amount (INR)",
    "Payment Type",
    "Payment Method",
    "Notes",
  ];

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

  const csvContent = [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `CREVANTA_Payments_Report_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}
