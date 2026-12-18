// Unit tests for the cart total and delivery charge rules.
import { describe, expect, it } from "vitest";
import { cartTotals, DELIVERY_CHARGE, FREE_DELIVERY_ABOVE } from "./pricing.js";

describe("cart total", () => {
  it("adds up price x quantity", () => {
    const t = cartTotals([
      { price: 1000, salePrice: null, quantity: 2 },
      { price: 500, salePrice: null, quantity: 1 },
    ]);
    expect(t.subtotal).toBe(2500);
    expect(t.discount).toBe(0);
    expect(t.itemCount).toBe(3);
    expect(t.total).toBe(2600); // + 100 delivery
  });

  it("shows the saving from sale prices as a discount", () => {
    const t = cartTotals([{ price: 10000, salePrice: 8500, quantity: 2 }]);
    expect(t.subtotal).toBe(20000);
    expect(t.discount).toBe(3000);
    expect(t.total).toBe(17000); // delivery is free
  });

  it("mixes sale and regular items", () => {
    const t = cartTotals([
      { price: 3000, salePrice: 2500, quantity: 1 },
      { price: 1000, salePrice: null, quantity: 3 },
    ]);
    expect(t.subtotal).toBe(6000);
    expect(t.discount).toBe(500);
    expect(t.total).toBe(5500);
  });
});

describe("delivery charge", () => {
  it("is 100 BDT for small orders", () => {
    const t = cartTotals([{ price: 1200, salePrice: null, quantity: 1 }]);
    expect(t.delivery).toBe(DELIVERY_CHARGE);
    expect(t.total).toBe(1300);
  });

  it("is free above 5000 BDT", () => {
    const t = cartTotals([{ price: FREE_DELIVERY_ABOVE + 1, salePrice: null, quantity: 1 }]);
    expect(t.delivery).toBe(0);
    expect(t.total).toBe(5001);
  });

  it("still charges at exactly 5000 BDT", () => {
    const t = cartTotals([{ price: 5000, salePrice: null, quantity: 1 }]);
    expect(t.delivery).toBe(100);
  });

  it("uses the price AFTER discount for the free-delivery limit", () => {
    // 6000 regular, but 5400 after a sale: still free (above 5000)
    expect(cartTotals([{ price: 6000, salePrice: 5400, quantity: 1 }]).delivery).toBe(0);
    // 5200 regular, 4800 after a sale: now below the limit, so it costs 100
    expect(cartTotals([{ price: 5200, salePrice: 4800, quantity: 1 }]).delivery).toBe(100);
  });

  it("tells how much more is needed for free delivery", () => {
    const t = cartTotals([{ price: 4200, salePrice: null, quantity: 1 }]);
    expect(t.amountForFreeDelivery).toBe(800);
    expect(cartTotals([{ price: 9000, salePrice: null, quantity: 1 }]).amountForFreeDelivery).toBe(0);
  });

  it("an empty cart costs nothing", () => {
    const t = cartTotals([]);
    expect(t.delivery).toBe(0);
    expect(t.total).toBe(0);
  });
});
