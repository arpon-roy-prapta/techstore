// Cart money maths in one place (checkout will use the same function).
//
//   subtotal = sum of regular prices x quantity
//   discount = how much the sale prices save
//   delivery = free when the discounted amount is above 5,000 BDT, otherwise 100 BDT
//   total    = subtotal - discount + delivery

export const FREE_DELIVERY_ABOVE = 5000;
export const DELIVERY_CHARGE = 100;

export type PricedLine = { price: number; salePrice: number | null; quantity: number };

export function cartTotals(lines: PricedLine[]) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
  const discount = lines.reduce((sum, l) => sum + (l.salePrice != null ? (l.price - l.salePrice) * l.quantity : 0), 0);
  const afterDiscount = subtotal - discount;

  // No delivery charge for an empty cart, or for orders above the free-delivery limit
  const delivery = lines.length === 0 || afterDiscount > FREE_DELIVERY_ABOVE ? 0 : DELIVERY_CHARGE;

  return {
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal,
    discount,
    delivery,
    total: afterDiscount + delivery,
    freeDeliveryAbove: FREE_DELIVERY_ABOVE,
    // How far the cart is from the free-delivery limit (0 = already free)
    amountForFreeDelivery: delivery > 0 ? Math.max(0, FREE_DELIVERY_ABOVE - afterDiscount) : 0,
  };
}
