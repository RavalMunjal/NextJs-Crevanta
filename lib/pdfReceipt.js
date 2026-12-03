import { jsPDF } from "jspdf";
import { formatRsPlain } from "./calculations";
import { formatDate } from "./utils";

/**
 * Generate and download a styled CREVANTA Payment Receipt PDF
 */
export function generatePaymentReceiptPDF(payment) {
  if (!payment) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  // CREVANTA Palette RGB
  const midnightPlum = [48, 39, 53]; // #302735
  const burntClay = [206, 117, 93]; // #CE755D
  const warmIvory = [250, 246, 240]; // #FAF6F0
  const deepInk = [41, 38, 49]; // #292631
  const mutedTaupe = [119, 113, 122]; // #77717A
  const botanicalSage = [85, 125, 101]; // #557D65

  // 1. Header Banner
  doc.setFillColor(...midnightPlum);
  doc.rect(0, 0, 210, 38, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CREVANTA", 20, 19);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...burntClay);
  doc.text("CREATE. MANAGE. GROW. — PAYMENT RECEIPT", 20, 28);

  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  const receiptRef = payment.referenceNumber || payment._id?.slice(-8).toUpperCase() || "REC";
  doc.text(`Receipt Ref: ${receiptRef}`, 190, 18, { align: "right" });
  doc.text(`Generated: ${formatDate(new Date())}`, 190, 26, { align: "right" });

  // 2. Client & Project Container
  doc.setFillColor(...warmIvory);
  doc.rect(20, 48, 170, 42, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, 48, 170, 42, "S");

  doc.setTextColor(...midnightPlum);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("CLIENT DETAILS", 26, 58);
  doc.text("PROJECT DETAILS", 112, 58);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);

  const clientName = payment.project?.client?.fullName || "Client";
  const clientCompany = payment.project?.client?.company || "Independent Client";
  const clientEmail = payment.project?.client?.email || "";

  doc.setTextColor(...deepInk);
  doc.text(clientName, 26, 66);
  doc.setTextColor(...mutedTaupe);
  doc.text(clientCompany, 26, 73);
  if (clientEmail) doc.text(clientEmail, 26, 80);

  const projectTitle = payment.project?.title || "Freelance Project";
  doc.setTextColor(...deepInk);
  doc.text(projectTitle.substring(0, 34), 112, 66);
  doc.setTextColor(...mutedTaupe);
  doc.text(`Status: ${payment.project?.status || "Active"}`, 112, 73);
  doc.text(`Contract Fee: ${formatRsPlain(payment.project?.agreedAmount || 0)}`, 112, 80);

  // 3. Payment Table
  const startY = 102;
  doc.setFillColor(...midnightPlum);
  doc.rect(20, startY, 170, 10, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("PAYMENT DATE", 25, startY + 6.5);
  doc.text("TYPE", 65, startY + 6.5);
  doc.text("METHOD", 100, startY + 6.5);
  doc.text("REFERENCE", 132, startY + 6.5);
  doc.text("AMOUNT", 185, startY + 6.5, { align: "right" });

  doc.setFillColor(255, 255, 255);
  doc.rect(20, startY + 10, 170, 14, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, startY + 10, 170, 14, "S");

  doc.setTextColor(...deepInk);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(formatDate(payment.paymentDate), 25, startY + 18.5);
  doc.text(`${payment.paymentType} Payment`, 65, startY + 18.5);
  doc.text(payment.paymentMethod, 100, startY + 18.5);
  doc.text(payment.referenceNumber || "N/A", 132, startY + 18.5);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(...botanicalSage);
  doc.text(formatRsPlain(payment.amount), 185, startY + 18.5, { align: "right" });

  if (payment.notes) {
    doc.setTextColor(...mutedTaupe);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.text(`Notes: ${payment.notes}`, 25, startY + 34);
  }

  // 4. Total Receipt Summary Box
  const totalBoxY = 148;
  doc.setFillColor(...warmIvory);
  doc.rect(112, totalBoxY, 78, 28, "F");
  doc.setDrawColor(...burntClay);
  doc.rect(112, totalBoxY, 78, 28, "S");

  doc.setTextColor(...deepInk);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Total Received:", 117, totalBoxY + 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...midnightPlum);
  doc.text(formatRsPlain(payment.amount), 185, totalBoxY + 21, { align: "right" });

  // 5. Footer
  const footerY = 260;
  doc.setDrawColor(233, 226, 220);
  doc.line(20, footerY, 190, footerY);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mutedTaupe);
  doc.text(
    "CREVANTA — Freelance Project & Client Management Platform. Create. Manage. Grow.",
    20,
    footerY + 7
  );
  doc.text(
    "Educational Demonstration Receipt — Fictional Project & Financial Records.",
    20,
    footerY + 13
  );

  const safeRef = (payment.referenceNumber || payment._id?.slice(-6) || "receipt").replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `CREVANTA_Receipt_${safeRef}.pdf`;
  doc.save(filename);
}
