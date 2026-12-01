/**
 * Australia — General Skilled Migration (subclasses 189, 190, 491) cost calculator.
 *
 * Ported from "Australia - Costing.xlsx" (Sheet1).
 *  - Rows 5–8: TEG professional fee in four instalments, priced separately in AUD, AED and PKR (columns C, D, E).
 *    Fixed whatever the family size; editable, and back to these amounts on every reset / refresh.
 *  - Rows 11–18: government fees, paid directly to the departments and bodies concerned. TEG does not receive them,
 *    so they are shown for information and kept out of the total. They stay in AUD whatever the quote currency;
 *    only the medical fee (paid to the hospital) is in AED or PKR, one at a time.
 */
import type { InfoSection, LineItem, PaymentStage, Quote } from "./types";
import { money, num, type Currency } from "../format";
import type { AuVisa } from "./australia-points";

export type AuCurrency = Extract<Currency, "AUD" | "AED" | "PKR">;

export const AU_CURRENCIES: Record<AuCurrency, { short: string; name: string }> = {
  AUD: { short: "AUD", name: "Australian dollar" },
  AED: { short: "AED", name: "UAE dirham" },
  PKR: { short: "PKR", name: "Pakistani rupee" },
};

/** Medical fee currency — where the medical is done (UAE or Pakistan). Sheet D17:E18. */
export type AuMedicalCurrency = Extract<Currency, "AED" | "PKR">;

export const AU_MEDICAL_CURRENCIES: Record<AuMedicalCurrency, { short: string; name: string }> = {
  AED: { short: "AED", name: "Medical in the UAE" },
  PKR: { short: "PKR", name: "Medical in Pakistan" },
};

export interface AuTegFees {
  signing: number;
  assessment: number;
  eoi: number;
  grant: number;
}

/** C5:E8 */
export const AU_TEG_FEES: Record<AuCurrency, AuTegFees> = {
  AUD: { signing: 2000, assessment: 1000, eoi: 1000, grant: 1000 },
  AED: { signing: 4000, assessment: 3000, eoi: 3000, grant: 2000 },
  PKR: { signing: 200000, assessment: 200000, eoi: 300000, grant: 100000 },
};

/** Rows 12–18 — paid directly, information only. Ranges are [min, max]. */
export const AU_GOV_FEES = {
  /** AUD, depending on the assessing body */
  skillsAssessment: [800, 1500] as const,
  /** AUD, depending on the state — 190 and 491 only */
  stateNomination: [300, 350] as const,
  /** AUD, Department of Home Affairs visa application charge */
  immigration: { main: 4765, spouse: 2385, child: 1195 },
  /** Paid to the panel hospital: AED range (UAE) or PKR (Pakistan) */
  medical: {
    adult: { AED: [400, 700] as const, PKR: 31000 },
    child: { AED: [250, 500] as const, PKR: 20000 },
  },
};

export type AuMemberKey = "main" | "spouse" | "child";

export const AU_MEMBERS: { key: AuMemberKey; label: string; hint?: string; max: number }[] = [
  { key: "main", label: "Main Applicant", max: 1 },
  { key: "spouse", label: "Spouse / Partner", max: 1 },
  { key: "child", label: "Dependent Child", hint: "Child rate for the visa and medical fees.", max: 10 },
];

export type AuFamily = Record<AuMemberKey, number>;

export const AU_VISA_NAMES: Record<AuVisa, { short: string; name: string; description: string }> = {
  "189": { short: "Subclass 189", name: "Skilled Independent", description: "Permanent visa, no nomination or sponsorship needed. Invitation is on points alone." },
  "190": { short: "Subclass 190", name: "Skilled Nominated", description: "Permanent visa with a state or territory nomination (+5 points). A state nomination fee may apply." },
  "491": {
    short: "Subclass 491",
    name: "Skilled Work Regional",
    description: "Provisional 5-year regional visa with a state nomination or eligible family sponsorship (+15 points). A state nomination fee may apply.",
  },
};

export interface AuCostInput {
  visa: AuVisa;
  currency: AuCurrency;
  medicalCurrency: AuMedicalCurrency;
  family: AuFamily;
  /** Each currency keeps its own amounts, so switching currency never mixes them. */
  fees: Record<AuCurrency, AuTegFees>;
}

export const DEFAULT_AU_COST_INPUT: AuCostInput = {
  visa: "189",
  currency: "AUD",
  medicalCurrency: "AED",
  family: { main: 1, spouse: 0, child: 0 },
  fees: AU_TEG_FEES,
};

export function auFamilySize(f: AuFamily): number {
  return f.main + f.spouse + f.child;
}

const line = (id: string, label: string, unit: number, timeline: string): LineItem => ({ id, label, timeline, unit, qty: 1, total: unit });

function stage(id: string, title: string, subtotalLabel: string, short: string, lines: LineItem[]): PaymentStage {
  const kept = lines.filter((l) => l.qty > 0 && l.unit > 0);
  return { id, title, subtotalLabel, short, lines: kept, subtotal: kept.reduce((s, l) => s + l.total, 0) };
}

export function computeAuCostQuote(input: AuCostInput): Quote {
  const f = input.fees[input.currency];
  const stages = [
    stage("signing", "Upon signing", "Upon Signing", "Upon signing", [line("teg-signing", "TEG Professional Fee", f.signing, "Upon signing")]),
    stage("assessment", "Upon skills assessment approval", "Skills Assessment", "Skills assessment", [
      line("teg-assessment", "TEG Professional Fee", f.assessment, "Upon skills assessment approval"),
    ]),
    stage("eoi", "Expression of Interest (EOI) filing", "EOI Filing", "EOI filing", [line("teg-eoi", "TEG Professional Fee", f.eoi, "On EOI filing")]),
    stage("grant", "On visa grant", "Visa Grant", "Visa grant", [line("teg-grant", "TEG Professional Fee", f.grant, "On visa grant")]),
  ].filter((s) => s.lines.length > 0);
  return { currency: input.currency, stages, total: stages.reduce((s, st) => s + st.subtotal, 0), familySize: auFamilySize(input.family) };
}

const aud = (n: number) => money(n, "AUD");
const range = (r: readonly [number, number], c: Currency) => `${money(r[0], c)} – ${num(r[1])}`;
const times = (n: number, unit: string, total: string) => (n > 1 ? `${unit} × ${n} = ${total}` : unit);

export function auImmigrationFee(f: AuFamily): number {
  const I = AU_GOV_FEES.immigration;
  return f.main * I.main + f.spouse * I.spouse + f.child * I.child;
}

/** Government fees for the chosen visa and family — information only, never in the total. */
export function auGovernmentInfo(input: AuCostInput): InfoSection {
  const G = AU_GOV_FEES;
  const I = G.immigration;
  const { family: f, medicalCurrency } = input;
  const adults = f.main + f.spouse;

  // One currency only — the one picked for the medical.
  const medical = (who: "adult" | "child", n: number) => {
    const m = G.medical[who];
    const each = n > 1 ? ` (${n} × ${who === "adult" ? "adults" : "children"})` : "";
    const value = medicalCurrency === "AED" ? range([m.AED[0] * n, m.AED[1] * n], "AED") : money(m.PKR * n, "PKR");
    return { label: `Medical fee — ${who === "adult" ? "Adult" : "Child"}${each}`, value };
  };

  const rows: InfoSection["rows"] = [
    { label: "Skills assessment fee (depending on the assessing body)", value: range(G.skillsAssessment, "AUD") },
    ...(input.visa !== "189" ? [{ label: "State nomination fee (depending on the state)", value: range(G.stateNomination, "AUD") }] : []),
    { label: "Immigration Department fee — Main Applicant", value: aud(I.main) },
    ...(f.spouse > 0 ? [{ label: "Immigration Department fee — Spouse / Partner", value: aud(I.spouse) }] : []),
    ...(f.child > 0 ? [{ label: "Immigration Department fee — Each Child", value: times(f.child, aud(I.child), aud(I.child * f.child)) }] : []),
    ...(f.spouse + f.child > 0 ? [{ label: "Immigration Department fee — Total", value: aud(auImmigrationFee(f)) }] : []),
    medical("adult", adults),
    ...(f.child > 0 ? [medical("child", f.child)] : []),
  ];

  return {
    title: "Government fees (paid directly — information only)",
    note: "Paid directly to the respective departments and bodies. TEG will not receive these amounts, and they are not included in the total. Government fees are in AUD; the medical fee is paid to the hospital and may vary depending on different factors.",
    rows,
  };
}

export const AU_COST_NOTES = [
  "TEG professional fee is fixed whatever the family size, paid in four instalments: upon signing, upon skills assessment approval, on Expression of Interest (EOI) filing and on visa grant.",
  "All government fees are paid directly to the respective departments and bodies; TEG will not receive these amounts in any form.",
  "Skills assessment fee depends on the assessing body, and the state nomination fee (subclass 190 and 491 only) depends on the state.",
  "Government fees are in AUD. Medical fees may vary depending on different factors; the final fee is paid to the hospital.",
  "Government fees are set by the Australian authorities and may change without notice.",
  "The client is responsible for the exchange rate difference.",
  "All amounts mentioned are exclusive of VAT.",
  "This quotation is valid for 30 days from the date of quotation.",
];
