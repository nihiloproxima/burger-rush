import { describe, it, expect, beforeEach } from "vitest";
import { G, resetGameState, createService, getS, setS, burnLimit, maxQueue } from "../src/core/state";
import { DEFAULT_UP, SERVICE_TIME, DEFAULT_STOCK } from "../src/config/defaults";

describe("state", () => {
  beforeEach(() => resetGameState());
  it("G starts at defaults", () => {
    expect(G.money).toBe(0);
    expect(G.level).toBe(1);
    expect(G.up.grill).toBe(DEFAULT_UP.grill);
  });
  it("createService builds a fresh service object", () => {
    const s = createService();
    expect(s.time).toBe(SERVICE_TIME);
  });
  it("setS/getS round-trips", () => {
    const s = createService();
    setS(s);
    expect(getS()).toBe(s);
  });
  it("derived helpers compute from G", () => {
    expect(typeof burnLimit()).toBe("number");
    expect(typeof maxQueue()).toBe("number");
  });
});

describe("légumes en stock", () => {
  beforeEach(() => resetGameState());
  it("le stock par défaut inclut tomate, salade, oignon à 0", () => {
    expect(DEFAULT_STOCK.tomato).toBe(0);
    expect(DEFAULT_STOCK.salad).toBe(0);
    expect(DEFAULT_STOCK.onion).toBe(0);
  });
});
