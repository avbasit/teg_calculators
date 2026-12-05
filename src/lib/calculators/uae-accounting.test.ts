import { describe, expect, it } from "vitest";
import { AC_GROUPS, AC_SERVICES, acItem, computeAcQuote, DEFAULT_AC_INPUT, type AcInput } from "./uae-accounting";

/** Tick services: id → optional overrides. */
function pick(choices: Record<string, { price?: number; qty?: number }>): AcInput {
  const items: AcInput["items"] = {};
  for (const [id, o] of Object.entries(choices)) {
    const base = acItem(DEFAULT_AC_INPUT, id);
    items[id] = { selected: true, price: o.price ?? base.price, qty: o.qty ?? base.qty };
  }
  return { items };
}

describe("UAE Accounting & Financial Services (Accounting Services Pricing.xlsx)", () => {
  it("lists every service from the sheet with its column D price", () => {
    expect(AC_SERVICES).toHaveLength(42);
    expect(AC_GROUPS.map((g) => g.services.length)).toEqual([3, 7, 1, 9, 8, 4, 3, 1, 4, 2]);
    expect(AC_SERVICES.reduce((s, x) => s + x.price, 0)).toBe(
      5555 + 7777 + 9999 + 4000 + 500 + 900 + 1200 + 1500 + 2500 + 3500 + 1200 + 0 + 1000 + 2000 + 3000 + 2000 + 2000 + 2000 + 3000 + 3000 +
        1000 + 1500 + 2000 + 1500 + 2500 + 1500 + 2500 + 1000 + 1000 + 2000 + 15000 + 10000 + 2000 + 1800 + 2500 + 2500 + 5000 + 5000 +
        4500 + 4500 + 5250 + 3200,
    );
    expect(new Set(AC_SERVICES.map((s) => s.id)).size).toBe(42);
  });

  it("is empty until a service is ticked", () => {
    expect(computeAcQuote(DEFAULT_AC_INPUT)).toMatchObject({ currency: "AED", stages: [], total: 0 });
  });

  it("groups one-time, first-year recurring and on-occurrence fees, then adds 5% VAT", () => {
    const q = computeAcQuote(pick({ "vat-registration": {}, "ct-registration": {}, "monthly-15": {}, software: {}, "vat-filing-other": {}, "fta-amendments": {} }));
    expect(q.stages.map((s) => [s.id, s.subtotal])).toEqual([
      ["once", 3000],
      ["recurring", 900 * 12 + 1200 + 1500 * 4],
      ["occurrence", 1000],
      ["vat", 1100],
    ]);
    expect(q.total).toBe(23100);
  });

  it("uses edited prices and quantities", () => {
    const q = computeAcQuote(pick({ "monthly-50": { price: 1400, qty: 6 }, "fta-amendments": { qty: 3 } }));
    expect(q.stages.map((s) => s.subtotal)).toEqual([8400, 3000, 570]);
    expect(q.stages[0].lines[0]).toMatchObject({ unit: 1400, qty: 6, detail: "6 × months", timeline: "Per month" });
    expect(q.total).toBe(11970);
  });

  it("keeps an edited price when the service is unticked, but leaves it out of the quote", () => {
    const input: AcInput = { items: { "audit-5m": { selected: false, price: 3000, qty: 1 } } };
    expect(acItem(input, "audit-5m").price).toBe(3000);
    expect(computeAcQuote(input).total).toBe(0);
  });

  it("shows a free service at AED 0 and adds no VAT when nothing is charged", () => {
    const q = computeAcQuote(pick({ "backlog-10": {} }));
    expect(q.stages.map((s) => s.id)).toEqual(["once"]);
    expect(q.stages[0].lines[0]).toMatchObject({ total: 0, detail: "Free if done with Financial Reports · 1 × time" });
  });

  it("VAT keeps cents", () => {
    expect(computeAcQuote(pick({ "promo-60": {} })).stages.at(-1)!.subtotal).toBe(277.75);
  });
});
