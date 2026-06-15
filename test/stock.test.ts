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
    // at level 1 (spawnBase: max(3.6, 10.0-level*0.5) = 9.5, avgInt = 10.45):
    // estClients = clamp(round((300-8)/10.45)+2, 4, 40) = 30
    // pSO = clamp(.30-.012, .12, .30) = .288
    // avgBurg = (1-.288)*(1+min(.4,.06)) = .712*1.06 = .75472
    // steak/bun = ceil(30 * .75472) = 23
    expect(f.estClients).toBe(30);
    expect(f.need.steak).toBe(23);
    expect(f.need.bun).toBe(23);
  });
  it("stockHas is true when stock tracking is off (fresh level 1)", () => {
    // stockOn() returns G.level >= 2; at fresh level 1, stockOn() is false,
    // so stockHas always returns true (no stock depletion tracked).
    expect(stockHas("steak")).toBe(true);
  });
});
