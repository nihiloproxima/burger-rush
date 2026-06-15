// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

// ---- DOM + environment shims (jsdom gaps, NOT port bugs) ----
function injectGameMarkup() {
  const html = readFileSync(resolve(__dirname, "../index.html"), "utf8");
  // Grab the whole <div id="game">…</div> block and inject it into the body.
  const start = html.indexOf('<div id="game">');
  const end = html.indexOf("</body>");
  const slice = html.slice(start, end).replace(/<script[\s\S]*?<\/script>/g, "");
  document.body.innerHTML = slice;
}

function installShims() {
  // rAF / cAF: jsdom doesn't provide them.
  (globalThis as any).requestAnimationFrame = (cb: any) =>
    setTimeout(() => cb((globalThis.performance || { now: () => 0 }).now()), 0);
  (globalThis as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
  // Element.prototype.animate: jsdom lacks the Web Animations API.
  if (typeof (Element.prototype as any).animate !== "function") {
    (Element.prototype as any).animate = function () {
      return { onfinish: null, cancel() {}, finished: Promise.resolve() };
    };
  }
  // performance: jsdom usually has it, but guard anyway.
  if (typeof (globalThis as any).performance === "undefined") {
    (globalThis as any).performance = { now: () => 0 };
  }
  // localStorage is provided by jsdom; stub if missing.
  if (typeof (globalThis as any).localStorage === "undefined") {
    const store: Record<string, string> = {};
    (globalThis as any).localStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => { store[k] = String(v); },
      removeItem: (k: string) => { delete store[k]; },
      clear: () => { for (const k of Object.keys(store)) delete store[k]; },
    };
  }
  // AudioContext is already guarded in the game (no-op without it) — do nothing.
}

let D: any;

beforeAll(async () => {
  injectGameMarkup();
  installShims();
  // Import main.ts AFTER the DOM + shims exist so its top-level bootstrap runs.
  await import("../src/main.ts");
  D = (window as any).BRDEBUG;
});

describe("runtime smoke", () => {
  it("boots via main.ts and exposes BRDEBUG", () => {
    expect(D).toBeTruthy();
    // Sanity: a few expected hooks are present.
    expect(typeof D.startService).toBe("function");
    expect(typeof D.spawnCustomer).toBe("function");
    expect(typeof D.tick).toBe("function");
  });

  it("starts a service and runs the loop", () => {
    D.resetSave?.();
    D.startService();
    expect(D.S).toBeTruthy();
    expect(D.S.running).toBe(true);
  });

  it("spawns a customer", () => {
    const before = D.S.customers.length;
    D.spawnCustomer();
    expect(D.S.customers.length).toBe(before + 1);
    const c = D.S.customers[D.S.customers.length - 1];
    // Customer id field is `id`; order shape is { burgers:[...], fries, soda }.
    expect(typeof c.id).toBe("number");
    expect(Array.isArray(c.order.burgers)).toBe(true);
  });

  it("ticks many times without throwing", () => {
    expect(() => {
      for (let i = 0; i < 200; i++) D.tick(0.05);
    }).not.toThrow();
    expect(D.S).toBeTruthy();
  });

  it("drives a full burger order: grill -> montage -> deliver -> served++", () => {
    // Fresh, controlled service so the order is deterministic (plain burger only).
    D.resetSave?.();
    D.startService();
    const S = D.S;

    // Make a customer whose order is a single PLAIN burger (no toppings/fries/soda),
    // so a plain grilled-steak burger satisfies it and `served` increments.
    D.spawnCustomer();
    const c = S.customers[S.customers.length - 1];
    c.order = { burgers: [{ cheese: false, salad: false, tomato: false, onion: false }], fries: 0, soda: 0 };
    c.filledB = [false];
    c.filledF = 0;
    c.filledS = 0;
    const cid = c.id;

    // 1) Raw steak on the grill.
    expect(() => D.dropRawSteak()).not.toThrow();
    const gi0 = S.grill.findIndex((x: any) => x);
    expect(gi0).toBeGreaterThanOrEqual(0);
    expect(S.grill[gi0]).toBeTruthy();

    // 2) Turn the grill on.
    D.toggleGrill();
    expect(S.grillOn).toBe(true);

    // 3) Cook: phase A -> (flip) -> B -> ready. The player must flip after side A.
    //    Drive time, flipping via grillTap when side A is done, until a slot is ready.
    let readyIdx = -1;
    for (let i = 0; i < 600 && readyIdx < 0; i++) {
      D.tick(0.1);
      for (let g = 0; g < S.grill.length; g++) {
        const s = S.grill[g];
        if (!s) continue;
        if (s.phase === "ready") { readyIdx = g; break; }
        // grillSide() base is 5s; flip once side A has cooked enough.
        if (s.phase === "A" && s.t >= 5) D.grillTap(g);
      }
    }
    expect(readyIdx).toBeGreaterThanOrEqual(0);
    expect(S.grill[readyIdx].phase).toBe("ready");

    // 4) Bun on montage plate 0, then the cooked steak.
    expect(() => D.dropBun(0)).not.toThrow();
    expect(S.montage[0]).toBeTruthy();
    expect(S.montage[0].bun).toBe(true);

    expect(() => D.dropSteakToPlate(readyIdx, 0)).not.toThrow();
    expect(S.montage[0].steak).toBe(true);
    expect(S.grill[readyIdx]).toBe(null);

    // 5) Deliver the assembled burger to the customer.
    const servedBefore = S.served;
    expect(() => D.dropBurger(0, cid)).not.toThrow();

    // The montage plate is consumed on delivery.
    expect(S.montage[0]).toBe(null);
    // Burger-only order => customer fully served, served increments, customer removed.
    expect(S.served).toBe(servedBefore + 1);
    expect(S.customers.find((x: any) => x.id === cid)).toBeUndefined();
  });

  // helper: spawn a customer whose order is exactly one plain burger
  function spawnBurgerCustomer() {
    D.spawnCustomer();
    const c = D.S.customers[D.S.customers.length - 1];
    c.order = { burgers: [{ cheese: false, salad: false, tomato: false, onion: false }], fries: 0, soda: 0, sodaN: 0 };
    c.filledB = [false]; c.filledF = 0; c.filledS = 0;
    return c;
  }

  it("commis de cuisine places a raw steak on the grill and cooks it to ready", () => {
    D.resetSave?.(); D.startService();
    const S = D.S;
    D.G.staff.cook = 1;        // hire the commis
    S.grillOn = true;          // grill powered (like the auto-fryer needs the fryer on)
    S.cookT = 0;               // commis action due now
    spawnBurgerCustomer();     // a burger is needed, so the commis has work

    // First commis action should PLACE a raw steak (the bug: it placed nothing).
    D.tick(0.05);
    expect(S.grill.some((s: any) => s)).toBe(true);

    // It should then flip + cook the steak all the way to 'ready' on its own.
    // (a ready steak later burns if nobody collects it — that's normal, so track
    //  whether it reached 'ready' at any point rather than at the very end.)
    let everReady = false;
    for (let i = 0; i < 500; i++) { D.tick(0.05); if (S.grill.some((s: any) => s && s.phase === "ready")) everReady = true; }
    expect(everReady).toBe(true);
  });

  it("auto-bun upgrade plates a bun on the montage when a burger is needed", () => {
    D.resetSave?.(); D.startService();
    const S = D.S;
    D.G.up.autobun = 1;
    spawnBurgerCustomer();
    expect(S.montage.every((m: any) => !m)).toBe(true);

    D.tick(0.05);
    expect(S.montage.some((m: any) => m && m.bun)).toBe(true);
  });
});
