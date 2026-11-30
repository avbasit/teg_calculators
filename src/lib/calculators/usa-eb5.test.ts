import { describe, expect, it } from "vitest";
import { computeUsQuote, DEFAULT_US_INPUT, US_INFO, type UsFamily, type UsProcessing, type UsRoute } from "./usa-eb5";

/** Straight reading of the sheet: column C (TEA / Rural) and column F (Non-TEA). */
function sheet(route: UsRoute, processing: UsProcessing, spouse: number, child: number) {
  const n = 1 + spouse + child;
  const investment = route === "TEA" ? 800000 : 1050000;
  const stages = [
    5000 + 10000,
    investment + 70000 + 10000 + 3675 + 1000 + 350,
    5000,
    ...(processing === "adjustment" ? [(1440 + 260 + 630 + 1500) * n] : []),
    235 * n,
  ];
  return stages;
}

const fam = (spouse: number, child: number): UsFamily => ({ main: 1, spouse, child });

describe("USA EB-5 calculator", () => {
  it("TEA / Rural, single applicant, through the embassy", () => {
    const q = computeUsQuote(DEFAULT_US_INPUT);
    expect(q.stages.map((s) => s.subtotal)).toEqual([15000, 885025, 5000, 235]);
    expect(q.total).toBe(905260);
    expect(q.currency).toBe("USD");
  });

  it("Non-TEA uses the US$1,050,000 investment", () => {
    const q = computeUsQuote({ ...DEFAULT_US_INPUT, route: "NON_TEA" });
    expect(q.stages[1].lines[0].total).toBe(1050000);
    expect(q.total).toBe(905260 + 250000);
  });

  it("shows Form I-829 as information only", () => {
    const ids = computeUsQuote(DEFAULT_US_INPUT).stages.flatMap((s) => s.lines.map((l) => l.id));
    expect(ids).not.toContain("i829");
    expect(US_INFO.rows).toEqual([{ label: "Form I-829 filing fee (paid via lawyer)", value: "$5,000" }]);
  });

  it.each<[UsRoute, UsProcessing]>([
    ["TEA", "consular"],
    ["TEA", "adjustment"],
    ["NON_TEA", "consular"],
    ["NON_TEA", "adjustment"],
  ])("matches the sheet for every family (%s, %s)", (route, processing) => {
    for (const spouse of [0, 1])
      for (let child = 0; child <= 10; child++) {
        const q = computeUsQuote({ ...DEFAULT_US_INPUT, route, processing, family: fam(spouse, child) });
        const x = sheet(route, processing, spouse, child);
        expect(q.stages.map((s) => s.subtotal)).toEqual(x);
        expect(q.total).toBe(x.reduce((a, b) => a + b, 0));
      }
  });

  it("adds Adjustment of Status fees per person only when filing inside the US", () => {
    const ids = (processing: UsProcessing) =>
      computeUsQuote({ ...DEFAULT_US_INPUT, processing, family: fam(1, 1) }).stages.map((s) => s.id);
    expect(ids("consular")).not.toContain("adjustment");
    expect(ids("adjustment")).toContain("adjustment");
    const q = computeUsQuote({ ...DEFAULT_US_INPUT, processing: "adjustment", family: fam(1, 1) });
    expect(q.stages.find((s) => s.id === "adjustment")?.subtotal).toBe(3830 * 3);
  });

  it("TEG, legal, admin and Adjustment of Status preparation fees are editable", () => {
    const q = computeUsQuote({
      ...DEFAULT_US_INPUT,
      processing: "adjustment",
      adminFee: 60000,
      legalAdvance: 12000,
      legalBeforeFiling: 8000,
      retainerAdvance: 7500,
      retainerAfterFiling: 2500,
      aosPreparation: 1000,
    });
    expect(q.stages.map((s) => s.subtotal).slice(0, 4)).toEqual([19500, 800000 + 60000 + 8000 + 5025, 2500, 1440 + 260 + 630 + 1000]);
  });
});
