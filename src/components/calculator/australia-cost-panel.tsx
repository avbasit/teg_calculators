"use client";

import { motion } from "motion/react";
import { Printer, RotateCcw } from "lucide-react";
import {
  AU_CURRENCIES,
  AU_MEDICAL_CURRENCIES,
  DEFAULT_AU_COST_INPUT,
  type AuCostInput,
  type AuCurrency,
  type AuMedicalCurrency,
  type AuTegFees,
} from "@/lib/calculators/australia-cost";
import type { InfoSection, Quote } from "@/lib/calculators/types";
import { AnimatedNumber, InlineMoneyInput, Stepper } from "./controls";

const INSTALMENTS: { key: keyof AuTegFees; label: string }[] = [
  { key: "signing", label: "Upon signing" },
  { key: "assessment", label: "Upon skills assessment approval" },
  { key: "eoi", label: "On EOI filing" },
  { key: "grant", label: "On visa grant" },
];

/** Compact single-choice pills for the narrow sidebar. */
function Pills<T extends string>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div>
      <p className="mb-1.5 font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">{label}</p>
      <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-xl bg-canvas p-1 ring-1 ring-line">
        {options.map((o) => {
          const active = o.value === value;
          return (
            <button key={o.value} type="button" role="radio" aria-checked={active} onClick={() => onChange(o.value)} className="relative flex-1 rounded-lg px-2 py-1.5 text-xs font-bold">
              {active && <motion.span layoutId={`pill-${id}`} className="absolute inset-0 rounded-lg bg-white shadow-card ring-1 ring-royal/25" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className={`relative ${active ? "text-royal" : "text-ink/60"}`}>{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** General Skilled Migration costing, sized for the right-hand column of the points page. */
export function AustraliaCostPanel({
  input,
  onChange,
  quote,
  info,
}: {
  input: AuCostInput;
  onChange: (next: AuCostInput) => void;
  quote: Quote;
  info: InfoSection;
}) {
  const cur = input.currency;
  const set = <K extends keyof AuCostInput>(k: K, v: AuCostInput[K]) => onChange({ ...input, [k]: v });
  const setFee = (key: keyof AuTegFees, v: number) => set("fees", { ...input.fees, [cur]: { ...input.fees[cur], [key]: v } });
  const size = input.family.main + input.family.spouse + input.family.child;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Cost calculator</h2>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_AU_COST_INPUT)}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted hover:bg-canvas hover:text-ink"
        >
          <RotateCcw className="size-3" /> Reset
        </button>
      </div>
      <p className="mt-0.5 text-xs text-muted">General Skilled Migration · TEG professional fee</p>

      <div className="mt-4">
        <Pills<AuCurrency>
          id="au-cost-currency"
          label="Quote currency"
          value={cur}
          // An AED or PKR quote usually means the medical is done there too; it can still be changed below.
          onChange={(v) => onChange({ ...input, currency: v, medicalCurrency: v === "AUD" ? input.medicalCurrency : v })}
          options={(Object.keys(AU_CURRENCIES) as AuCurrency[]).map((k) => ({ value: k, label: AU_CURRENCIES[k].short }))}
        />
      </div>

      <div className="mt-4">
        <p className="mb-1.5 font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Family · {size} {size === 1 ? "person" : "persons"}</p>
        <ul className="divide-y divide-line/70 rounded-xl ring-1 ring-line">
          <li className="flex items-center justify-between px-3 py-2 text-sm">
            <span className="font-semibold text-ink">Main Applicant</span>
            <span className="pr-3 font-bold text-ink">1</span>
          </li>
          {(
            [
              ["spouse", "Spouse / Partner", 1],
              ["child", "Dependent Child", 10],
            ] as const
          ).map(([key, label, max]) => (
            <li key={key} className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
              <span className="font-semibold text-ink">{label}</span>
              <Stepper label={label} value={input.family[key]} max={max} onChange={(v) => set("family", { ...input.family, [key]: v })} />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4">
        <p className="mb-1.5 font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">TEG professional fee</p>
        <ul className="space-y-1.5">
          {INSTALMENTS.map((f, i) => (
            <li key={f.key} className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted">
                <span className="font-bold text-ink">{String.fromCharCode(65 + i)}.</span> {f.label}
              </span>
              <span className="shrink-0">
                <InlineMoneyInput currency={cur} label={`TEG fee — ${f.label}`} value={input.fees[cur][f.key]} onChange={(v) => setFee(f.key, v)} />
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-brand-night px-3.5 py-2.5 text-white">
          <span className="text-xs font-semibold text-white/70">Total (A + B + C + D)</span>
          <span className="text-lg font-bold">
            <AnimatedNumber value={quote.total} currency={cur} />
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">Fixed whatever the family size. Edited amounts go back to the sheet on Reset or refresh.</p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={() => window.print()}
          className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-royal text-sm font-bold text-white transition hover:bg-brand"
        >
          <Printer className="size-4" /> Print / Save as PDF
        </motion.button>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Government fees · paid directly · not in total</p>
        <dl className="mt-2 space-y-2 text-xs">
          {info.rows.map((r) => (
            <div key={r.label} className="flex items-start justify-between gap-3">
              <dt className="text-muted">{r.label}</dt>
              <dd className="shrink-0 text-right font-semibold text-ink tabular">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3">
          <Pills<AuMedicalCurrency>
            id="au-cost-medical"
            label="Medical fee currency"
            value={input.medicalCurrency}
            onChange={(v) => set("medicalCurrency", v)}
            options={(Object.keys(AU_MEDICAL_CURRENCIES) as AuMedicalCurrency[]).map((k) => ({ value: k, label: `${k} · ${AU_MEDICAL_CURRENCIES[k].name.replace(/^Medical in (the )?/, "")}` }))}
          />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">{info.note}</p>
      </div>
    </section>
  );
}
