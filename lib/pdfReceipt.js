import { jsPDF } from "jspdf";
import { formatRsPlain } from "./calculations";
import { formatDate } from "./utils";

export function generatePaymentReceiptPDF(payment) {
  if (!payment) return;

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const project = payment.project || {};
  const client = project.client || {};
  const refNo = payment.referenceNumber || String(payment._id || "REC").slice(-8).toUpperCase();

  doc.setFillColor(48, 39, 53);
  doc.rect(0, 0, 210, 36, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("CREVANTA", 20, 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(206, 117, 93);
  doc.text("CREATE. MANAGE. GROW. - PAYMENT RECEIPT", 20, 27);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.text(`Receipt Ref: ${refNo}`, 190, 18, { align: "right" });
  doc.text(`Date: ${formatDate(new Date())}`, 190, 26, { align: "right" });

  doc.setFillColor(250, 246, 240);
  doc.rect(20, 46, 170, 38, "F");
  doc.setDrawColor(233, 226, 220);
  doc.rect(20, 46, 170, 38, "S");

  doc.setTextColor(48, 39, 53);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("CLIENT DETAILS", 25, 55);
  doc.text("PROJECT DETAILS", 110, 55);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(41, 38, 49);
  doc.text(client.fullName || "Client", 25, 63);
  doc.text(client.company || "Independent", 25, 70);
  doc.text(client.email || "", 25, 77);
  doc.text((project.title || "Freelance Project").substring(0, 34), 110, 63);
  doc.text(`Status: ${project.status || "Active"}`, 110, 70);
  doc.text(`Agreed Fee: ${formatRsPlain(project.agreedAmount || 0)}`, 110, 77);

  doc.setFillColor(48, 39, 53);
  doc.rect(20, 96, 170, 9, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("DATE", 25, 102);
  doc.text("TYPE", 65, 102);
  doc.text("METHOD", 102, 102);
  doc.text("REFERENCE", 135, 102);
  doc.text("AMOUNT", 185, 102, { align: "right" });

  doc.setFillColor(255, 255, 255);
  doc.rect(20, 105, 170, 13, "F");
  doc.rect(20, 105, 170, 13, "S");
  doc.setTextColor(41, 38, 49);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(formatDate(payment.paymentDate), 25, 113);
  doc.text(`${payment.paymentType} Payment`, 65, 113);
  doc.text(payment.paymentMethod, 102, 113);
  doc.text(payment.referenceNumber || "N/A", 135, 113);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(85, 125, 101);
  doc.text(formatRsPlain(payment.amount), 185, 113, { align: "right" });

  if (payment.notes) {
    doc.setFont("helvetica", "italic");
    doc.setTextColor(119, 113, 122);
    doc.text(`Notes: ${payment.notes}`, 25, 128);
  }

  doc.setFillColor(250, 246, 240);
  doc.rect(112, 142, 78, 25, "F");
  doc.setDrawColor(206, 117, 93);
  doc.rect(112, 142, 78, 25, "S");
  doc.setTextColor(41, 38, 49);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.text("Total Paid:", 117, 151);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(48, 39, 53);
  doc.text(formatRsPlain(payment.amount), 185, 160, { align: "right" });

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(119, 113, 122);
  doc.text("Thank you for partnering with CREVANTA.", 20, 280);

  doc.save(`CREVANTA_Receipt_${refNo}.pdf`);
}
