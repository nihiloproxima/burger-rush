import { describe, it, expect, beforeEach, vi } from "vitest";
import { G, resetGameState } from "../src/core/state";
import { saveGame, loadGame } from "../src/core/save";
import { SAVE_KEY } from "../src/config/defaults";

beforeEach(() => {
  const store: Record<string, string> = {};
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => (k in store ? store[k] : null),
    setItem: (k: string, v: string) => { store[k] = v; },
    removeItem: (k: string) => { delete store[k]; },
  });
  resetGameState();
});

describe("save", () => {
  it("round-trips money and level under the stable key", () => {
    G.money = 1234; G.level = 5; G.xp = 99;
    saveGame();
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();
    resetGameState();
    expect(G.money).toBe(0);
    loadGame();
    expect(G.money).toBe(1234);
    expect(G.level).toBe(5);
    expect(G.xp).toBe(99);
  });
});
