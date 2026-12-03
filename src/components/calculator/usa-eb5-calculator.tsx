"use client";

import { useMemo, useState } from "react";
import {
  computeUsQuote,
  DEFAULT_US_INPUT,
  US_INFO,
  US_MEMBERS,
  US_NOTES,
  US_PROCESSING,
  US_RATES,
  US_ROUTES,
  usFamilySize,
  type UsInput,
  type UsProcessing,
  type UsRoute,
} from "@/lib/calculators/usa-eb5";
import { usd } from "@/lib/format";
import { UsaFlag } from "@/components/flags";
import { Segmented, Stepper } from "./controls";
import { CalculatorPage, InfoBox, PersonCount, PlanDescription, StepCard } from "./shell";

export function UsaEb5Calculator() {
  const [input, setInput] = useState<UsInput>(DEFAULT_US_INPUT);
  const quote = useMemo(() => computeUsQuote(input), [input]);
  const size = usFamilySize(input.family);
  const route = US_ROUTES[input.route];
  const aos = input.processing === "adjustment";
  const set = <K extends keyof UsInput>(k: K, v: UsInput[K]) => setInput((s) => ({ ...s, [k]: v }));
  const R = US_RATES;

  const family = US_MEMBERS.filter((m) => input.family[m.key] > 0).map((m) => ({
    label: m.label,
    count: input.family[m.key],
  }));

  return (
    <CalculatorPage
      code="US"
      fileCode={{ country: "US", programme: "EB5" }}
      title="United States"
      subtitle="EB-5 Immigrant Investor Program · Payment schedule calculator"
      flag={<UsaFlag className="h-14 w-[84px]" />}
      quote={quote}
      totalLabel="Total cost"
      caption={`${route.short} · ${US_PROCESSING[input.processing].short} · ${size} ${size === 1 ? "person" : "persons"}`}
      footnote="Figures follow the TEG EB-5 costing sheet. Amounts in USD, exclusive of VAT."
      notes={US_NOTES}
      info={US_INFO}
      documentTitle="Payment Schedule — USA EB-5 Immigrant Investor Program"
      planLabel={`EB-5 — ${route.short} (${usd(route.investment)}) · ${US_PROCESSING[input.processing].name}`}
      family={family}
      onReset={() => setInput(DEFAULT_US_INPUT)}
      tegFee={[
        { id: "retainer-advance", label: "TEG professional fee", hint: "50% advance · upon signing", value: input.retainerAdvance, onChange: (v) => set("retainerAdvance", v) },
        { id: "retainer-after-filing", label: "TEG professional fee", hint: "50% after Form I-526E filing", value: input.retainerAfterFiling, onChange: (v) => set("retainerAfterFiling", v) },
      ]}
      otherFees={[
        {
          title: "Legal fee",
          fields: [
            { id: "legal-advance", label: "Legal fee", hint: "50% advance · upon signing", value: input.legalAdvance, onChange: (v) => set("legalAdvance", v) },
            { id: "legal-before-filing", label: "Legal fee", hint: "50% before Form I-526E filing", value: input.legalBeforeFiling, onChange: (v) => set("legalBeforeFiling", v) },
            ...(aos
              ? [
                  {
                    id: "aos-preparation",
                    label: "Adjustment of Status preparation",
                    hint: "Per person · Forms I-485, I-765, I-131",
                    value: input.aosPreparation,
                    onChange: (v: number) => set("aosPreparation", v),
                  },
                ]
              : []),
          ],
        },
        {
          title: "Regional center",
          fields: [{ id: "admin-fee", label: "Admin fee (regional center)", hint: "Before Form I-526E filing", value: input.adminFee, onChange: (v) => set("adminFee", v) }],
        },
      ]}
    >
      <StepCard step={2} title="Investment plan">
        <Segmented<UsRoute>
          id="us-route"
          value={input.route}
          onChange={(v) => set("route", v)}
          options={(Object.keys(US_ROUTES) as UsRoute[]).map((k) => ({ value: k, label: US_ROUTES[k].short, sub: US_ROUTES[k].name }))}
        />
        <PlanDescription id={input.route}>{route.description}</PlanDescription>
      </StepCard>

      <StepCard step={3} title="Where will the green card be processed?">
        <Segmented<UsProcessing>
          id="us-processing"
          value={input.processing}
          onChange={(v) => set("processing", v)}
          options={(Object.keys(US_PROCESSING) as UsProcessing[]).map((k) => ({ value: k, label: US_PROCESSING[k].short, sub: US_PROCESSING[k].name }))}
        />
        <InfoBox id={`us-processing-${input.processing}`}>
          {aos ? (
            <>
              Adjustment of Status adds, per person: Form I-485 <strong className="text-ink">{usd(R.i485)}</strong>, Form I-765{" "}
              <strong className="text-ink">{usd(R.i765)}</strong>, Form I-131 <strong className="text-ink">{usd(R.i131)}</strong> and
              preparation &amp; filing <strong className="text-ink">{usd(input.aosPreparation)}</strong>.
            </>
          ) : (
            <>Filing through the embassy — no Adjustment of Status fees apply.</>
          )}
        </InfoBox>
      </StepCard>

      <StepCard step={4} title="Family composition" aside={<PersonCount size={size} />}>
        <ul className="divide-y divide-line/70">
          {US_MEMBERS.map((m) => (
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
        <InfoBox id="us-family">
          Children under 21 allowed. Green card production is <strong className="text-ink">{usd(R.greenCard)}</strong> per person,
          paid to USCIS directly after approval. All other fees are per application.
        </InfoBox>
      </StepCard>

      <StepCard step={5} title={US_INFO.title}>
        <dl className="space-y-3">
          {US_INFO.rows.map((r) => (
            <div key={r.label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line/70 pb-2 text-sm">
              <dt className="text-muted">{r.label}</dt>
              <dd className="font-semibold text-ink tabular">{r.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted">{US_INFO.note}</p>
      </StepCard>
    </CalculatorPage>
  );
}
