/**
 * UAE — Accounting & Financial Services.
 *
 * Ported from "Accounting Services Pricing.xlsx", sheet "Services Pricing" (prices in
 * column D, AED). Every service can be ticked into the quotation, with an editable
 * price and quantity. Monthly fees default to 12 months and quarterly fees to 4
 * quarters, so the total is the first-year cost. UAE VAT (5%) is added on top.
 */
import type { LineItem, PaymentStage, Quote } from "./types";

export type AcBilling = "month" | "quarter" | "year" | "once" | "occurrence";

export const AC_BILLING: Record<AcBilling, { label: string; defaultQty: number; unit: [string, string]; stage: "once" | "recurring" | "occurrence" }> = {
  month: { label: "per month", defaultQty: 12, unit: ["month", "months"], stage: "recurring" },
  quarter: { label: "per quarter", defaultQty: 4, unit: ["quarter", "quarters"], stage: "recurring" },
  year: { label: "per year", defaultQty: 1, unit: ["year", "years"], stage: "recurring" },
  once: { label: "one time", defaultQty: 1, unit: ["time", "times"], stage: "once" },
  occurrence: { label: "per occurrence", defaultQty: 1, unit: ["occurrence", "occurrences"], stage: "occurrence" },
};

export interface AcService {
  id: string;
  label: string;
  /** Column B */
  pkg: string;
  /** Column C, e.g. "Starting from" */
  note?: string;
  /** Column D, AED */
  price: number;
  billing: AcBilling;
}

export interface AcGroup {
  id: string;
  title: string;
  /** Footnote rows under the group (A32, A54, A58) */
  footnote?: string;
  services: AcService[];
}

const FROM = "Starting from";

export const AC_GROUPS: AcGroup[] = [
  {
    id: "promo",
    title: "Yearly Promo Packages",
    services: [
      { id: "promo-60", label: "Accounting and Bookkeeping (1-5 Transactions per month / 60 Transactions a year)", pkg: "Yearly Promo Package", price: 5555, billing: "year" },
      { id: "promo-120", label: "Accounting and Bookkeeping (1-10 Transactions per month / 120 Transactions a year)", pkg: "Yearly Promo Package", price: 7777, billing: "year" },
      { id: "promo-180", label: "Accounting and Bookkeeping (1-15 Transactions per month / 180 Transactions a year)", pkg: "Yearly Promo Package", price: 9999, billing: "year" },
    ],
  },
  {
    id: "monthly",
    title: "Monthly Accounting & Bookkeeping",
    services: [
      { id: "dedicated-accountant", label: "Dedicated Accountant (Inc. of VAT Reg and VAT filing, up to 500 Trans/month etc.)", pkg: "Monthly", price: 4000, billing: "month" },
      { id: "monthly-5", label: "Accounting and Bookkeeping (1-5 Transactions per month)", pkg: "Monthly", price: 500, billing: "month" },
      { id: "monthly-15", label: "Accounting and Bookkeeping (1-15 Transactions per month)", pkg: "Monthly", price: 900, billing: "month" },
      { id: "monthly-25", label: "Accounting and Bookkeeping (1-25 Transactions per month)", pkg: "Monthly", price: 1200, billing: "month" },
      { id: "monthly-50", label: "Accounting and Bookkeeping (1-50 Transactions per month)", pkg: "Monthly", price: 1500, billing: "month" },
      { id: "monthly-100", label: "Accounting and Bookkeeping (51-100 Transactions per month)", pkg: "Monthly", price: 2500, billing: "month" },
      { id: "monthly-200", label: "Accounting and Bookkeeping (101-200 Transactions per month)", pkg: "Monthly", price: 3500, billing: "month" },
    ],
  },
  {
    id: "software",
    title: "Software",
    services: [{ id: "software", label: "Bookkeeping Service - Software Cost", pkg: "Yearly", price: 1200, billing: "year" }],
  },
  {
    id: "backlog",
    title: "Backlog Transactions & Financial Reports",
    footnote: "Financial Reports should be with Backlog Transactions.",
    services: [
      { id: "backlog-10", label: "Backlog Transactions (0-10)", pkg: "One time", note: "Free if done with Financial Reports", price: 0, billing: "once" },
      { id: "backlog-50", label: "Backlog Transactions (11-50)", pkg: "One time", price: 1000, billing: "once" },
      { id: "backlog-100", label: "Backlog Transactions (51-100)", pkg: "One time", price: 2000, billing: "once" },
      { id: "backlog-200", label: "Backlog Transactions (101-200)", pkg: "One time", price: 3000, billing: "once" },
      { id: "reports-10", label: "Financial Reports (0-10)", pkg: "One time", price: 2000, billing: "once" },
      { id: "reports-50", label: "Financial Reports (11-50)", pkg: "One time", price: 2000, billing: "once" },
      { id: "reports-100", label: "Financial Reports (51-100)", pkg: "One time", price: 2000, billing: "once" },
      { id: "reports-200", label: "Financial Reports (101-200)", pkg: "One time", price: 3000, billing: "once" },
      { id: "reports-200-plus", label: "Financial Reports (200+)", pkg: "One time", price: 3000, billing: "once" },
    ],
  },
  {
    id: "registration",
    title: "VAT & Corporate Tax Registration",
    services: [
      { id: "fta-amendments", label: "FTA Portal Amendments", pkg: "On Occurrence", note: FROM, price: 1000, billing: "occurrence" },
      { id: "vat-registration", label: "VAT Registration", pkg: "One time", note: FROM, price: 1500, billing: "once" },
      { id: "vat-filing-bookkeeping", label: "VAT filing (for Bookkeeping clients only)", pkg: "Yearly", price: 2000, billing: "year" },
      { id: "vat-filing-other", label: "VAT filing (for non bookkeeping clients)", pkg: "Quarterly", price: 1500, billing: "quarter" },
      { id: "vat-deregistration", label: "VAT Deregistration", pkg: "One time", price: 2500, billing: "once" },
      { id: "ct-registration", label: "CT Registration", pkg: "One time", note: FROM, price: 1500, billing: "once" },
      { id: "ct-deregistration", label: "CT Deregistration", pkg: "One time", price: 2500, billing: "once" },
      { id: "ct-deregistration-filing", label: "CT Deregistration Final Filing", pkg: "One time", price: 1000, billing: "once" },
    ],
  },
  {
    id: "ct-filing",
    title: "Corporate Tax Filing & Transfer Pricing",
    services: [
      { id: "ct-filing-nil", label: "CT filing (No Transactions)", pkg: "Yearly", note: FROM, price: 1000, billing: "year" },
      { id: "ct-filing-5m", label: "CT filing (Turnover up to AED 5 million)", pkg: "Yearly", note: FROM, price: 2000, billing: "year" },
      { id: "tp-related", label: "Transfer Pricing - Related Parties", pkg: "On Occurrence", note: FROM, price: 15000, billing: "occurrence" },
      { id: "tp-benchmarking", label: "Transfer Pricing - Benchmarking", pkg: "On Occurrence", note: FROM, price: 10000, billing: "occurrence" },
    ],
  },
  {
    id: "audit",
    title: "Liquidation & Audit",
    footnote: "Audit Report: for every additional revenue of AED 5 Million, AED 500 will be charged.",
    services: [
      { id: "liquidation", label: "Liquidation Report", pkg: "Yearly", note: FROM, price: 2000, billing: "year" },
      { id: "liquidation-nil", label: "Liquidation Report (No Transactions)", pkg: "Yearly", note: FROM, price: 1800, billing: "year" },
      { id: "audit-5m", label: "Audit Report (up to 5 million)*", pkg: "Yearly", note: FROM, price: 2500, billing: "year" },
    ],
  },
  {
    id: "srtip",
    title: "SRTIP",
    footnote: "SRTIP: for every additional revenue of AED 4 Million, AED 500 will be charged.",
    services: [
      { id: "srtip", label: "SRTIP Liquidation Report* (Up to 3 Million) and Audit Report* (Up to 3 Million)", pkg: "Yearly", note: FROM, price: 2500, billing: "year" },
    ],
  },
  {
    id: "trc",
    title: "TRC Services",
    services: [
      { id: "trc-company-trn", label: "TRC Services - Company with TRN", pkg: "One time", note: FROM, price: 5000, billing: "once" },
      { id: "trc-company", label: "TRC Services - Company without TRN", pkg: "One time", note: FROM, price: 5000, billing: "once" },
      { id: "trc-person-trn", label: "TRC Services - Natural Person with TRN", pkg: "One time", note: FROM, price: 4500, billing: "once" },
      { id: "trc-person", label: "TRC Services - Natural Person without TRN", pkg: "One time", note: FROM, price: 4500, billing: "once" },
    ],
  },
  {
    id: "aml",
    title: "AML Services",
    services: [
      { id: "aml-registration", label: "AML Services - goAML Registration, Policy and Procedures", pkg: "One time", note: FROM, price: 5250, billing: "once" },
      { id: "aml-officer", label: "AML Services - goAML Compliance Officer (if required)", pkg: "Monthly", note: FROM, price: 3200, billing: "month" },
    ],
  },
];

export const AC_SERVICES: AcService[] = AC_GROUPS.flatMap((g) => g.services);
const BY_ID = new Map(AC_SERVICES.map((s) => [s.id, s]));

export const AC_VAT_RATE = 0.05;

/** A service's state in the quote. Only services the user has touched are stored. */
export interface AcItem {
  selected: boolean;
  price: number;
  qty: number;
}

export interface AcInput {
  items: Record<string, AcItem>;
}

export const DEFAULT_AC_INPUT: AcInput = { items: {} };

export function acItem(input: AcInput, id: string): AcItem {
  const s = BY_ID.get(id);
  if (!s) throw new Error(`Unknown service ${id}`);
  return input.items[id] ?? { selected: false, price: s.price, qty: AC_BILLING[s.billing].defaultQty };
}

export function acSelectedCount(input: AcInput): number {
  return AC_SERVICES.filter((s) => acItem(input, s.id).selected).length;
}

const cents = (n: number) => Math.round(n * 100) / 100;

export const acQtyLabel = (billing: AcBilling, qty: number) => `${qty} × ${AC_BILLING[billing].unit[qty === 1 ? 0 : 1]}`;

function serviceLine(s: AcService, item: AcItem): LineItem {
  const b = AC_BILLING[s.billing];
  return {
    id: s.id,
    label: s.label,
    detail: [s.note, acQtyLabel(s.billing, item.qty)].filter(Boolean).join(" · "),
    timeline: b.label.charAt(0).toUpperCase() + b.label.slice(1),
    unit: item.price,
    qty: item.qty,
    total: cents(item.price * item.qty),
  };
}

function stage(id: string, title: string, subtotalLabel: string, short: string, lines: LineItem[]): PaymentStage {
  return { id, title, subtotalLabel, short, lines, subtotal: cents(lines.reduce((s, l) => s + l.total, 0)) };
}

export function computeAcQuote(input: AcInput): Quote {
  const chosen = AC_SERVICES.map((s) => ({ s, item: acItem(input, s.id) })).filter(({ item }) => item.selected && item.qty > 0);
  const lines = (kind: (typeof AC_BILLING)[AcBilling]["stage"]) => chosen.filter(({ s }) => AC_BILLING[s.billing].stage === kind).map(({ s, item }) => serviceLine(s, item));

  const stages = [
    stage("once", "One-time fees", "One-time Fees", "One-time", lines("once")),
    stage("recurring", "Recurring fees — first year", "Recurring Fees (First Year)", "Recurring (year 1)", lines("recurring")),
    stage("occurrence", "On occurrence", "On Occurrence", "On occurrence", lines("occurrence")),
  ].filter((s) => s.lines.length > 0);

  const net = cents(stages.reduce((sum, s) => sum + s.subtotal, 0));
  if (net > 0) {
    stages.push(
      stage("vat", "VAT", "VAT", "VAT 5%", [
        { id: "vat", label: "VAT (5%)", detail: "UAE VAT on the services above", unit: cents(net * AC_VAT_RATE), qty: 1, total: cents(net * AC_VAT_RATE) },
      ]),
    );
  }

  return { currency: "AED", stages, total: cents(stages.reduce((sum, s) => sum + s.subtotal, 0)), familySize: 0 };
}

export const AC_NOTES = [
  "All prices are in AED. UAE VAT at 5% is added to the total.",
  "The total covers the first year: monthly fees are counted for 12 months and quarterly fees for 4 quarters unless the quantity is changed. Recurring fees continue at the same rates after the first year.",
  "Prices marked \"starting from\" are minimums; the final price depends on the client's volume and scope.",
  "Financial Reports should be with Backlog Transactions. Backlog Transactions (0-10) are free when done with Financial Reports.",
  "Audit Report: for every additional revenue of AED 5 Million, AED 500 will be charged. SRTIP: for every additional revenue of AED 4 Million, AED 500 will be charged.",
  "This quotation is valid for 30 days from the date of quotation.",
];
