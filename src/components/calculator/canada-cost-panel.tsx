"use client";

import { motion } from "motion/react";
import { Printer, RotateCcw } from "lucide-react";
import {
  CA_ASSESSMENT_BODIES,
  CA_CURRENCIES,
  CA_MEDICAL_CURRENCIES,
  CA_SETTLEMENT_FUNDS,
  DEFAULT_CA_COST_INPUT,
  type CaAssessmentBody,
  type CaCostInput,
  type CaCurrency,
  type CaMedicalCurrency,
  type CaTegFees,
} from "@/lib/calculators/canada-cost";
import type { InfoSection, Quote } from "@/lib/calculators/types";
import { AnimatedNumber, InlineMoneyInput, Stepper } from "./controls";

const INSTALMENTS: { key: Exclude<keyof CaTegFees, "nomination">; label: string }[] = [
  { key: "signing", label: "Upon signing" },
  { key: "ita", label: "On receiving ITA" },
  { key: "passport", label: "On passport request" },
];

const Label = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-1.5 font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">{children}</p>
);

/** Compact single-choice pills for the narrow sidebar. */
function Pills<T extends string>({ id, label, value, options, onChange }: { id: string; label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div>
      <Label>{label}</Label>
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

/** Info rows: label + value, or a bullet note when there is no value. */
function InfoRows({ info }: { info: InfoSection }) {
  return (
    <dl className="mt-2 space-y-2 text-xs">
      {info.rows.map((r) =>
        r.value ? (
          <div key={r.label} className="flex items-start justify-between gap-3">
            <dt className="text-muted">{r.label}</dt>
            <dd className="shrink-0 text-right font-semibold text-ink tabular">{r.value}</dd>
          </div>
        ) : (
          <div key={r.label} className="flex gap-2 text-muted">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-royal" />
            <dd>{r.label}</dd>
          </div>
        ),
      )}
    </dl>
  );
}

/** Express Entry costing, sized for the right-hand column of the CRS page. */
export function CanadaCostPanel({
  input,
  onChange,
  quote,
  info,
  funds,
}: {
  input: CaCostInput;
  onChange: (next: CaCostInput) => void;
  quote: Quote;
  info: InfoSection;
  funds: InfoSection;
}) {
  const cur = input.currency;
  const set = <K extends keyof CaCostInput>(k: K, v: CaCostInput[K]) => onChange({ ...input, [k]: v });
  const setFee = (key: keyof CaTegFees, v: number) => set("fees", { ...input.fees, [cur]: { ...input.fees[cur], [key]: v } });
  const size = input.family.main + input.family.spouse + input.family.child;
  const letters = quote.stages.map((_, i) => String.fromCharCode(65 + i)).join(" + ");

  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Cost calculator</h2>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CA_COST_INPUT)}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted hover:bg-canvas hover:text-ink"
        >
          <RotateCcw className="size-3" /> Reset
        </button>
      </div>
      <p className="mt-0.5 text-xs text-muted">Express Entry · TEG professional fee</p>

      <div className="mt-4">
        <Pills<CaCurrency>
          id="ca-cost-currency"
          label="Quote currency"
          value={cur}
          // An AED or PKR quote usually means the medical is done there too; it can still be changed below.
          onChange={(v) => onChange({ ...input, currency: v, medicalCurrency: v === "CAD" ? input.medicalCurrency : v })}
          options={(Object.keys(CA_CURRENCIES) as CaCurrency[]).map((k) => ({ value: k, label: CA_CURRENCIES[k].short }))}
        />
      </div>

      <div className="mt-4">
        <Label>
          Family · {size} {size === 1 ? "person" : "persons"}
        </Label>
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
              <Stepper
                label={label}
                value={input.family[key]}
                max={max}
                // Fewer children can't leave more children aged 14+ than there are children.
                onChange={(v) => onChange({ ...input, family: { ...input.family, [key]: v }, children14Plus: key === "child" ? Math.min(input.children14Plus, v) : input.children14Plus })}
              />
            </li>
          ))}
          {input.family.child > 0 && (
            <li className="flex items-center justify-between gap-2 px-3 py-1.5 text-sm">
              <span>
                <span className="font-semibold text-ink">Children aged 14+</span>
                <span className="block text-[11px] text-muted">Pay the biometrics fee</span>
              </span>
              <Stepper label="Children aged 14 or over" value={input.children14Plus} max={input.family.child} onChange={(v) => set("children14Plus", v)} />
            </li>
          )}
        </ul>
      </div>

      <div className="mt-4">
        <Label>TEG professional fee</Label>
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
          <span className="text-xs font-semibold text-white/70">Total ({letters})</span>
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
        <p className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Provincial nomination · if applicable · not in total</p>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">TEG fee — Ontario nomination</span>
          <span className="shrink-0">
            <InlineMoneyInput currency={cur} label="TEG fee — Provincial nomination (Ontario)" value={input.fees[cur].nomination} onChange={(v) => setFee("nomination", v)} />
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">Charged only if a nomination is pursued; paid on receiving the Invitation to Apply.</p>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Government fees · paid directly · not in total</p>
        <label className="mt-3 block">
          <Label>Qualification assessment body</Label>
          <select
            value={input.assessmentBody}
            onChange={(e) => set("assessmentBody", e.target.value as CaAssessmentBody)}
            className="h-10 w-full rounded-xl bg-white px-3 text-xs font-semibold text-ink ring-1 ring-line outline-none transition focus:ring-2 focus:ring-royal/50"
          >
            {CA_ASSESSMENT_BODIES.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} — {b.name}
              </option>
            ))}
          </select>
        </label>
        <InfoRows info={info} />
        <div className="mt-3">
          <Pills<CaMedicalCurrency>
            id="ca-cost-medical"
            label="Medical fee currency"
            value={input.medicalCurrency}
            onChange={(v) => set("medicalCurrency", v)}
            options={(Object.keys(CA_MEDICAL_CURRENCIES) as CaMedicalCurrency[]).map((k) => ({ value: k, label: `${k} · ${CA_MEDICAL_CURRENCIES[k].name}` }))}
          />
        </div>
        <p className="mt-3 text-[11px] leading-relaxed text-muted">{info.note}</p>
      </div>

      <div className="mt-5 border-t border-line pt-4">
        <p className="font-display text-[10px] font-medium uppercase tracking-[0.16em] text-muted">Settlement funds · information only</p>
        <InfoRows info={funds} />
        <p className="mt-3 text-[11px] leading-relaxed text-muted">
          {funds.note}{" "}
          <a href={CA_SETTLEMENT_FUNDS.source} target="_blank" rel="noreferrer" className="font-semibold text-royal hover:underline">
            IRCC proof of funds
          </a>
        </p>
      </div>
    </section>
  );
}
