// Order endpoints for customers, sellers and admins.
// Each handler first works out the caller's scope (whose orders they may
// see), then calls the shared order service.
import type { Request, Response } from "express";
import * as orderService from "../services/order.service.js";
import { getSellerId } from "../services/sellerProduct.service.js";
import { orderQuerySchema } from "../validators/order.schemas.js";
import type { Scope } from "../services/order.service.js";

async function customerScope(req: Request): Promise<Scope> {
  return { kind: "customer", userId: req.user!.id };
}
async function sellerScope(req: Request): Promise<Scope> {
  return { kind: "seller", sellerId: await getSellerId(req.user!.id) };
}
async function adminScope(): Promise<Scope> {
  return { kind: "admin" };
}

// Builds the four handlers (list, get, change status) for one kind of user
function handlers(getScope: (req: Request) => Promise<Scope>) {
  return {
    async list(req: Request, res: Response) {
      res.json(await orderService.listOrders(await getScope(req), orderQuerySchema.parse(req.query)));
    },
    async getOne(req: Request, res: Response) {
      res.json({ order: await orderService.getOrder(await getScope(req), String(req.params.id)) });
    },
    async updateStatus(req: Request, res: Response) {
      const { status, note } = req.body;
      const order = await orderService.changeStatus(await getScope(req), String(req.params.id), status, note, req.user!.id);
      res.json({ order });
    },
  };
}

export const customer = {
  ...handlers(customerScope),
  // POST /api/orders/:id/cancel { reason? }
  async cancel(req: Request, res: Response) {
    const order = await orderService.changeStatus(
      await customerScope(req),
      String(req.params.id),
      "CANCELLED",
      req.body.reason ? `Cancelled by customer: ${req.body.reason}` : "Cancelled by customer",
      req.user!.id,
    );
    res.json({ order });
  },
};
export const seller = handlers(sellerScope);
export const admin = handlers(adminScope);
