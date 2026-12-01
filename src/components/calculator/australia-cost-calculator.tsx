"use client";

import { useMemo, useState } from "react";
import {
  AU_COST_NOTES,
  AU_CURRENCIES,
  AU_MEDICAL_CURRENCIES,
  AU_MEMBERS,
  AU_VISA_NAMES,
  auFamilySize,
  auGovernmentInfo,
  computeAuCostQuote,
  DEFAULT_AU_COST_INPUT,
  type AuCostInput,
  type AuCurrency,
  type AuMedicalCurrency,
  type AuTegFees,
} from "@/lib/calculators/australia-cost";
import type { AuVisa } from "@/lib/calculators/australia-points";
import { money } from "@/lib/format";
import { AustraliaFlag } from "@/components/flags";
import { Segmented, Stepper } from "./controls";
import { CalculatorPage, InfoBox, PersonCount, PlanDescription, StepCard } from "./shell";

export const AU_COST_DESCRIPTION = (
  <>
    TEG professional fee for General Skilled Migration in four instalments, quoted in AUD, AED or PKR and fixed whatever the family size.
    Government fees are paid directly to the departments and bodies and are shown for information only.
  </>
);

const FEE_FIELDS: { key: keyof AuTegFees; id: string; label: string; hint: string }[] = [
  { key: "signing", id: "teg-signing", label: "Upon signing", hint: "First instalment" },
  { key: "assessment", id: "teg-assessment", label: "Upon skills assessment approval", hint: "Second instalment" },
  { key: "eoi", id: "teg-eoi", label: "On EOI filing", hint: "Third instalment" },
  { key: "grant", id: "teg-grant", label: "On visa grant", hint: "Final instalment" },
];

/** Australia General Skilled Migration costing. `programme` is the calculator switch (step 2). */
export function AustraliaCostCalculator({ programme }: { programme: React.ReactNode }) {
  const [input, setInput] = useState<AuCostInput>(DEFAULT_AU_COST_INPUT);
  const quote = useMemo(() => computeAuCostQuote(input), [input]);
  const info = useMemo(() => auGovernmentInfo(input), [input]);
  const size = auFamilySize(input.family);
  const set = <K extends keyof AuCostInput>(k: K, v: AuCostInput[K]) => setInput((s) => ({ ...s, [k]: v }));
  const cur = input.currency;
  const visa = AU_VISA_NAMES[input.visa];
  const setFee = (key: keyof AuTegFees, v: number) =>
    setInput((s) => ({ ...s, fees: { ...s.fees, [s.currency]: { ...s.fees[s.currency], [key]: v } } }));

  const family = AU_MEMBERS.filter((m) => input.family[m.key] > 0).map((m) => ({ label: m.label, count: input.family[m.key] }));

  return (
    <CalculatorPage
      code="AU"
      title="Australia"
      subtitle="General Skilled Migration · Payment schedule calculator"
      flag={<AustraliaFlag className="h-14 w-[112px]" />}
      quote={quote}
      totalLabel="Total TEG professional fee"
      caption={`${visa.short} · ${cur} · ${size} ${size === 1 ? "person" : "persons"}`}
      footnote={`Figures follow the TEG Australia costing sheet. TEG fee in ${cur}; government fees are in AUD, paid directly and not in the total.`}
      notes={AU_COST_NOTES}
      info={info}
      documentTitle="Payment Schedule — Australia General Skilled Migration"
      planLabel={`General Skilled Migration — ${visa.short} (${visa.name})`}
      family={family}
      onReset={() => setInput(DEFAULT_AU_COST_INPUT)}
      tegFee={FEE_FIELDS.map((f) => ({ id: f.id, label: f.label, hint: f.hint, value: input.fees[cur][f.key], onChange: (v: number) => setFee(f.key, v) }))}
    >
      {programme}

      <StepCard step={3} title="Visa & currency">
        <Segmented<AuVisa>
          id="au-visa"
          value={input.visa}
          onChange={(v) => set("visa", v)}
          options={(Object.keys(AU_VISA_NAMES) as AuVisa[]).map((k) => ({ value: k, label: AU_VISA_NAMES[k].short, sub: AU_VISA_NAMES[k].name }))}
        />
        <PlanDescription id={input.visa}>{visa.description}</PlanDescription>
        <p className="mt-6 mb-3 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Quote currency</p>
        <Segmented<AuCurrency>
          id="au-currency"
          value={cur}
          // A PKR or AED quote usually means the medical is done there too; it can still be changed in step 5.
          onChange={(v) => setInput((s) => ({ ...s, currency: v, medicalCurrency: v === "AUD" ? s.medicalCurrency : v }))}
          options={(Object.keys(AU_CURRENCIES) as AuCurrency[]).map((k) => ({ value: k, label: AU_CURRENCIES[k].short, sub: AU_CURRENCIES[k].name }))}
        />
        <InfoBox id={`au-cur-${cur}`}>
          TEG professional fee in {AU_CURRENCIES[cur].name}: <strong className="text-ink">{money(quote.total, cur)}</strong> in four instalments. Each
          currency keeps its own amounts, and Reset puts the sheet amounts back.
        </InfoBox>
      </StepCard>

      <StepCard step={4} title="Family composition" aside={<PersonCount size={size} />}>
        <ul className="divide-y divide-line/70">
          {AU_MEMBERS.map((m) => (
            <li key={m.key} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <div>
                <p className="text-sm font-semibold text-ink">{m.label}</p>
                {m.hint && <p className="text-xs text-muted">{m.hint}</p>}
              </div>
              <Stepper
                label={m.label}
                value={input.family[m.key]}
                max={m.max}
                min={m.key === "main" ? 1 : 0}
                locked={m.key === "main"}
                onChange={(v) => set("family", { ...input.family, [m.key]: v })}
              />
            </li>
          ))}
        </ul>
        <InfoBox id="au-family">
          The TEG professional fee does not change with the family size. The Immigration Department and medical fees below are per member.
        </InfoBox>
      </StepCard>

      <StepCard step={5} title={info.title}>
        <p className="mb-3 font-display text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Medical fee currency</p>
        <Segmented<AuMedicalCurrency>
          id="au-medical-currency"
          value={input.medicalCurrency}
          onChange={(v) => set("medicalCurrency", v)}
          options={(Object.keys(AU_MEDICAL_CURRENCIES) as AuMedicalCurrency[]).map((k) => ({ value: k, label: AU_MEDICAL_CURRENCIES[k].short, sub: AU_MEDICAL_CURRENCIES[k].name }))}
        />
        <dl className="mt-5 space-y-3">
          {info.rows.map((r) => (
            <div key={r.label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line/70 pb-2 text-sm">
              <dt className="text-muted">{r.label}</dt>
              <dd className="font-semibold text-ink tabular">{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">{info.note}</p>
      </StepCard>
    </CalculatorPage>
  );
}
