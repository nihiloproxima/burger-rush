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
    // at level 1 (HTML spawnBase: max(3.6, 8.0-level*0.22) = 7.78, avgInt = 8.558):
    // estClients = clamp(round((300-8)/8.558)+2, 4, 40) = 36
    // steak/bun = ceil(36 * 1.06) = 39
    expect(f.estClients).toBe(36);
    expect(f.need.steak).toBe(39);
    expect(f.need.bun).toBe(39);
  });
  it("stockHas is true when stock tracking is off (fresh level 1)", () => {
    // stockOn() returns G.level >= 2; at fresh level 1, stockOn() is false,
    // so stockHas always returns true (no stock depletion tracked).
    expect(stockHas("steak")).toBe(true);
  });
});
