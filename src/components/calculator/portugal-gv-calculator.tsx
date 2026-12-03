"use client";

import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  computePtGvQuote,
  DEFAULT_PT_GV_INPUT,
  PT_GV_MEMBERS,
  PT_GV_NOTES,
  PT_GV_OPTIONS,
  PT_GV_RATES,
  ptGvFamilySize,
  ptGvInvestment,
  ptGvReturnsInfo,
  type PtGvDonation,
  type PtGvInput,
  type PtGvOption,
} from "@/lib/calculators/portugal-gv";
import { money } from "@/lib/format";
import { PortugalFlag } from "@/components/flags";
import { MoneyInput, Segmented, Stepper } from "./controls";
import { CalculatorPage, InfoBox, PersonCount, PlanDescription, StepCard } from "./shell";

const eur = (n: number) => money(n, "EUR");

export const PT_GV_DESCRIPTION =
  "Residence by investment through an investment fund, a cultural & heritage donation or job creation. Visa-free Schengen travel with a 7-day-a-year stay requirement.";

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-2 flex items-start gap-1.5 text-xs font-semibold text-amber-700">
      <AlertTriangle className="mt-px size-3.5 shrink-0" /> {children}
    </p>
  );
}

/** Percentage field that keeps what is being typed ("1.") while the parent holds a number. */
function PercentInput({ value, onChange, label, hint }: { value: number; onChange: (v: number) => void; label: string; hint?: string }) {
  const [text, setText] = useState(String(value));
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    // Reset or another outside change: show the new value.
    setPrev(value);
    if (Number.parseFloat(text) !== value) setText(String(value));
  }
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink">{label}</span>
      {hint && <span className="mt-0.5 block text-xs text-muted">{hint}</span>}
      <span className="mt-2 flex h-11 items-center rounded-xl bg-white ring-1 ring-line transition focus-within:ring-2 focus-within:ring-royal/50">
        <input
          type="text"
          inputMode="decimal"
          value={text}
          placeholder="0"
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 6);
            setText(t);
            const v = Number.parseFloat(t) || 0;
            setPrev(v);
            onChange(v);
          }}
          className="h-full w-full rounded-xl bg-transparent pl-3.5 text-sm font-semibold text-ink tabular outline-none placeholder:text-muted/50"
        />
        <span className="pl-1 pr-3.5 text-sm font-semibold text-muted">%</span>
      </span>
    </label>
  );
}

/** Portugal Golden Visa. `programme` is the country page's programme card (step 2). */
export function PortugalGvCalculator({ programme }: { programme: React.ReactNode }) {
  const [input, setInput] = useState<PtGvInput>(DEFAULT_PT_GV_INPUT);
  const quote = useMemo(() => computePtGvQuote(input), [input]);
  const returns = useMemo(() => ptGvReturnsInfo(input), [input]);
  const used = ptGvInvestment(input);
  const size = ptGvFamilySize(input.family);
  const option = PT_GV_OPTIONS[input.option];
  const set = <K extends keyof PtGvInput>(k: K, v: PtGvInput[K]) => setInput((s) => ({ ...s, [k]: v }));
  const R = PT_GV_RATES;

  const family = PT_GV_MEMBERS.filter((m) => input.family[m.key] > 0).map((m) => ({ label: m.label, count: input.family[m.key] }));

  return (
    <CalculatorPage
      code="PTGV"
      title="Portugal"
      subtitle={`Golden Visa · ${option.short} · Payment schedule calculator`}
      flag={<PortugalFlag className="h-14 w-[84px]" />}
      quote={quote}
      totalLabel="Grand total"
      caption={`Golden Visa · ${option.short} · ${size} ${size === 1 ? "person" : "persons"}`}
      footnote="Figures follow the TEG Portugal Golden Visa cost calculator (Funds, Donation and Job Creation options). Amounts in EUR. Government fees are subject to change."
      notes={PT_GV_NOTES}
      documentTitle={`Payment Schedule — Portugal Golden Visa (${option.short})`}
      planLabel={`Golden Visa — ${option.name}`}
      family={family}
      onReset={() => setInput(DEFAULT_PT_GV_INPUT)}
      info={returns ?? undefined}
      tegFee={[{ id: "teg-fee", label: "TEG professional fee", hint: "Full fee · 50% in advance, 50% after approval", value: input.tegFee, onChange: (v) => set("tegFee", v) }]}
      otherFees={[
        {
          title: "Lawyer fee",
          fields: [{ id: "lawyer-fee", label: "Lawyer fee", hint: "Full fee · 50% in advance, 50% before submission", value: input.lawyerFee, onChange: (v) => set("lawyerFee", v) }],
        },
      ]}
    >
      {programme}

      <StepCard step={3} title="Golden Visa option">
        <Segmented<PtGvOption>
          id="pt-gv-option"
          value={input.option}
          onChange={(v) => set("option", v)}
          options={(Object.keys(PT_GV_OPTIONS) as PtGvOption[]).map((k) => ({ value: k, label: PT_GV_OPTIONS[k].short, sub: PT_GV_OPTIONS[k].sub }))}
        />
        <PlanDescription id={`gv-${input.option}`}>{option.description}</PlanDescription>

        <div className="mt-5">
          {input.option === "funds" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <MoneyInput
                  currency="EUR"
                  label="Investment amount"
                  hint={`Minimum ${eur(R.fundMinimum)}`}
                  value={input.fundInvestment}
                  onChange={(v) => set("fundInvestment", v)}
                />
                {input.fundInvestment < R.fundMinimum && <Warning>Below the {eur(R.fundMinimum)} minimum — the quote uses {eur(R.fundMinimum)}.</Warning>}
              </div>
              <div>
                <PercentInput
                  label="Subscription fee"
                  hint={`Minimum ${R.subscriptionPct}% · ${eur(used.subscriptionFee)} on ${eur(used.investment)}`}
                  value={input.subscriptionPct}
                  onChange={(v) => set("subscriptionPct", v)}
                />
                {input.subscriptionPct < R.subscriptionPct && <Warning>Below the {R.subscriptionPct}% minimum — the quote uses {R.subscriptionPct}%.</Warning>}
              </div>
            </div>
          )}
          {input.option === "donation" && (
            <Segmented<`${PtGvDonation}`>
              id="pt-gv-donation"
              value={`${input.donation}`}
              onChange={(v) => set("donation", Number(v) as PtGvDonation)}
              options={R.donations.map((d) => ({ value: `${d}` as `${PtGvDonation}`, label: eur(d), sub: d === 200_000 ? "Low-density areas" : "Standard donation" }))}
            />
          )}
          {input.option === "job-creation" && (
            <p className="text-sm text-muted">
              Investment of <strong className="text-ink">{eur(R.jobCreation)}</strong>, fixed.
            </p>
          )}
        </div>
      </StepCard>

      <StepCard step={4} title="Family composition" aside={<PersonCount size={size} />}>
        <ul className="divide-y divide-line/70">
          {PT_GV_MEMBERS.map((m) => (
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
        <InfoBox id="pt-gv-gov">
          AIMA fees per person: residence permit application <strong className="text-ink">{eur(R.permitApplication)}</strong> and Golden Visa card{" "}
          <strong className="text-ink">{eur(R.card)}</strong>; at each renewal (year 2 and year 5) <strong className="text-ink">{eur(R.renewalApplication)}</strong>{" "}
          + <strong className="text-ink">{eur(R.renewalCard)}</strong>. Lawyer and TEG fees do not change with the family size.
        </InfoBox>
      </StepCard>
    </CalculatorPage>
  );
}
