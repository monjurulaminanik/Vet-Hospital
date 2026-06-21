import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

type InvoiceItem = { description: string; qty: number; unit_price: number; discount: number; subtotal: number };
type Invoice = {
  invoice_no: string | null;
  created_at: string;
  source_type: string;
  subtotal: number; discount_total: number; tax: number; grand_total: number;
  paid_amount: number; due_amount: number; payment_status: string; payment_method: string | null;
  owners?: { name: string; phone: string | null; address: string | null } | null;
  pets?: { name: string; species: string | null } | null;
  invoice_items?: InvoiceItem[];
};

export function downloadInvoicePdf(inv: Invoice) {
  const doc = new jsPDF();
  doc.setFontSize(18); doc.text("Sylhet Pet Care", 14, 18);
  doc.setFontSize(10); doc.text("Hospital Management — Invoice", 14, 24);
  doc.setFontSize(11);
  doc.text(`Invoice #: ${inv.invoice_no ?? "—"}`, 140, 18);
  doc.text(`Date: ${new Date(inv.created_at).toLocaleDateString()}`, 140, 24);

  doc.setFontSize(10);
  doc.text(`Bill To: ${inv.owners?.name ?? "—"}`, 14, 38);
  if (inv.owners?.phone) doc.text(`Phone: ${inv.owners.phone}`, 14, 44);
  if (inv.owners?.address) doc.text(`Addr:  ${inv.owners.address}`, 14, 50);
  if (inv.pets?.name) doc.text(`Pet: ${inv.pets.name} (${inv.pets.species ?? ""})`, 14, 56);
  doc.text(`Source: ${inv.source_type}`, 140, 38);

  autoTable(doc, {
    startY: 64,
    head: [["Description", "Qty", "Unit", "Disc", "Subtotal"]],
    body: (inv.invoice_items ?? []).map((i) => [
      i.description, String(i.qty),
      Number(i.unit_price).toFixed(2),
      Number(i.discount).toFixed(2),
      Number(i.subtotal).toFixed(2),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [120, 70, 40] },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let y = (doc as any).lastAutoTable.finalY + 8;
  const right = 196;
  const line = (label: string, val: string) => {
    doc.text(label, 140, y); doc.text(val, right, y, { align: "right" }); y += 6;
  };
  line("Subtotal:", Number(inv.subtotal).toFixed(2));
  line("Discount:", Number(inv.discount_total).toFixed(2));
  line("Tax:", Number(inv.tax).toFixed(2));
  doc.setFont("helvetica", "bold");
  line("Grand Total:", Number(inv.grand_total).toFixed(2));
  doc.setFont("helvetica", "normal");
  line("Paid:", Number(inv.paid_amount).toFixed(2));
  line("Due:", Number(inv.due_amount).toFixed(2));
  line("Status:", `${inv.payment_status}${inv.payment_method ? " · " + inv.payment_method : ""}`);

  doc.save(`invoice-${inv.invoice_no ?? "draft"}.pdf`);
}
