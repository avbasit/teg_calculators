import { describe, expect, it } from "vitest";
import {
  CA_ASSESSMENT_BODIES,
  caBiometricsPersons,
  caGovernmentInfo,
  caIrccFees,
  caNominationInfo,
  caSettlementFunds,
  caSettlementInfo,
  computeCaCostQuote,
  DEFAULT_CA_COST_INPUT,
  type CaCostInput,
  type CaCurrency,
  type CaMedicalCurrency,
} from "./canada-cost";

const input = (p: Partial<CaCostInput>): CaCostInput => ({ ...DEFAULT_CA_COST_INPUT, ...p });
const value = (rows: { label: string; value: string }[], start: string) => rows.filter((r) => r.label.startsWith(start)).map((r) => r.value);

describe("Canada Express Entry cost calculator (Canada EE - Costing.xlsx)", () => {
  it.each<[CaCurrency, number[], number]>([
    ["CAD", [1500, 1500, 1000], 4000],
    ["AED", [4000, 4000, 2000], 10000],
    ["PKR", [300000, 300000, 200000], 800000],
  ])("TEG fee in %s follows the sheet", (currency, stages, total) => {
    const q = computeCaCostQuote(input({ currency }));
    expect(q.currency).toBe(currency);
    expect(q.stages.map((s) => s.subtotal)).toEqual(stages);
    expect(q.total).toBe(total);
  });

  it.each<[CaCurrency, string]>([
    ["CAD", "CAD 1,500"],
    ["AED", "AED 4,000"],
    ["PKR", "PKR 300,000"],
  ])("Ontario nomination in %s is information only, never in the total", (currency, fee) => {
    const q = computeCaCostQuote(input({ currency }));
    expect(q.stages.flatMap((s) => s.lines.map((l) => l.id))).toEqual(["teg-signing", "teg-ita", "teg-passport"]);
    expect(caNominationInfo(input({ currency })).rows.map((r) => r.value)).toEqual([fee]);
  });

  it("an edited Ontario nomination fee shows in its section and leaves the total alone", () => {
    const fees = { ...DEFAULT_CA_COST_INPUT.fees, CAD: { ...DEFAULT_CA_COST_INPUT.fees.CAD, nomination: 2000 } };
    expect(caNominationInfo(input({ fees })).rows[0].value).toBe("CAD 2,000");
    expect(computeCaCostQuote(input({ fees })).total).toBe(4000);
  });

  it("TEG fee does not change with the family size", () => {
    const q = computeCaCostQuote(input({ family: { main: 1, spouse: 1, child: 4 } }));
    expect(q.total).toBe(4000);
    expect(q.familySize).toBe(6);
  });

  it("edited fees stay with their currency", () => {
    const fees = { ...DEFAULT_CA_COST_INPUT.fees, AED: { ...DEFAULT_CA_COST_INPUT.fees.AED, signing: 5000 } };
    expect(computeCaCostQuote(input({ currency: "AED", fees })).total).toBe(11000);
    expect(computeCaCostQuote(input({ currency: "CAD", fees })).total).toBe(4000);
  });

  it("IRCC fees are per adult and per child", () => {
    expect(caIrccFees({ main: 1, spouse: 0, child: 0 })).toEqual({ processing: 950, rprf: 575, biometrics: 85, total: 1610 });
    expect(caIrccFees({ main: 1, spouse: 1, child: 2 })).toEqual({ processing: 2 * 950 + 2 * 260, rprf: 2 * 575, biometrics: 170, total: 2420 + 1150 + 170 });
  });

  it("biometrics: CAD 85 per person, children only from 14, family cap CAD 170", () => {
    const bio = (spouse: number, child: number, c14: number) => caIrccFees({ main: 1, spouse, child }, c14).biometrics;
    expect(bio(0, 0, 0)).toBe(85);
    expect(bio(0, 2, 0)).toBe(85); // children under 14 pay nothing
    expect(bio(0, 2, 1)).toBe(170); // single parent + one child aged 14+
    expect(bio(1, 0, 0)).toBe(170);
    expect(bio(1, 3, 3)).toBe(170); // 5 people, capped
    expect(bio(0, 1, 5)).toBe(170); // 14+ count can't exceed the children
    expect(caBiometricsPersons({ main: 1, spouse: 0, child: 1 }, 5)).toBe(2);
  });

  it("biometrics row explains the count and the cap", () => {
    const row = (spouse: number, child: number, children14Plus: number) =>
      caGovernmentInfo(input({ family: { main: 1, spouse, child }, children14Plus })).rows.find((r) => r.label.startsWith("Biometrics"))!;
    expect(row(0, 0, 0).value).toBe("CAD 85");
    expect(row(1, 0, 0).value).toBe("CAD 85 × 2 = CAD 170");
    expect(row(1, 2, 2)).toEqual({ label: "Biometrics fee — 4 persons (adults and children aged 14+), family cap CAD 170", value: "CAD 85 × 4 → capped at CAD 170" });
  });

  it("notes the spouse's qualification assessment without calculating it", () => {
    expect(caGovernmentInfo(input({ family: { main: 1, spouse: 1, child: 0 } })).rows.filter((r) => r.label.startsWith("Qualification"))).toHaveLength(1);
    expect(caGovernmentInfo(input({})).note).toContain("if the spouse or partner's education is also assessed, a separate assessment fee applies");
  });

  it("shows the selected qualification assessment body's fee", () => {
    expect(CA_ASSESSMENT_BODIES.map((b) => [b.id, b.fee])).toEqual([
      ["WES", 260],
      ["CES", 314],
      ["MCC", 684],
      ["PEBC", 1200],
      ["ICAS", 285],
      ["IQAS", 350],
    ]);
    expect(value(caGovernmentInfo(input({ assessmentBody: "PEBC" })).rows, "Qualification")).toEqual(["CAD 1,200"]);
  });

  it("lists child rows only when there are children", () => {
    const labels = caGovernmentInfo(input({})).rows.map((r) => r.label);
    expect(labels.some((l) => l.includes("Child"))).toBe(false);
    const rows = caGovernmentInfo(input({ family: { main: 1, spouse: 1, child: 2 } })).rows;
    expect(value(rows, "Application processing fee")).toEqual(["CAD 950 × 2 = CAD 1,900", "CAD 260 × 2 = CAD 520"]);
    expect(value(rows, "IRCC fees — Total")).toEqual(["CAD 3,740"]);
  });

  it("medical fee shows only the selected currency", () => {
    const fam = { main: 1, spouse: 1, child: 1 };
    const med = (medicalCurrency: CaMedicalCurrency) => value(caGovernmentInfo(input({ medicalCurrency, family: fam })).rows, "Medical");
    expect(med("AED")).toEqual(["AED 900 × 2 = AED 1,800", "AED 500"]);
    expect(med("PKR")).toEqual(["PKR 40,000 × 2 = PKR 80,000", "PKR 21,500"]);
  });

  it("government fees stay in CAD whatever the quote currency", () => {
    for (const currency of ["CAD", "AED", "PKR"] as CaCurrency[]) {
      const rows = caGovernmentInfo(input({ currency, family: { main: 1, spouse: 1, child: 2 } })).rows.filter((r) => !r.label.startsWith("Medical"));
      expect(rows.every((r) => r.value.startsWith("CAD "))).toBe(true);
    }
  });
});

describe("settlement funds (IRCC proof of funds, updated 7 Jul 2025)", () => {
  it("matches the IRCC table for 1 to 7 family members", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(caSettlementFunds)).toEqual([15263, 19001, 23360, 28362, 32168, 36280, 40392]);
  });

  it("adds CAD 4,112 for each family member beyond 7", () => {
    expect(caSettlementFunds(8)).toBe(40392 + 4112);
    expect(caSettlementFunds(12)).toBe(40392 + 5 * 4112);
  });

  it("follows the family size in the quote", () => {
    expect(value(caSettlementInfo(input({ family: { main: 1, spouse: 1, child: 2 } })).rows, "Minimum settlement funds")).toEqual(["CAD 28,362"]);
    expect(value(caSettlementInfo(input({})).rows, "Minimum settlement funds")).toEqual(["CAD 15,263"]);
  });
});
