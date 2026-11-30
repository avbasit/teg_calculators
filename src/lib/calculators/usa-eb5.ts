/**
 * United States — EB-5 Immigrant Investor Program.
 *
 * Ported from "EB5 Costing.xlsx" (Sheet1). Column C is the TEA / Rural route, column F the Non-TEA route.
 * Adjustment of Status fees (C26:C29) apply only when the family files from inside the US, not via the embassy.
 * Form I-829 (C34), filed after 2 years, is shown for information only and is not in the total.
 */
import type { InfoSection, LineItem, PaymentStage, Quote } from "./types";

export type UsRoute = "TEA" | "NON_TEA";

export const US_ROUTES: Record<UsRoute, { short: string; name: string; investment: number; description: string }> = {
  TEA: {
    short: "TEA / Rural",
    name: "US$800,000 investment",
    investment: 800000,
    description: "US$800,000 invested in a project in a Targeted Employment Area (TEA) or rural area through a regional center.",
  },
  NON_TEA: {
    short: "Non-TEA",
    name: "US$1,050,000 investment",
    investment: 1050000,
    description: "US$1,050,000 invested in a project outside a Targeted Employment Area through a regional center.",
  },
};

export type UsProcessing = "consular" | "adjustment";

export const US_PROCESSING: Record<UsProcessing, { short: string; name: string }> = {
  consular: { short: "Through embassy", name: "Consular processing abroad" },
  adjustment: { short: "Adjustment of Status", name: "Already in the US — Forms I-485, I-765, I-131" },
};

export type UsMemberKey = "main" | "spouse" | "child";

export const US_MEMBERS: { key: UsMemberKey; label: string; hint?: string; max: number }[] = [
  { key: "main", label: "Main Applicant", max: 1 },
  { key: "spouse", label: "Spouse", max: 1 },
  { key: "child", label: "Dependent Child", hint: "Under 21.", max: 10 },
];

export type UsFamily = Record<UsMemberKey, number>;

export const US_RATES = {
  /** C8 — regional center admin fee (editable) */
  adminFee: 70000,
  /** C10 — legal fee (editable): 50% advance, 50% before Form I-526E filing */
  legalFee: { advance: 10000, beforeFiling: 10000 },
  /** C12 — TEG professional fee (editable): 50% advance, 50% after Form I-526E filing */
  tegFee: { advance: 5000, afterFiling: 5000 },
  /** C14 / C16 — paid via lawyer before Form I-526E filing */
  i526eFilingFee: 3675,
  integrityFund: 1000,
  /** C18 — paid to the lawyer */
  shipping: 350,
  /** C20 — per person, paid to USCIS directly after approval */
  greenCard: 235,
  /** C26:C28 — per person, Adjustment of Status only */
  i485: 1440,
  i765: 260,
  i131: 630,
  /** C29 — per person (editable), Adjustment of Status only */
  aosPreparation: 1500,
  /** C34 — after 2 years, via lawyer, to remove conditions on the green card — information only */
  i829: 5000,
} as const;

export interface UsInput {
  route: UsRoute;
  processing: UsProcessing;
  family: UsFamily;
  adminFee: number;
  legalAdvance: number;
  legalBeforeFiling: number;
  retainerAdvance: number;
  retainerAfterFiling: number;
  /** Per person. */
  aosPreparation: number;
}

export const DEFAULT_US_INPUT: UsInput = {
  route: "TEA",
  processing: "consular",
  family: { main: 1, spouse: 0, child: 0 },
  adminFee: US_RATES.adminFee,
  legalAdvance: US_RATES.legalFee.advance,
  legalBeforeFiling: US_RATES.legalFee.beforeFiling,
  retainerAdvance: US_RATES.tegFee.advance,
  retainerAfterFiling: US_RATES.tegFee.afterFiling,
  aosPreparation: US_RATES.aosPreparation,
};

export function usFamilySize(f: UsFamily): number {
  return US_MEMBERS.reduce((n, m) => n + f[m.key], 0);
}

const line = (id: string, label: string, unit: number, qty: number, detail?: string, timeline?: string): LineItem => ({
  id,
  label,
  detail,
  timeline,
  unit,
  qty,
  total: unit * qty,
});

function stage(id: string, title: string, subtotalLabel: string, short: string, lines: LineItem[]): PaymentStage {
  const kept = lines.filter((l) => l.qty > 0 && l.unit > 0);
  return { id, title, subtotalLabel, short, lines: kept, subtotal: kept.reduce((s, l) => s + l.total, 0) };
}

export function computeUsQuote(input: UsInput): Quote {
  const R = US_RATES;
  const n = usFamilySize(input.family);
  const aos = input.processing === "adjustment" ? n : 0;
  const perPerson = `${n} × person`;
  const SIGNING = "Upon signing";
  const BEFORE = "Before Form I-526E filing";

  const stages = [
    stage("signing", "Upon signing", "Upon Signing", "Upon signing", [
      line("retainer-advance", "TEG Professional Fee (50% Advance)", input.retainerAdvance, 1, undefined, SIGNING),
      line("legal-advance", "Legal Fee (50% Advance)", input.legalAdvance, 1, undefined, SIGNING),
    ]),
    stage("before-filing", "Investment & Form I-526E filing", "Before I-526E Filing", "Investment & I-526E", [
      line("investment", "Investment", US_ROUTES[input.route].investment, 1, US_ROUTES[input.route].short, BEFORE),
      line("admin-fee", "Admin Fee (Regional Center)", input.adminFee, 1, undefined, BEFORE),
      line("legal-before-filing", "Legal Fee (50% Before Filing)", input.legalBeforeFiling, 1, undefined, BEFORE),
      line("i526e", "Form I-526E Filing Fee", R.i526eFilingFee, 1, "Paid via lawyer", BEFORE),
      line("integrity-fund", "EB-5 Integrity Fund Fee", R.integrityFund, 1, "Paid via lawyer", BEFORE),
      line("shipping", "Administrative Fee (shipping & postage)", R.shipping, 1, "Paid to lawyer", BEFORE),
    ]),
    stage("after-filing", "After Form I-526E filing", "After I-526E Filing", "After I-526E filing", [
      line("retainer-after-filing", "TEG Professional Fee (50% After Filing)", input.retainerAfterFiling, 1, undefined, "After Form I-526E filing"),
    ]),
    stage("adjustment", "Adjustment of Status", "Adjustment of Status", "Adjustment of Status", [
      line("i485", "USCIS Filing Fee — Form I-485 (Adjustment of Status)", R.i485, aos, perPerson),
      line("i765", "USCIS Filing Fee — Form I-765 (Employment Authorization)", R.i765, aos, perPerson),
      line("i131", "USCIS Filing Fee — Form I-131 (Travel Authorization)", R.i131, aos, perPerson),
      line("aos-preparation", "Preparation & Filing of Adjustment of Status Applications", input.aosPreparation, aos, `${n} × person · legal fee extension`),
    ]),
    stage("approval", "After USCIS approval", "After Approval", "After approval", [
      line("green-card", "Green Card Production Fee", R.greenCard, n, `${perPerson} · paid to USCIS directly`, "After approval from USCIS"),
    ]),
  ].filter((s) => s.lines.length > 0);

  return { currency: "USD", stages, total: stages.reduce((s, st) => s + st.subtotal, 0), familySize: n };
}

/** Printed before the notes — not part of the total. */
export const US_INFO: InfoSection = {
  title: "After 2 years (information only)",
  note: "To remove the EB-5 conditions on the green card. Not included in the total.",
  rows: [{ label: "Form I-829 filing fee (paid via lawyer)", value: `$${US_RATES.i829.toLocaleString("en-US")}` }],
};

export const US_NOTES = [
  "All transactions will take place in US Dollars or AED, to be transferred to the company bank account in Dubai, UAE.",
  "TEG professional fee: 50% advance and 50% after Form I-526E filing. Legal fee: 50% advance and 50% before Form I-526E filing.",
  "Form I-526E filing fee and EB-5 Integrity Fund fee are paid via the lawyer before Form I-526E filing.",
  "Green card production fee is per person and paid to USCIS directly after approval.",
  "Adjustment of Status fees apply only when filing from inside the US; they do not apply when filing through the embassy.",
  "Form I-829 ($5,000, via lawyer) is filed after 2 years to remove the EB-5 conditions on the green card. Shown for information only; not included in the total.",
  "Children under 21 allowed.",
  "Final amounts may vary depending on project, lawyer and updates from USCIS.",
  "The client is responsible for the exchange rate difference.",
  "All amounts mentioned are exclusive of VAT.",
  "This quotation is valid for 30 days from the date of quotation.",
];
