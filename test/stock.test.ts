import { describe, it, expect, beforeEach } from "vitest";
import { resetGameState, G } from "../src/core/state";
import { forecast, stockHas } from "../src/game/stock";

beforeEach(() => resetGameState());

describe("stock", () => {
  it("forecast returns need estimates", () => {
    const f = forecast();
    expect(f).toBeTruthy();
    expect(f).toHaveProperty("need");
    // real shape: { estClients: number, need: { steak, bun, fries, soda } }
    expect(typeof f.estClients).toBe("number");
    expect(typeof f.need.steak).toBe("number");
    expect(typeof f.need.bun).toBe("number");
    expect(typeof f.need.fries).toBe("number");
    expect(typeof f.need.soda).toBe("number");
    // at level 1: estClients clamps to 40 (very busy service),
    // steak/bun = ceil(40 * 1.06) = 43
    expect(f.estClients).toBe(40);
    expect(f.need.steak).toBe(43);
    expect(f.need.bun).toBe(43);
  });
  it("stockHas is true when stock tracking is off (fresh level 1)", () => {
    // stockOn() returns G.level >= 2; at fresh level 1, stockOn() is false,
    // so stockHas always returns true (no stock depletion tracked).
    expect(stockHas("steak")).toBe(true);
  });
});
