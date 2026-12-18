import type { Request, Response } from "express";
import * as checkoutService from "../services/checkout.service.js";
import { writeInvoice } from "../services/invoice.service.js";
import { prisma } from "../utils/prisma.js";

// POST /api/checkout/pay -> { checkoutId }
// A failed payment answers 402 with a message; the cart is left untouched.
export async function pay(req: Request, res: Response) {
  res.status(201).json(await checkoutService.pay(req.user!.id, req.body));
}

// GET /api/checkout/:checkoutId -> orders of one checkout (confirmation page)
export async function getOne(req: Request, res: Response) {
  res.json(await checkoutService.getCheckout(req.user!.id, String(req.params.checkoutId)));
}

// GET /api/checkout/:checkoutId/invoice -> PDF download
export async function invoice(req: Request, res: Response) {
  const data = await checkoutService.getCheckout(req.user!.id, String(req.params.checkoutId));
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="TechStore-invoice-${data.orders[0].orderNumber}.pdf"`);
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { email: true } });
  writeInvoice(data, user?.email ?? "", res);
}
