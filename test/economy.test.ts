import { describe, it, expect, beforeEach } from "vitest";
import { resetGameState, G } from "../src/core/state";
import { orderValue, makeOrder } from "../src/game/economy";

beforeEach(() => resetGameState());

describe("economy", () => {
  it("makeOrder returns a well-formed order", () => {
    const o = makeOrder();
    expect(o).toBeTruthy();
    expect(typeof o).toBe("object");
    expect(Array.isArray(o.burgers)).toBe(true);
    // orders may have 0 burgers (drink-only / fries-only customers)
    expect(o.burgers.length).toBeGreaterThanOrEqual(0);
    expect(typeof o.fries).toBe("number");
    // soda is either 0 or a string flavor name
    expect(o.soda === 0 || typeof o.soda === "string").toBe(true);
    // sodaN = number of drinks (0 when no soda)
    expect(typeof o.sodaN).toBe("number");
    expect(o.soda === 0 ? o.sodaN === 0 : o.sodaN >= 1).toBe(true);
  });

  it("makeOrder always produces at least one item across many samples", () => {
    for (let i = 0; i < 200; i++) {
      const o = makeOrder();
      const items = o.burgers.length + o.fries + (o.sodaN || 0);
      expect(items).toBeGreaterThanOrEqual(1);
    }
  });

  it("orderValue computes the exact expected value for a minimal order (no toppings, no sides)", () => {
    // At fresh-reset G: G.up.price=0, G.prestige=0
    // priceMult() = (1 + 0*0.2) * (1 + 0*0.25) = 1.0
    // 1 burger, no toppings: bv=13, kinds=1
    // No fries, no soda → no +12 bonus
    // Math.round(13 * 1.0) = 13
    const order = { burgers: [{ cheese: false, salad: false, tomato: false, onion: false }], fries: 0, soda: 0 };
    expect(orderValue(order)).toBe(13);
  });

  it("orderValue computes the exact expected value for a full-combo order (burger+fries+soda, no toppings)", () => {
    // At fresh-reset G: priceMult() = 1.0
    // 1 burger: bv=13, kinds=1
    // fries: v+=8=21, kinds=2
    // soda: v+=6=27, kinds=3
    // kinds===3: v+=12=39
    // Math.round(39 * 1.0) = 39
    const order = { burgers: [{ cheese: false, salad: false, tomato: false, onion: false }], fries: 1, soda: 'cola' };
    expect(orderValue(order)).toBe(39);
  });

  it("orderValue reflects priceMult when G.up.price > 0", () => {
    G.up.price = 1; // priceMult = (1 + 1*0.2) * (1 + 0*0.25) = 1.2
    // 1 burger, no toppings: bv=13, kinds=1, no bonus
    // Math.round(13 * 1.2) = Math.round(15.6) = 16
    const order = { burgers: [{ cheese: false, salad: false, tomato: false, onion: false }], fries: 0, soda: 0 };
    expect(orderValue(order)).toBe(16);
  });

  it("orderValue is a positive number for any makeOrder() output", () => {
    const o = makeOrder();
    expect(orderValue(o)).toBeGreaterThan(0);
  });

  it("orderValue includes topping values correctly (cheese = +3)", () => {
    // 1 burger with cheese only: bv = 13 + 3 = 16, kinds=1, priceMult=1.0
    // Math.round(16 * 1.0) = 16
    const order = { burgers: [{ cheese: true, salad: false, tomato: false, onion: false }], fries: 0, soda: 0 };
    expect(orderValue(order)).toBe(16);
  });
});
