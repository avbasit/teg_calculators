import { describe, expect, it } from "vitest";
import { money } from "../format";
import { computePtGvQuote, DEFAULT_PT_GV_INPUT, ptGvReturnsInfo, type PtGvInput, type PtGvOption } from "./portugal-gv";

const input = (p: Partial<PtGvInput>): PtGvInput => ({ ...DEFAULT_PT_GV_INPUT, ...p });
const fam = (spouse: number, dependant: number) => ({ main: 1, spouse, dependant });

/** Straight reading of each sheet's Grand Total: lawyer C47 + TEG C163 + total gross investment cost. */
function sheetGrandTotal(investment: number, subscription: number, n: number) {
  const application = 618.6 * n + 6179.4 * n;
  const renewal = 618.6 * n * 2 + 3090.4 * n * 2 + 10 * 12 * 6 + 300;
  return 10000 + 10000 + investment + subscription + application + renewal;
}

describe("Portugal Golden Visa (Portugal GV - Cost Calculator (All options).xlsx)", () => {
  it.each<[PtGvOption, number]>([
    ["funds", 542736],
    ["donation", 285236],
    ["job-creation", 535236],
  ])("%s matches the sheet's grand total for the main investor", (option, total) => {
    expect(computePtGvQuote(input({ option })).total).toBe(total);
  });

  it.each<PtGvOption>(["funds", "donation", "job-creation"])("%s matches the sheet for every family", (option) => {
    const investment = { funds: 500000, donation: 250000, "job-creation": 500000 }[option];
    const subscription = option === "funds" ? 7500 : 0;
    for (const spouse of [0, 1])
      for (const dependant of [0, 1, 3]) {
        const n = 1 + spouse + dependant;
        const q = computePtGvQuote(input({ option, family: fam(spouse, dependant) }));
        expect(q.total).toBeCloseTo(sheetGrandTotal(investment, subscription, n), 2);
        expect(q.familySize).toBe(n);
      }
  });

  it("splits the fees by when they are paid", () => {
    const q = computePtGvQuote(input({ family: fam(1, 0) }));
    expect(q.stages.map((s) => [s.id, s.subtotal])).toEqual([
      ["signing", 10000],
      ["investment", 500000 + 7500 + 300],
      ["application", 5000 + 618.6 * 2],
      ["approval", 6179.4 * 2 + 5000],
      ["renewals", 618.6 * 4 + 3090.4 * 4 + 720],
    ]);
  });

  it("subscription fee follows the investment and percentage, standard 1.5%, can be 0", () => {
    const fee = (p: Partial<PtGvInput>) => computePtGvQuote(input(p)).stages[1].lines.find((l) => l.id === "subscription")!;
    expect(fee({ fundInvestment: 600000 }).total).toBe(9000);
    expect(fee({ subscriptionPct: 2 }).total).toBe(10000);
    expect(fee({ fundInvestment: 100000, subscriptionPct: 1 }).total).toBe(5000); // investment lifted to €500,000
    expect(fee({}).total).toBe(7500);
    const waived = computePtGvQuote(input({ subscriptionPct: 0 }));
    expect(waived.stages[1].lines.some((l) => l.id === "subscription")).toBe(false);
    expect(waived.total).toBe(542736 - 7500);
    expect(fee({ subscriptionPct: 1.75 }).detail).toBe("1.75% of the investment");
  });

  it("donation is €250,000 or €200,000 with no subscription fee", () => {
    const q = computePtGvQuote(input({ option: "donation", donation: 200000 }));
    expect(q.stages[1].lines.map((l) => [l.id, l.total])).toEqual([
      ["investment", 200000],
      ["bank-declaration", 300],
    ]);
    expect(q.total).toBe(235236);
  });

  it("edited lawyer and TEG fees are split 50 / 50", () => {
    const q = computePtGvQuote(input({ lawyerFee: 12000, tegFee: 8000 }));
    const all = q.stages.flatMap((s) => s.lines);
    expect(all.filter((l) => l.id.startsWith("lawyer")).map((l) => l.total)).toEqual([6000, 6000]);
    expect(all.filter((l) => l.id.startsWith("teg")).map((l) => l.total)).toEqual([4000, 4000]);
  });

  it("projected returns are information only", () => {
    expect(ptGvReturnsInfo(input({}))!.rows.map((r) => r.value)).toEqual(["€72,250 net return", "€101,150 net return", "€200,050 net return", "€500,000"]);
    expect(ptGvReturnsInfo(input({ option: "job-creation" }))!.rows.map((r) => r.value)).toEqual(["€125,000 net return", "€500,000"]);
    expect(ptGvReturnsInfo(input({ option: "donation" }))).toBeNull();
    expect(ptGvReturnsInfo(input({ fundInvestment: 1000000 }))!.rows[0].value).toBe("€144,500 net return");
  });

  it("amounts with cents print with cents, whole amounts without", () => {
    expect(money(618.6, "EUR")).toBe("€618.60");
    expect(money(6179.4 * 3, "EUR")).toBe("€18,538.20");
    expect(money(542736, "EUR")).toBe("€542,736");
    expect(money(2000, "AUD")).toBe("AUD 2,000");
  });
});
