// Builds the PDF invoice for one checkout, using PDFKit.
// The PDF is drawn on the fly and streamed to the browser; nothing is saved.
//
// Note: PDFKit's built-in fonts can't draw the Taka sign, so amounts are
// written as "BDT 12,500".
import PDFDocument from "pdfkit";
import type { Writable } from "node:stream";
import type { CheckoutSummary } from "./checkout.service.js";

const METHOD_LABELS: Record<string, string> = {
  MOCK_CARD: "Card (demo)",
  BKASH: "bKash (demo)",
  NAGAD: "Nagad (demo)",
  CASH_ON_DELIVERY: "Cash on delivery",
};

const money = (n: number) => `BDT ${Math.round(n).toLocaleString("en-IN")}`;
const BLUE = "#2563eb";
const GREY = "#71717a";

export function writeInvoice(data: CheckoutSummary, customerEmail: string, out: Writable) {
  const doc = new PDFDocument({ size: "A4", margin: 50, info: { Title: `TechStore invoice ${data.orders[0].orderNumber}` } });
  doc.pipe(out);

  const left = 50;
  const right = doc.page.width - 50;
  const width = right - left;

  // ---- Header ----
  doc.fillColor(BLUE).fontSize(22).font("Helvetica-Bold").text("TechStore", left, 50);
  doc.fillColor(GREY).fontSize(9).font("Helvetica").text("Electronics marketplace · University project", left, 76);
  doc.fillColor("#000").fontSize(18).font("Helvetica-Bold").text("INVOICE", left, 50, { width, align: "right" });
  doc
    .fontSize(9)
    .font("Helvetica")
    .fillColor(GREY)
    .text(`Date: ${new Date(data.placedAt).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" })}`, left, 74, { width, align: "right" })
    .text(`Reference: ${data.checkoutId.slice(0, 8).toUpperCase()}`, { width, align: "right" });

  // ---- Bill to / payment ----
  let y = 120;
  doc.moveTo(left, y).lineTo(right, y).strokeColor("#e4e4e7").stroke();
  y += 14;
  const a = data.address;
  doc.fillColor(GREY).fontSize(8).font("Helvetica-Bold").text("DELIVER TO", left, y);
  doc.text("PAYMENT", left + width / 2, y);
  doc.fillColor("#000").font("Helvetica").fontSize(10);
  doc.text(
    [a.fullName, a.phone, a.line1, a.line2, `${a.city}${a.state ? `, ${a.state}` : ""} ${a.postalCode}`, a.country, customerEmail]
      .filter(Boolean)
      .join("\n"),
    left,
    y + 12,
    { width: width / 2 - 10 },
  );
  const paidText = data.paymentStatus === "PAID" ? "Paid" : "To be paid on delivery";
  doc.text(`${METHOD_LABELS[data.method] ?? data.method}\nStatus: ${paidText}`, left + width / 2, y + 12, { width: width / 2 });
  y = Math.max(doc.y, y + 90) + 16;

  // ---- One table per seller order ----
  const cols = { item: left, qty: left + 300, price: left + 350, total: left + 420 };
  for (const order of data.orders) {
    if (y > 680) {
      doc.addPage();
      y = 50;
    }
    doc.fillColor("#000").font("Helvetica-Bold").fontSize(11).text(`Order ${order.orderNumber}`, left, y);
    doc.font("Helvetica").fontSize(9).fillColor(GREY).text(`Sold by ${order.seller}`, left, y + 14);
    if (order.transactionId) doc.text(`Transaction ID: ${order.transactionId}`, left, y + 14, { width, align: "right" });
    y += 34;

    // Table header
    doc.rect(left, y, width, 18).fill("#f4f4f5");
    doc.fillColor(GREY).font("Helvetica-Bold").fontSize(8);
    doc.text("ITEM", cols.item + 6, y + 5);
    doc.text("QTY", cols.qty, y + 5, { width: 40, align: "right" });
    doc.text("UNIT PRICE", cols.price, y + 5, { width: 65, align: "right" });
    doc.text("AMOUNT", cols.total, y + 5, { width: right - cols.total - 6, align: "right" });
    y += 24;

    doc.font("Helvetica").fontSize(9).fillColor("#000");
    for (const item of order.items) {
      if (y > 740) {
        doc.addPage();
        y = 50;
      }
      const name = item.variantName !== "Default" ? `${item.title} (${item.variantName})` : item.title;
      doc.fillColor("#000").text(name, cols.item + 6, y, { width: 285 });
      const rowEnd = doc.y;
      doc.fillColor(GREY).fontSize(7.5).text(`SKU ${item.sku}`, cols.item + 6, rowEnd + 1);
      doc.fillColor("#000").fontSize(9);
      doc.text(String(item.quantity), cols.qty, y, { width: 40, align: "right" });
      doc.text(money(item.unitPrice), cols.price, y, { width: 65, align: "right" });
      doc.text(money(item.lineTotal), cols.total, y, { width: right - cols.total - 6, align: "right" });
      y = rowEnd + 16;
    }

    // Order totals
    const line = (label: string, value: string, bold = false) => {
      doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(9).fillColor("#000");
      doc.text(label, cols.price - 60, y, { width: 120 });
      doc.text(value, cols.total, y, { width: right - cols.total - 6, align: "right" });
      y += 14;
    };
    line("Items", money(order.subtotal));
    line("Delivery", order.shippingFee > 0 ? money(order.shippingFee) : "Free");
    line("Order total", money(order.total), true);
    y += 14;
  }

  // ---- Grand total ----
  doc.moveTo(left, y).lineTo(right, y).strokeColor("#e4e4e7").stroke();
  y += 10;
  doc.font("Helvetica-Bold").fontSize(13).fillColor("#000").text("Total", left, y);
  doc.text(money(data.total), left, y, { width, align: "right" });
  y += 30;

  // ---- Footer ----
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(GREY)
    .text(
      "This invoice was generated by a university demo project. Payments are simulated: no real money was charged.",
      left,
      Math.max(y, 760),
      { width, align: "center" },
    );

  doc.end();
}
