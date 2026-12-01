import { describe, expect, it } from "vitest";
import {
  auGovernmentInfo,
  auImmigrationFee,
  computeAuCostQuote,
  DEFAULT_AU_COST_INPUT,
  type AuCostInput,
  type AuCurrency,
  type AuMedicalCurrency,
} from "./australia-cost";

const input = (p: Partial<AuCostInput>): AuCostInput => ({ ...DEFAULT_AU_COST_INPUT, ...p });

describe("Australia cost calculator (Australia - Costing.xlsx)", () => {
  it.each<[AuCurrency, number[], number]>([
    ["AUD", [2000, 1000, 1000, 1000], 5000],
    ["AED", [4000, 3000, 3000, 2000], 12000],
    ["PKR", [200000, 200000, 300000, 100000], 800000],
  ])("TEG fee in %s follows the sheet", (currency, stages, total) => {
    const q = computeAuCostQuote(input({ currency }));
    expect(q.currency).toBe(currency);
    expect(q.stages.map((s) => s.subtotal)).toEqual(stages);
    expect(q.total).toBe(total);
  });

  it("TEG fee does not change with the family size", () => {
    const q = computeAuCostQuote(input({ family: { main: 1, spouse: 1, child: 4 } }));
    expect(q.total).toBe(5000);
    expect(q.familySize).toBe(6);
  });

  it("edited fees stay with their currency", () => {
    const fees = { ...DEFAULT_AU_COST_INPUT.fees, AED: { ...DEFAULT_AU_COST_INPUT.fees.AED, signing: 5000 } };
    expect(computeAuCostQuote(input({ currency: "AED", fees })).total).toBe(13000);
    expect(computeAuCostQuote(input({ currency: "AUD", fees })).total).toBe(5000);
  });

  it("Immigration Department fee is per member", () => {
    expect(auImmigrationFee({ main: 1, spouse: 0, child: 0 })).toBe(4765);
    expect(auImmigrationFee({ main: 1, spouse: 1, child: 2 })).toBe(4765 + 2385 + 2 * 1195);
  });

  it("government fees are information only, with state nomination for 190 / 491", () => {
    const labels = (visa: "189" | "190" | "491") => auGovernmentInfo(input({ visa })).rows.map((r) => r.label);
    expect(labels("189").some((l) => l.startsWith("State nomination"))).toBe(false);
    expect(labels("190").some((l) => l.startsWith("State nomination"))).toBe(true);
    expect(labels("491").some((l) => l.startsWith("State nomination"))).toBe(true);
    const ids = computeAuCostQuote(input({ visa: "190" })).stages.flatMap((s) => s.lines.map((l) => l.id));
    expect(ids).toEqual(["teg-signing", "teg-assessment", "teg-eoi", "teg-grant"]);
  });

  it("medical fee shows only the selected currency", () => {
    const fam = { main: 1, spouse: 1, child: 1 };
    const med = (medicalCurrency: AuMedicalCurrency) =>
      auGovernmentInfo(input({ medicalCurrency, family: fam })).rows.filter((r) => r.label.startsWith("Medical")).map((r) => r.value);
    expect(med("AED")).toEqual(["AED 800 – 1,400", "AED 250 – 500"]);
    expect(med("PKR")).toEqual(["PKR 62,000", "PKR 20,000"]);
  });

  it("government fees stay in AUD whatever the quote currency", () => {
    for (const currency of ["AUD", "AED", "PKR"] as AuCurrency[]) {
      const rows = auGovernmentInfo(input({ currency, visa: "190", family: { main: 1, spouse: 1, child: 2 } })).rows.filter((r) => !r.label.startsWith("Medical"));
      expect(rows.every((r) => r.value.startsWith("AUD "))).toBe(true);
    }
  });
});
