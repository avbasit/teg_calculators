/**
 * Canada — Express Entry cost calculator (Phase 2 of the CRS page).
 *
 * Ported from "Canada EE - Costing.xlsx" (Sheet1).
 *  - Rows 5–7: TEG professional fee in three instalments, priced separately in CAD, AED and PKR (columns C, D, E).
 *    Fixed whatever the family size; editable, and back to these amounts on every reset / refresh.
 *  - Row 10: TEG fee for a provincial nomination (Ontario), only if applicable, paid on receiving the invitation to apply.
 *    Shown as information only — never in the total and not linked to any other answer.
 *  - Rows 12–30: government fees, paid directly to the departments and bodies concerned. TEG does not receive them,
 *    so they are shown for information and kept out of the total. They stay in CAD whatever the quote currency;
 *    only the medical fee (paid to the hospital) is in AED or PKR, one at a time.
 *
 * Settlement funds come from IRCC's proof-of-funds page (see CA_SETTLEMENT_FUNDS) and are information only.
 */
import type { InfoSection, LineItem, PaymentStage, Quote } from "./types";
import { money, type Currency } from "../format";

export type CaCurrency = Extract<Currency, "CAD" | "AED" | "PKR">;

export const CA_CURRENCIES: Record<CaCurrency, { short: string; name: string }> = {
  CAD: { short: "CAD", name: "Canadian dollar" },
  AED: { short: "AED", name: "UAE dirham" },
  PKR: { short: "PKR", name: "Pakistani rupee" },
};

/** Medical fee currency — where the medical is done (UAE or Pakistan). Sheet D29:E30. */
export type CaMedicalCurrency = Extract<Currency, "AED" | "PKR">;

export const CA_MEDICAL_CURRENCIES: Record<CaMedicalCurrency, { short: string; name: string }> = {
  AED: { short: "AED", name: "UAE" },
  PKR: { short: "PKR", name: "Pakistan" },
};

export interface CaTegFees {
  signing: number;
  ita: number;
  passport: number;
  /** Provincial nomination (Ontario), only if applicable. Information only — not in the total. */
  nomination: number;
}

/** C5:E7 and C10:E10 */
export const CA_TEG_FEES: Record<CaCurrency, CaTegFees> = {
  CAD: { signing: 1500, ita: 1500, passport: 1000, nomination: 1500 },
  AED: { signing: 4000, ita: 4000, passport: 2000, nomination: 4000 },
  PKR: { signing: 300000, ita: 300000, passport: 200000, nomination: 300000 },
};

/** A13:C18 — educational credential / qualification assessment, by assessing body (CAD). */
export type CaAssessmentBody = "WES" | "CES" | "MCC" | "PEBC" | "ICAS" | "IQAS";
export const CA_ASSESSMENT_BODIES: { id: CaAssessmentBody; name: string; fee: number }[] = [
  { id: "WES", name: "World Education Services", fee: 260 },
  { id: "CES", name: "Comparative Education Service", fee: 314 },
  { id: "MCC", name: "Medical Council of Canada", fee: 684 },
  { id: "PEBC", name: "Pharmacy Examining Board of Canada", fee: 1200 },
  { id: "ICAS", name: "International Credential Assessment Service", fee: 285 },
  { id: "IQAS", name: "International Qualifications Assessment Service", fee: 350 },
];

/** Rows 20–30 — paid directly, information only. */
export const CA_GOV_FEES = {
  /** CAD, IRCC permanent residence application processing fee */
  processing: { adult: 950, child: 260 },
  /** CAD, right of permanent residence fee */
  rprf: { adult: 575, child: 0 },
  /** CAD per person, children only from age 14, capped per family applying together. */
  biometrics: { perPerson: 85, familyCap: 170, childMinAge: 14 },
  /** Paid to the panel physician: AED (UAE) or PKR (Pakistan) */
  medical: {
    adult: { AED: 900, PKR: 40000 },
    child: { AED: 500, PKR: 21500 },
  },
};

/**
 * IRCC proof of funds for Federal Skilled Worker and Federal Skilled Trades applicants.
 * Amounts "Updated July 7, 2025" on the IRCC page; page read on 2 Dec 2026. Update here when IRCC publishes new amounts.
 */
export const CA_SETTLEMENT_FUNDS = {
  updated: "7 Jul 2025",
  checked: "2 Dec 2026",
  source: "https://www.canada.ca/en/immigration-refugees-citizenship/services/immigrate-canada/express-entry/documents/proof-funds.html",
  /** Index 0 = 1 family member … index 6 = 7 family members (CAD). */
  table: [15263, 19001, 23360, 28362, 32168, 36280, 40392],
  /** For each family member beyond 7. */
  eachAdditional: 4112,
};

/** Minimum settlement funds (CAD) for a family of `members` people. */
export function caSettlementFunds(members: number): number {
  const F = CA_SETTLEMENT_FUNDS;
  const n = Math.max(1, Math.floor(members));
  return n <= F.table.length ? F.table[n - 1] : F.table[F.table.length - 1] + (n - F.table.length) * F.eachAdditional;
}

export type CaMemberKey = "main" | "spouse" | "child";

export const CA_MEMBERS: { key: CaMemberKey; label: string; max: number }[] = [
  { key: "main", label: "Main Applicant", max: 1 },
  { key: "spouse", label: "Spouse / Partner", max: 1 },
  { key: "child", label: "Dependent Child", max: 10 },
];

export type CaFamily = Record<CaMemberKey, number>;

export interface CaCostInput {
  currency: CaCurrency;
  medicalCurrency: CaMedicalCurrency;
  family: CaFamily;
  /** How many of the dependent children are aged 14 or over (they pay the biometrics fee). */
  children14Plus: number;
  assessmentBody: CaAssessmentBody;
  /** Each currency keeps its own amounts, so switching currency never mixes them. */
  fees: Record<CaCurrency, CaTegFees>;
}

export const DEFAULT_CA_COST_INPUT: CaCostInput = {
  currency: "CAD",
  medicalCurrency: "AED",
  family: { main: 1, spouse: 0, child: 0 },
  children14Plus: 0,
  assessmentBody: "WES",
  fees: CA_TEG_FEES,
};

export function caFamilySize(f: CaFamily): number {
  return f.main + f.spouse + f.child;
}

const line = (id: string, label: string, unit: number, timeline: string): LineItem => ({ id, label, timeline, unit, qty: 1, total: unit });

function stage(id: string, title: string, subtotalLabel: string, short: string, lines: LineItem[]): PaymentStage {
  const kept = lines.filter((l) => l.qty > 0 && l.unit > 0);
  return { id, title, subtotalLabel, short, lines: kept, subtotal: kept.reduce((s, l) => s + l.total, 0) };
}

export function computeCaCostQuote(input: CaCostInput): Quote {
  const f = input.fees[input.currency];
  const stages = [
    stage("signing", "Upon signing", "Upon Signing", "Upon signing", [line("teg-signing", "TEG Professional Fee", f.signing, "Upon signing")]),
    stage("ita", "On receiving Invitation to Apply (ITA)", "Invitation to Apply", "On ITA", [line("teg-ita", "TEG Professional Fee", f.ita, "On receiving ITA")]),
    stage("passport", "On passport request", "Passport Request", "Passport request", [line("teg-passport", "TEG Professional Fee", f.passport, "On passport request")]),
  ].filter((s) => s.lines.length > 0);
  return { currency: input.currency, stages, total: stages.reduce((s, st) => s + st.subtotal, 0), familySize: caFamilySize(input.family) };
}

const cad = (n: number) => money(n, "CAD");
const times = (n: number, unit: string, total: string) => (n > 1 ? `${unit} × ${n} = ${total}` : unit);

/** People who give biometrics: every adult, plus children aged 14 or over. */
export function caBiometricsPersons(f: CaFamily, children14Plus: number): number {
  return f.main + f.spouse + Math.min(Math.max(children14Plus, 0), f.child);
}

/** IRCC fees paid with the application: processing, right of permanent residence and biometrics (CAD). */
export function caIrccFees(f: CaFamily, children14Plus = 0) {
  const G = CA_GOV_FEES;
  const adults = f.main + f.spouse;
  const processing = adults * G.processing.adult + f.child * G.processing.child;
  const rprf = adults * G.rprf.adult + f.child * G.rprf.child;
  const biometrics = Math.min(caBiometricsPersons(f, children14Plus) * G.biometrics.perPerson, G.biometrics.familyCap);
  return { processing, rprf, biometrics, total: processing + rprf + biometrics };
}

/** Government fees for the family — information only, never in the total. */
export function caGovernmentInfo(input: CaCostInput): InfoSection {
  const G = CA_GOV_FEES;
  const { family: f, medicalCurrency } = input;
  const adults = f.main + f.spouse;
  const body = CA_ASSESSMENT_BODIES.find((b) => b.id === input.assessmentBody) ?? CA_ASSESSMENT_BODIES[0];
  const ircc = caIrccFees(f, input.children14Plus);
  const bioPersons = caBiometricsPersons(f, input.children14Plus);
  const bioRaw = bioPersons * G.biometrics.perPerson;

  // Adult and child rows, each "unit × n = total" when there is more than one.
  const perMember = (label: string, fee: { adult: number; child: number }) => [
    { label: `${label} — Each Adult`, value: times(adults, cad(fee.adult), cad(fee.adult * adults)) },
    ...(f.child > 0 ? [{ label: `${label} — Each Child`, value: times(f.child, cad(fee.child), cad(fee.child * f.child)) }] : []),
  ];

  // One currency only — the one picked for the medical.
  const medical = (who: "adult" | "child", n: number) => {
    const unit = G.medical[who][medicalCurrency];
    return { label: `Medical fee — Each ${who === "adult" ? "Adult" : "Child"}`, value: times(n, money(unit, medicalCurrency), money(unit * n, medicalCurrency)) };
  };

  const rows: InfoSection["rows"] = [
    { label: `Qualification assessment fee (${body.id} — ${body.name})`, value: cad(body.fee) },
    ...perMember("Application processing fee", G.processing),
    ...perMember("Right of permanent residence fee", G.rprf),
    {
      label: `Biometrics fee — ${bioPersons} ${bioPersons === 1 ? "person" : "persons"} (adults and children aged ${G.biometrics.childMinAge}+), family cap ${cad(G.biometrics.familyCap)}`,
      value: bioPersons > 1 ? `${cad(G.biometrics.perPerson)} × ${bioPersons}${bioRaw > G.biometrics.familyCap ? " → capped at " : " = "}${cad(ircc.biometrics)}` : cad(ircc.biometrics),
    },
    { label: "IRCC fees — Total (processing, right of PR and biometrics)", value: cad(ircc.total) },
    medical("adult", adults),
    ...(f.child > 0 ? [medical("child", f.child)] : []),
  ];

  return {
    title: "Government fees (paid directly — information only)",
    note: "Paid directly to the respective departments and bodies. TEG will not receive these amounts, and they are not included in the total. Government fees are in CAD. The qualification assessment fee shown is for the main applicant; if the spouse or partner's education is also assessed, a separate assessment fee applies. The medical fee may vary depending on different factors; the final fee is paid to the hospital.",
    rows,
  };
}

/** TEG fee for an Ontario provincial nomination — information only, never in the total. Sheet row 10. */
export function caNominationInfo(input: CaCostInput): InfoSection {
  return {
    title: "Provincial nomination — Ontario (if applicable — information only)",
    note: "TEG professional fee for an Ontario provincial nomination, charged only if a nomination is pursued and paid on receiving the Invitation to Apply. It is not included in the total above.",
    rows: [{ label: "TEG Professional Fee — Provincial nomination (Ontario)", value: money(input.fees[input.currency].nomination, input.currency) }],
  };
}

/** Settlement funds for the family — information only, never in the total. */
export function caSettlementInfo(input: CaCostInput): InfoSection {
  const F = CA_SETTLEMENT_FUNDS;
  const n = caFamilySize(input.family);
  return {
    title: "Settlement funds (proof of funds — information only)",
    note: `Minimum funds IRCC requires for a family of ${n}, in CAD (amounts updated by IRCC on ${F.updated}). Count yourself, your spouse or partner, your dependent children and your partner's dependent children — even if they are Canadian citizens or permanent residents, or are not coming to Canada with you. These funds stay with the client; they are not a fee and are not included in the total.`,
    rows: [
      { label: `Minimum settlement funds — ${n} family member${n === 1 ? "" : "s"}`, value: cad(caSettlementFunds(n)) },
      ...(n > F.table.length ? [{ label: `Includes ${cad(F.eachAdditional)} for each family member beyond ${F.table.length}`, value: "" }] : []),
      { label: "Needed for the Federal Skilled Worker and Federal Skilled Trades programs", value: "" },
      { label: "Not needed for the Canadian Experience Class, or if you are authorized to work in Canada and have a valid job offer", value: "" },
      { label: "Funds must be available when you apply and again when the permanent resident visa is issued", value: "" },
      { label: "Borrowed money and equity in real property cannot be used", value: "" },
    ],
  };
}

export const CA_COST_NOTES = [
  "TEG professional fee is fixed whatever the family size, paid in three instalments: upon signing, on receiving the Invitation to Apply (ITA) and on passport request.",
  "The TEG fee for a provincial nomination (Ontario) applies only if a nomination is pursued; it is paid on receiving the Invitation to Apply and is not included in the total.",
  "All government fees are paid directly to the respective departments and bodies; TEG will not receive these amounts in any form.",
  "Qualification assessment fee depends on the assessing body. The fee shown is for the main applicant; if the spouse or partner's education is also assessed (for example, to claim spouse points under the CRS), a separate assessment fee applies.",
  "Biometrics fee is CAD 85 per person, for adults and children aged 14 or over, up to CAD 170 per family applying together.",
  "Government fees are in CAD. Medical fees may vary depending on different factors; the final fee is paid to the hospital.",
  "Settlement funds are the minimum the client must hold and show to IRCC (Federal Skilled Worker and Federal Skilled Trades); they are not a fee. Official bank letters are needed from every bank or financial institution where the client holds an account.",
  "Government fees and settlement fund amounts are set by the Canadian authorities and may change without notice.",
  "The client is responsible for the exchange rate difference.",
  "All amounts mentioned are exclusive of VAT.",
  "This quotation is valid for 30 days from the date of quotation.",
];
