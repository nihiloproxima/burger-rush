import { describe, it, expect } from "vitest";
import { ICONS, drinkSvg } from "../src/assets/icons";

describe("icons", () => {
  it("exposes inline svg strings", () => {
    expect(typeof ICONS.bunTop).toBe("string");
    expect(ICONS.bunTop).toContain("<svg");
  });
  it("renders a drink svg for a known flavor", () => {
    const s = drinkSvg("cola", {});
    expect(s).toContain("<svg");
  });
});
