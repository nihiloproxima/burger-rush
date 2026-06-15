import { describe, it, expect } from "vitest";
import { fmt, clamp } from "../src/core/util";
import { TOPPINGS, FLAVORS, SERVICE_TIME, SAVE_KEY, DEFAULT_UP } from "../src/config/data";

describe("util + data", () => {
  it("formats large numbers fr-FR style", () => {
    expect(fmt(999)).toBe("999");
    expect(fmt(15000)).toContain("k");
  });
  it("clamps", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-1, 0, 3)).toBe(0);
  });
  it("exposes stable game data", () => {
    expect(SERVICE_TIME).toBe(180);
    expect(SAVE_KEY).toBe("burgerRush.save.v1");
    expect(TOPPINGS.map((t) => t.k)).toEqual(["cheese", "salad", "tomato", "onion"]);
    expect(Object.keys(FLAVORS)).toContain("cola");
    expect(DEFAULT_UP.grill).toBe(1);
  });
});
