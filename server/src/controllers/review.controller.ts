// Review endpoints for logged-in shoppers (see services/review.service.ts for the rules)
import type { Request, Response } from "express";
import * as reviewService from "../services/review.service.js";

// GET /api/products/:slug/my-review
export async function mine(req: Request, res: Response) {
  res.json(await reviewService.getMyReview(req.user!.id, String(req.params.slug)));
}

// PUT /api/products/:slug/review { rating, title?, comment }
export async function save(req: Request, res: Response) {
  res.json(await reviewService.saveReview(req.user!.id, String(req.params.slug), req.body));
}

// DELETE /api/products/:slug/review
export async function remove(req: Request, res: Response) {
  res.json(await reviewService.deleteReview(req.user!.id, String(req.params.slug)));
}
