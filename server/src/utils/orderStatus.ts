// The order status rules, in one place.
//
//   PENDING -> CONFIRMED -> PACKED -> SHIPPED -> DELIVERED
//      \___________\___________\______-> CANCELLED (only before shipping)
//
// A status can only move one step forward (no skipping), or to CANCELLED
// while the parcel has not left yet. DELIVERED and CANCELLED are final.
import type { OrderStatus } from "../generated/prisma/client.js";

export const STATUS_FLOW: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED"];

// Before shipping, an order can still be cancelled
export const CANCELLABLE: OrderStatus[] = ["PENDING", "CONFIRMED", "PACKED"];

// Which statuses an order may move to next
export function nextStatuses(current: OrderStatus): OrderStatus[] {
  const index = STATUS_FLOW.indexOf(current);
  const next: OrderStatus[] = [];
  if (index >= 0 && index < STATUS_FLOW.length - 1) next.push(STATUS_FLOW[index + 1]);
  if (CANCELLABLE.includes(current)) next.push("CANCELLED");
  return next;
}

export function canMove(from: OrderStatus, to: OrderStatus): boolean {
  return nextStatuses(from).includes(to);
}
