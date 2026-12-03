/**
 * Portugal — Golden Visa (residence by investment).
 *
 * Ported from "Portugal GV - Cost Calculator (All options).xlsx", visible rows of the
 * sheets "Funds Option", "Donation Option" and "Job Creation Option". Cell references
 * are for the Funds sheet; the other two use the same layout without the subscription fee.
 * Hidden rows (old apartment option, #REF! totals) and the hidden sheets are not used.
 */
import type { InfoSection, LineItem, PaymentStage, Quote } from "./types";

export type PtGvOption = "funds" | "donation" | "job-creation";

export const PT_GV_OPTIONS: Record<PtGvOption, { short: string; name: string; sub: string; description: string; investmentLabel: string }> = {
  funds: {
    short: "Investment Fund",
    name: "Investment fund subscription",
    sub: "From €500,000 in a qualifying fund",
    description:
      "Subscription of units in a qualifying Portuguese investment fund, from €500,000. A subscription fee of 1.5% of the investment applies as standard (editable, down to 0%).",
    investmentLabel: "Investment fund subscription",
  },
  donation: {
    short: "Cultural Donation",
    name: "Cultural & heritage donation",
    sub: "€250,000 · €200,000 in low-density areas",
    description: "A donation supporting artistic production or the recovery and maintenance of Portugal's cultural heritage — €250,000, or €200,000 in low-density areas.",
    investmentLabel: "Cultural & heritage donation",
  },
  "job-creation": {
    short: "Job Creation",
    name: "Job creation investment",
    sub: "€500,000 · 5 jobs per investor for 3 years",
    description: "A €500,000 investment through which 5 jobs are created on behalf of each investor for 3 years in a touristic development.",
    investmentLabel: "Job creation investment",
  },
};

export const PT_GV_RATES = {
  /** Funds C8 — minimum investment */
  fundMinimum: 500_000,
  /** Funds C10 — standard 1.5% (€7,500); editable, and may be waived (0%) */
  subscriptionPct: 1.5,
  /** Donation C8 — "editable to only 2 options" */
  donations: [250_000, 200_000] as const,
  /** Job Creation C8 */
  jobCreation: 500_000,
  /** C13 / C14 — per applicant, paid to AIMA */
  permitApplication: 618.6,
  card: 6179.4,
  /** C18 / C19 — per applicant, per renewal, paid to AIMA; renewed in year 2 and year 5 */
  renewalApplication: 618.6,
  renewalCard: 3090.4,
  renewals: 2,
  /** E20 — €10 a month over 6 years, paid directly to the bank */
  bankAccountMonthly: 10,
  bankAccountYears: 6,
  /** C21 — for the Golden Visa confirmation, paid directly to the bank */
  bankDeclaration: 300,
  /** C47 — half in advance, half before submission of the residence permit application */
  lawyerFee: 10_000,
  /** C163 — half in advance, half after approval of the residence permit application */
  tegFee: 10_000,
} as const;

export type PtGvDonation = (typeof PT_GV_RATES.donations)[number];

export type PtGvMemberKey = "main" | "spouse" | "dependant";

export const PT_GV_MEMBERS: { key: PtGvMemberKey; label: string; hint?: string; max: number }[] = [
  { key: "main", label: "Main Investor", max: 1 },
  { key: "spouse", label: "Spouse", max: 1 },
  { key: "dependant", label: "Dependants", hint: "Children or dependent parents", max: 10 },
];

export type PtGvFamily = Record<PtGvMemberKey, number>;

export interface PtGvInput {
  option: PtGvOption;
  family: PtGvFamily;
  /** Funds only — at least €500,000. */
  fundInvestment: number;
  /** Funds only — % of the investment; 1.5 as standard, 0 to waive. */
  subscriptionPct: number;
  donation: PtGvDonation;
  /** Full fees, each paid 50 / 50. */
  lawyerFee: number;
  tegFee: number;
}

export const DEFAULT_PT_GV_INPUT: PtGvInput = {
  option: "funds",
  family: { main: 1, spouse: 0, dependant: 0 },
  fundInvestment: PT_GV_RATES.fundMinimum,
  subscriptionPct: PT_GV_RATES.subscriptionPct,
  donation: 250_000,
  lawyerFee: PT_GV_RATES.lawyerFee,
  tegFee: PT_GV_RATES.tegFee,
};

export function ptGvFamilySize(f: PtGvFamily): number {
  return PT_GV_MEMBERS.reduce((n, m) => n + f[m.key], 0);
}

const cents = (n: number) => Math.round(n * 100) / 100;

/** Amounts the quote actually uses — entries below a minimum are lifted to it. */
export function ptGvInvestment(input: PtGvInput): { investment: number; subscriptionPct: number; subscriptionFee: number } {
  switch (input.option) {
    case "funds": {
      const investment = Math.max(PT_GV_RATES.fundMinimum, input.fundInvestment);
      const subscriptionPct = Math.max(0, input.subscriptionPct);
      return { investment, subscriptionPct, subscriptionFee: cents((investment * subscriptionPct) / 100) };
    }
    case "donation":
      return { investment: input.donation, subscriptionPct: 0, subscriptionFee: 0 };
    case "job-creation":
      return { investment: PT_GV_RATES.jobCreation, subscriptionPct: 0, subscriptionFee: 0 };
  }
}

const line = (id: string, label: string, unit: number, qty: number, detail?: string, timeline?: string): LineItem => ({
  id,
  label,
  detail,
  timeline,
  unit,
  qty,
  total: cents(unit * qty),
});

function stage(id: string, title: string, subtotalLabel: string, short: string, lines: LineItem[]): PaymentStage {
  const kept = lines.filter((l) => l.qty > 0 && l.unit > 0);
  return { id, title, subtotalLabel, short, lines: kept, subtotal: cents(kept.reduce((s, l) => s + l.total, 0)) };
}

const pct = (n: number) => `${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

export function computePtGvQuote(input: PtGvInput): Quote {
  const R = PT_GV_RATES;
  const o = PT_GV_OPTIONS[input.option];
  const n = ptGvFamilySize(input.family);
  const { investment, subscriptionPct, subscriptionFee } = ptGvInvestment(input);
  const persons = `${n} × ${n === 1 ? "person" : "persons"} · paid to AIMA`;
  const renewals = `${n} × ${n === 1 ? "person" : "persons"} × ${R.renewals} renewals · paid to AIMA`;
  const afterInvestment = input.option === "donation" ? "15 days from donation receipt" : "15 days from investment";
  const bankAccountMonths = 12 * R.bankAccountYears;

  const stages = [
    stage("signing", "Paid upon signing", "Upon Signing", "Upon signing", [
      line("lawyer-advance", "Lawyer Fee (50%)", input.lawyerFee / 2, 1, "Half in advance", "Upon signing"),
      line("teg-advance", "TEG Professional Fee (50%)", input.tegFee / 2, 1, "Half in advance", "Upon signing"),
    ]),
    stage("investment", "Paid after due diligence", "Investment", "After due diligence", [
      line("investment", o.investmentLabel, investment, 1, undefined, "After due diligence"),
      line("subscription", "Subscription Fee", subscriptionFee, 1, `${pct(subscriptionPct)} of the investment`, "After due diligence"),
      line("bank-declaration", "Bank Declaration Document", R.bankDeclaration, 1, "Paid directly to the bank", "On bank transfer"),
    ]),
    stage("application", "Paid at residence permit application", "Permit Application", "Permit application", [
      line("lawyer-submission", "Lawyer Fee (50%)", input.lawyerFee / 2, 1, "Half before submission", "Before permit application"),
      line("permit-application", "Residence Permit Application", R.permitApplication, n, persons, afterInvestment),
    ]),
    stage("approval", "Paid after residence permit approval", "After Approval", "After approval", [
      line("cards", "Golden Visa Cards", R.card, n, persons, "After permit approval"),
      line("teg-approval", "TEG Professional Fee (50%)", input.tegFee / 2, 1, "Half after approval", "After permit approval"),
    ]),
    stage("renewals", "Renewals — year 2 and year 5", "Renewals", "Renewals (yr 2 & 5)", [
      line("renewal-application", "Application for Renewal", R.renewalApplication, n * R.renewals, renewals, "2 and 3 years after card issuance"),
      line("renewal-cards", "Golden Visa Cards — Renewal", R.renewalCard, n * R.renewals, renewals, "5 months after renewal application"),
      line(
        "bank-account",
        "Bank Account Fee (estimated)",
        R.bankAccountMonthly,
        bankAccountMonths,
        `€${R.bankAccountMonthly} a month for ${R.bankAccountYears} years · paid directly to the bank`,
        "Monthly",
      ),
    ]),
  ].filter((s) => s.lines.length > 0);

  return { currency: "EUR", stages, total: cents(stages.reduce((s, st) => s + st.subtotal, 0)), familySize: n };
}

const eur = (n: number) => `€${n.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

/**
 * Projected returns — information only, never in the total.
 * Funds rows 25–28 and Job Creation rows 24–25, scaled to the amount invested
 * (the sheet's figures are for €500,000).
 */
export function ptGvReturnsInfo(input: PtGvInput): InfoSection | null {
  const { investment } = ptGvInvestment(input);
  const scale = investment / 500_000;
  if (input.option === "funds") {
    const yearly = 14_450 * scale; // 2.89% a year
    const late = 35_000 * scale; // years 10 and 11 of scenario 3
    return {
      title: "Projected returns — Investment Fund (information only)",
      note: `Indicative scenarios on ${eur(investment)} invested, not part of the total. Returns are not guaranteed by TEG.`,
      rows: [
        { label: `Scenario 1 — 5 years · 2.89% a year (${eur(yearly)} a year)`, value: `${eur(yearly * 5)} net return` },
        { label: `Scenario 2 — 7 years · 2.89% a year (${eur(yearly)} a year)`, value: `${eur(yearly * 7)} net return` },
        { label: `Scenario 3 — 11 years · 3.64% average (${eur(yearly)} a year for 9 years + ${eur(late)} a year for 2 years)`, value: `${eur(yearly * 9 + late * 2)} net return` },
        { label: "Guaranteed purchase of the fund units at the end of the term", value: eur(investment) },
      ],
    };
  }
  if (input.option === "job-creation") {
    return {
      title: "Projected returns — Job Creation (information only)",
      note: "Indicative scenario, not part of the total. Returns are not guaranteed by TEG.",
      rows: [
        { label: "Term 5 years · 5% a year (€25,000 a year)", value: "€125,000 net return" },
        { label: "Guaranteed repayment after 5 years", value: eur(PT_GV_RATES.jobCreation) },
      ],
    };
  }
  return null;
}

export const PT_GV_NOTES = [
  "AIMA fees (residence permit application, Golden Visa cards and renewals) are per applicant and subject to change by the Portuguese government.",
  "The €200,000 cultural donation applies to projects in low-density areas; elsewhere the donation is €250,000.",
  "Residence permit renewals fall in year 2 and year 5: the renewal application is paid 2 and 3 years after card issuance, and the renewal cards about 5 months after each renewal application.",
  "Lawyer fee: half paid in advance and half before submission of the residence permit application.",
  "TEG professional fee: half paid in advance and half after approval of the residence permit application.",
  "The bank account fee (estimated at €10 a month over 6 years) and the bank declaration document are paid directly to the bank.",
  "Minimum stay requirement is 7 days a year and PR can be applied after 5 years if eligible.",
  "Projected returns are indicative, information only and not part of the total.",
  "The client is responsible for the exchange rate difference.",
  "This quotation is valid for 30 days from the date of quotation.",
];
