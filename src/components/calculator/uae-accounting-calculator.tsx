"use client";

import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import {
  AC_BILLING,
  AC_GROUPS,
  AC_NOTES,
  acItem,
  acQtyLabel,
  acSelectedCount,
  computeAcQuote,
  DEFAULT_AC_INPUT,
  type AcInput,
  type AcItem,
  type AcService,
} from "@/lib/calculators/uae-accounting";
import { UaeFlag } from "@/components/flags";
import { InlineMoneyInput, Stepper } from "./controls";
import { CalculatorPage, InfoBox, StepCard } from "./shell";

function ServiceRow({ service, item, onChange }: { service: AcService; item: AcItem; onChange: (next: AcItem) => void }) {
  const billing = AC_BILLING[service.billing];
  const id = `ac-${service.id}`;
  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 ${item.selected ? "" : "opacity-80"}`}>
      <label htmlFor={id} className="flex min-w-0 flex-1 basis-64 cursor-pointer items-start gap-3">
        <input id={id} type="checkbox" checked={item.selected} onChange={(e) => onChange({ ...item, selected: e.target.checked })} className="peer sr-only" />
        <span
          aria-hidden
          className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md ring-1 transition peer-focus-visible:ring-2 peer-focus-visible:ring-royal/50 ${
            item.selected ? "bg-royal text-white ring-royal" : "bg-white ring-line"
          }`}
        >
          {item.selected && <Check className="size-3.5" strokeWidth={3} />}
        </span>
        <span className="min-w-0">
          <span className={`block text-sm font-semibold ${item.selected ? "text-ink" : "text-ink/80"}`}>{service.label}</span>
          <span className="block text-xs text-muted">
            {service.pkg}
            {service.note && ` · ${service.note}`}
          </span>
        </span>
      </label>
      <div className="flex items-center gap-3 pl-8 sm:pl-0">
        <span className="flex flex-col items-end gap-0.5">
          <InlineMoneyInput currency="AED" label={`Price — ${service.label}`} value={item.price} onChange={(v) => onChange({ ...item, price: v })} />
          <span className="text-[11px] text-muted">{billing.label}</span>
        </span>
        {item.selected && (
          <span className="flex flex-col items-center gap-0.5">
            <Stepper label={`Quantity — ${service.label}`} value={item.qty} min={1} max={120} onChange={(v) => onChange({ ...item, qty: v })} />
            <span className="text-[11px] text-muted">{acQtyLabel(service.billing, item.qty)}</span>
          </span>
        )}
      </div>
    </li>
  );
}

export function UaeAccountingCalculator() {
  const [input, setInput] = useState<AcInput>(DEFAULT_AC_INPUT);
  const quote = useMemo(() => computeAcQuote(input), [input]);
  const count = acSelectedCount(input);
  const setItem = (id: string, next: AcItem) => setInput((s) => ({ items: { ...s.items, [id]: next } }));

  return (
    <CalculatorPage
      code="UAEAC"
      fileCode={{ country: "UAE", programme: "AFS" }}
      title="United Arab Emirates"
      subtitle="Accounting & Financial Services · Quotation calculator"
      flag={<UaeFlag className="h-14 w-[84px]" />}
      quote={quote}
      totalLabel="Total incl. VAT — first year"
      caption={`${count} ${count === 1 ? "service" : "services"} selected`}
      footnote="Prices follow the TEG Accounting Services Pricing sheet. Amounts in AED; UAE VAT at 5% is added."
      notes={AC_NOTES}
      documentTitle="Quotation — UAE Accounting & Financial Services"
      planHeading="Services"
      planLabel="Accounting & Financial Services — United Arab Emirates"
      family={[]}
      onReset={() => setInput(DEFAULT_AC_INPUT)}
      tegFee={[]}
    >
      <StepCard step={2} title="Services" aside={<span className="text-xs font-semibold text-muted">{count} selected</span>}>
        <InfoBox id="ac-how">
          Tick the services to include in the quotation. Prices and quantities are editable. Standard prices come from the pricing sheet, and
          monthly and quarterly fees default to <strong className="text-ink">12 months</strong> and <strong className="text-ink">4 quarters</strong> for the
          first-year total.
        </InfoBox>
        <div className="mt-5 space-y-6">
          {AC_GROUPS.map((g) => {
            const chosen = g.services.filter((s) => acItem(input, s.id).selected).length;
            return (
              <section key={g.id}>
                <div className="mb-3 flex items-baseline justify-between gap-3 border-b border-line pb-2">
                  <h3 className="font-display text-[11px] font-medium uppercase tracking-[0.16em] text-royal">{g.title}</h3>
                  {chosen > 0 && <span className="text-[11px] font-semibold text-muted">{chosen} selected</span>}
                </div>
                <ul className="divide-y divide-line/70">
                  {g.services.map((s) => (
                    <ServiceRow key={s.id} service={s} item={acItem(input, s.id)} onChange={(next) => setItem(s.id, next)} />
                  ))}
                </ul>
                {g.footnote && <p className="mt-2 text-xs text-muted">* {g.footnote}</p>}
              </section>
            );
          })}
        </div>
      </StepCard>
    </CalculatorPage>
  );
}
