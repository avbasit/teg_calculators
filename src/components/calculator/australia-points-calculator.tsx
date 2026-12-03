"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, ChevronDown, ChevronRight, ExternalLink, MapPin, Printer, RotateCcw, Search, X } from "lucide-react";
import {
  AU_BADGE_LABEL,
  AU_DISCLAIMER,
  AU_FAQ,
  AU_HELP,
  AU_LINKS,
  AU_POINTS_TABLE,
  AU_PROGRAM_STATUS,
  AU_SALARIES,
  AU_STATES,
  AU_VISAS,
  computeAuPoints,
  DEFAULT_AU_INPUT,
  encodeAuInput,
  auListLabel,
  findAuOccupation,
  searchAuOccupations,
  type AuInput,
  type AuOption,
  type AuProgramStatus,
  type AuResult,
  type AuState,
} from "@/lib/calculators/australia-points";
import { num } from "@/lib/format";
import { AustraliaFlag } from "@/components/flags";
import { AnimatedNumber, Switch } from "./controls";
import { StepCard, useQuoteStamp } from "./shell";
import { AustraliaPointsDocument } from "./australia-points-document";
import { AustraliaCostPanel } from "./australia-cost-panel";
import { quoteFileName, usePrintFileName } from "./print-name";
import { QuoteDocument } from "./quote-document";
import {
  AU_COST_NOTES,
  AU_MEMBERS,
  auGovernmentInfo,
  computeAuCostQuote,
  DEFAULT_AU_COST_INPUT,
  type AuCostInput,
} from "@/lib/calculators/australia-cost";

const T = AU_POINTS_TABLE;
const Y = T.yesNo;

/* ---------- Small pieces ---------- */

const selectCls =
  "mt-2 h-11 w-full rounded-xl bg-white px-3 text-sm font-semibold text-ink ring-1 ring-line outline-none transition focus:ring-2 focus:ring-royal/50";

function Pts({ value, muted = false }: { value: number; muted?: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular ${
        value > 0 && !muted ? "bg-royal text-white" : "bg-canvas text-muted ring-1 ring-line"
      }`}
    >
      {value} pts
    </span>
  );
}

function Help({ rules, link }: { rules: readonly string[]; link: string }) {
  return (
    <details className="group mt-3 text-xs text-muted">
      <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-royal">
        <ChevronDown className="size-3.5 transition group-open:rotate-180" /> Rules
      </summary>
      <ul className="mt-2 space-y-1.5 rounded-xl bg-canvas px-4 py-3 leading-relaxed">
        {rules.map((r) => (
          <li key={r} className="flex gap-2">
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-royal" />
            {r}
          </li>
        ))}
        <li>
          <a href={link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-royal hover:underline">
            Check complete requirements <ExternalLink className="size-3" />
          </a>
        </li>
      </ul>
    </details>
  );
}

function Factor({ title, points, children, help, note }: { title: string; points: number; children: React.ReactNode; help?: { rules: readonly string[]; link: string }; note?: string }) {
  return (
    <div className="border-b border-line/70 py-5 first:pt-0 last:border-0 last:pb-0">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        <Pts value={points} />
      </div>
      {children}
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
      {help && <Help {...help} />}
    </div>
  );
}

function Options<T extends string>({ name, options, value, onChange }: { name: string; options: readonly AuOption[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id as T)}
            className={`flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left ring-1 transition ${
              active ? "bg-royal-soft ring-2 ring-royal" : "bg-white ring-line hover:ring-royal/40"
            }`}
          >
            <span>
              <span className={`block text-sm font-semibold ${active ? "text-royal" : "text-ink"}`}>{o.label}</span>
              {o.sub && <span className="mt-0.5 block text-[11px] leading-snug text-muted">{o.sub}</span>}
            </span>
            <span className={`shrink-0 text-xs font-bold tabular ${o.ineligible ? "text-red-600" : active ? "text-royal" : "text-muted"}`}>
              {o.ineligible ? "Not eligible" : `${o.points}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function YesNo({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-canvas px-4 py-3">
      <span className="text-sm text-ink">{checked ? "Yes" : "No"}</span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-royal" />
      {label}
    </label>
  );
}

function Warning({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 flex gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/* ---------- Occupation search ---------- */

/** Short eligibility tag for the search list, e.g. "189 · 190 · 491 · 491F" or "Not eligible". */
const visaTag = (visas: string[]) => (visas.length ? visas.join(" · ") : "Not eligible");

function OccupationPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const selected = findAuOccupation(value);
  const matches = useMemo(() => searchAuOccupations(query), [query]);

  if (selected) {
    return (
      <div className="mt-2 flex items-center justify-between gap-3 rounded-xl bg-royal-soft px-3.5 py-2.5 ring-1 ring-royal/25">
        <span className="text-sm">
          <span className="font-mono text-xs font-semibold text-royal">{selected.code}</span>{" "}
          <span className="font-semibold text-ink">{selected.title}</span>
          <span className="block text-xs text-muted">
            {auListLabel(selected, true)}
            {selected.authority && ` · assessed by ${selected.authority}`}
          </span>
          {selected.note && <span className="mt-0.5 block text-xs text-amber-700">{selected.note}</span>}
        </span>
        <button type="button" onClick={() => onChange("")} aria-label="Change occupation" className="rounded-full p-1.5 text-muted hover:bg-white hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative mt-2">
      <span className="flex h-11 items-center rounded-xl bg-white ring-1 ring-line transition focus-within:ring-2 focus-within:ring-royal/50">
        <Search className="ml-3.5 size-4 shrink-0 text-muted" />
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls="au-occupations"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder="Search 700+ occupations by title or ANZSCO code, e.g. 261313"
          className="h-full w-full bg-transparent px-3 text-sm font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted/60"
        />
      </span>
      {open && (
        <ul id="au-occupations" role="listbox" className="absolute inset-x-0 top-12 z-20 max-h-72 overflow-auto rounded-xl bg-white py-1 shadow-lift ring-1 ring-line">
          {matches.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(o.id);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm hover:bg-royal-soft"
              >
                <span>
                  <span className="font-mono text-xs text-muted">{o.code}</span> <span className="font-semibold text-ink">{o.title}</span>
                </span>
                <span className={`shrink-0 text-[11px] font-semibold ${o.visas.length ? "text-royal" : "text-muted"}`}>{visaTag(o.visas.map((v) => AU_BADGE_LABEL[v]))}</span>
              </button>
            </li>
          ))}
          {matches.length === 0 && <li className="px-3.5 py-2 text-sm text-muted">No match in the occupation list.</li>}
        </ul>
      )}
    </div>
  );
}

/* ---------- Program status ---------- */

function StatusDot({ s }: { s: AuProgramStatus }) {
  const label = { open: "Open", partly: "Partly open", closed: "Closed" }[s];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
      {s === "open" && <span className="size-2.5 rounded-full bg-emerald-500" />}
      {s === "partly" && <span className="size-2.5 rounded-full bg-[linear-gradient(90deg,#10b981_50%,#d1d5db_50%)]" />}
      {s === "closed" && <span className="size-2.5 rounded-full ring-2 ring-red-500 ring-inset" />}
      {label}
    </span>
  );
}

function ProgramStatus() {
  const S = AU_PROGRAM_STATUS;
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Program status</h2>
        <span className="rounded-full bg-royal-soft px-2.5 py-1 text-[11px] font-bold text-royal">Checked {S.lastChecked}</span>
      </div>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-canvas px-3.5 py-2.5 text-sm">
        <span className="font-semibold text-ink">189 Skilled Independent</span>
        <StatusDot s={S.subclass189} />
      </div>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="text-left font-display text-[11px] uppercase tracking-[0.14em] text-muted">
            <th className="py-2 font-medium">State</th>
            <th className="py-2 font-medium">190</th>
            <th className="py-2 font-medium">491</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line/70">
          {S.states.map((r) => (
            <tr key={r.state}>
              <td className="py-2 font-semibold text-ink">{r.state}</td>
              <td className="py-2">
                <StatusDot s={r["190"]} />
              </td>
              <td className="py-2">
                <StatusDot s={r["491"]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">For reference only. States open and close their 190 and 491 programs during the year; confirm on the state website before advising a client.</p>
    </section>
  );
}

/* ---------- Result card ---------- */

function ResultCard({ input, result, date, onReset }: { input: AuInput; result: AuResult; date: string; onReset: () => void }) {
  const occupation = findAuOccupation(input.occupation);
  const badges = occupation?.visas ?? [];
  const location = input.location ? [input.location.toUpperCase(), input.location === "onshore" ? input.state : ""].filter(Boolean).join(" • ") : "";

  return (
    <section id="result" className="scroll-mt-36">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-night via-brand-deep to-royal p-6 text-white shadow-lift sm:p-8">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-royal/50 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs font-medium uppercase tracking-[0.2em] text-white/60">Australia · Skilled points</p>
              {result.eligible ? (
                <>
                  <p className="mt-2 text-5xl font-bold tracking-tight">
                    <AnimatedNumber value={result.base} currency={null} /> <span className="text-2xl text-white/70">pts</span>
                  </p>
                  <p className="mt-1 text-sm text-white/70">+5 for 190 · +15 for 491</p>
                </>
              ) : (
                <p className="mt-3 text-2xl font-bold">Not eligible for points-tested visas</p>
              )}
            </div>
            <Image src="/brand/teg-logo-white.webp" alt="TEG" width={90} height={60} className="h-12 w-auto opacity-90" />
          </div>

          {result.eligible ? (
            <div className="mt-6 grid grid-cols-3 gap-2">
              {AU_VISAS.map((v) => {
                const pass = result.passes[v.id];
                return (
                  <div key={v.id} className={`rounded-2xl p-3 ring-1 ${pass ? "bg-emerald-400/15 ring-emerald-300/40" : "bg-white/5 ring-white/15"}`}>
                    <p className="text-xs font-semibold text-white/70">Subclass {v.id}</p>
                    <p className="mt-1 text-2xl font-bold tabular">{result.totals[v.id]}</p>
                    <p className={`mt-1 flex items-center gap-1 text-[11px] font-semibold leading-tight ${pass ? "text-emerald-200" : "text-white/60"}`}>
                      {pass ? <Check className="size-3 shrink-0" /> : <X className="size-3 shrink-0" />}
                      {pass ? "Eligible to lodge an EOI" : `Below ${T.passMark}`}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/80">
              Applicants aged 45 or over at the time of invitation cannot be invited for subclass 189, 190 or 491.
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {occupation ? (
              badges.length > 0 ? (
                badges.map((b) => (
                  <span key={b} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-night">
                    <Check className="size-3.5 text-emerald-600" /> {AU_BADGE_LABEL[b]}
                  </span>
                ))
              ) : (
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/80">Not eligible for subclass 189, 190 or 491</span>
              )
            ) : (
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/70">Select an occupation to see which visas it can use</span>
            )}
          </div>
          {(occupation || location) && (
            <div className="mt-3 space-y-1 text-sm">
              {occupation && (
                <p className="font-semibold">
                  <span className="font-mono text-white/70">{occupation.code}</span> {occupation.title}
                </p>
              )}
              {location && (
                <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-white/70">
                  <MapPin className="size-3.5" /> {location}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {result.factors.map((f) => (
              <div key={f.key} className={`rounded-xl px-3 py-2.5 ${f.points > 0 ? "bg-white/12 ring-1 ring-white/15" : "bg-white/5 opacity-55"}`}>
                <p className="text-[11px] font-semibold text-white/70">{f.label}</p>
                <p className="text-lg font-bold tabular">{f.points}</p>
                {f.note && <p className="text-[10px] leading-tight text-white/60">{f.raw !== undefined ? `${f.raw} raw · ` : ""}{f.note.toLowerCase()}</p>}
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-[11px] text-white/60">
            <span>{date && `Created on ${date}`}</span>
            <span className="font-semibold tracking-wide">tegconsultancy.com</span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-white/50">{AU_DISCLAIMER}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => window.print()} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-night text-sm font-bold text-white transition hover:bg-brand">
          <Printer className="size-4" /> Print / Save as PDF
        </button>
        <button type="button" onClick={onReset} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-ink ring-1 ring-line transition hover:ring-royal/40">
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>
      {result.eligible && (
        <p className="mt-3 px-1 text-xs leading-relaxed text-muted">
          {T.passMark} points lets you lodge an EOI, but invitations for most occupations need more than {T.passMark}. Points are counted on the day you are invited.
        </p>
      )}
    </section>
  );
}

/* ---------- Explainer ---------- */

const TABLE_ROWS: { factor: string; options: { label: string; points: string }[] }[] = [
  { factor: "Age", options: T.factors.age.map((o) => ({ label: o.label, points: "ineligible" in o ? "Not eligible" : String(o.points) })) },
  { factor: "English", options: T.factors.english.map((o) => ({ label: o.label, points: String(o.points) })) },
  { factor: "Skilled work outside Australia (last 10 years)", options: T.factors.overseasEmployment.map((o) => ({ label: o.label, points: String(o.points) })) },
  { factor: "Skilled work in Australia (last 10 years)", options: T.factors.australianEmployment.map((o) => ({ label: o.label, points: String(o.points) })) },
  { factor: "Highest qualification", options: T.factors.qualification.map((o) => ({ label: o.label, points: String(o.points) })) },
  {
    factor: "Other",
    options: [
      { label: "Australian study requirement", points: String(Y.australianStudy) },
      { label: "Study in regional Australia", points: String(Y.regionalStudy) },
      { label: "Specialist education qualification", points: String(Y.specialistStudy) },
      { label: "Credentialled community language", points: String(Y.naati) },
      { label: "Professional Year in Australia", points: String(Y.professionalYear) },
    ],
  },
  { factor: "Partner", options: T.factors.partner.map((o) => ({ label: o.label, points: String(o.points) })) },
  {
    factor: "Nomination",
    options: [
      { label: "190 state or territory nomination", points: String(T.nomination["190"]) },
      { label: "491 state nomination or family sponsorship", points: String(T.nomination["491"]) },
    ],
  },
];

function Explainer() {
  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-lg font-bold text-ink">How the points test works</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Subclasses 189, 190 and 491 are points-tested. You score points for age, English, skilled work, qualifications and other factors, then lodge an
          Expression of Interest (EOI) in SkillSelect. The pass mark is {T.passMark} points, including nomination points. Overseas and Australian
          employment together count for at most {T.employmentCap} points, and only your highest qualification counts.
        </p>
        <div className="mt-5 overflow-hidden rounded-xl ring-1 ring-line">
          <table className="w-full text-sm">
            <tbody>
              {TABLE_ROWS.map((g) =>
                g.options.map((o, i) => (
                  <tr key={`${g.factor}-${o.label}`} className="border-t border-line/70 first:border-0">
                    {i === 0 && (
                      <th rowSpan={g.options.length} className="w-1/3 bg-canvas px-3 py-2 text-left align-top text-xs font-bold text-ink">
                        {g.factor}
                      </th>
                    )}
                    <td className="px-3 py-2 text-muted">{o.label}</td>
                    <td className="px-3 py-2 text-right font-semibold text-ink tabular">{o.points}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          Points table {T.version}, in effect from {T.effectiveFrom}. A new points test was announced in the 2026–27 Federal Budget but is not yet
          legislated.
        </p>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-lg font-bold text-ink">Frequently asked questions</h2>
        <div className="mt-3 divide-y divide-line/70">
          {AU_FAQ.map((f) => (
            <details key={f.q} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-ink">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-muted transition group-open:rotate-180" />
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-cream p-5 sm:p-6">
        <h2 className="font-bold text-ink">Next steps</h2>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {[
            ["Official points table", AU_LINKS.pointsTable],
            ["Skilled occupation list", AU_LINKS.occupationList],
            ["SkillSelect invitation rounds", AU_LINKS.invitationRounds],
            ["English language requirements", AU_LINKS.english],
          ].map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-royal hover:underline">
                {label} <ExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-muted">{AU_DISCLAIMER}</p>
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

/** Australia General Skilled Migration: points test in the main column, costing in the right-hand column. */
export function AustraliaCalculator({ initial = DEFAULT_AU_INPUT }: { initial?: AuInput }) {
  const [input, setInput] = useState<AuInput>(initial);
  const [clientName, setClientName] = useState("");
  const [cost, setCost] = useState<AuCostInput>(DEFAULT_AU_COST_INPUT);
  const quote = useMemo(() => computeAuCostQuote(cost), [cost]);
  const govInfo = useMemo(() => auGovernmentInfo(cost), [cost]);
  const stamp = useQuoteStamp("AU");
  usePrintFileName(quoteFileName("AU", "GSM", clientName, stamp.reference));
  const result = useMemo(() => computeAuPoints(input), [input]);
  const set = <K extends keyof AuInput>(k: K, v: AuInput[K]) => setInput((s) => ({ ...s, [k]: v }));
  const score = (key: string) => result.factors.find((f) => f.key === key)?.points ?? 0;
  const onshore = input.location === "onshore";
  const specialistWarning = input.specialistStudy && (T.factors.qualification.find((o) => o.id === input.qualification)?.points ?? 0) < 15;

  // Keep the points answers in the address bar so a copied link reopens the same profile.
  useEffect(() => {
    const qs = encodeAuInput(input);
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [input]);

  const costPanel = <AustraliaCostPanel input={cost} onChange={setCost} quote={quote} info={govInfo} />;

  const experienceNote = result.employment.capped
    ? `Overseas and Australian experience add up to ${result.employment.raw}; only ${T.employmentCap} count (capped at ${T.employmentCap} combined).`
    : undefined;

  return (
    <>
      <div className="print:hidden">
      {/* Heading */}
      <div className="relative overflow-hidden border-b border-line bg-white">
        <div className="absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-royal-soft/70 to-transparent" />
        <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1.5 text-xs font-semibold text-muted">
            <Link href="/" className="hover:text-royal">
              Calculators
            </Link>
            <ChevronRight className="size-3.5" />
            <span className="text-ink">Australia</span>
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <motion.div initial={{ opacity: 0, rotate: -8, scale: 0.8 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} className="overflow-hidden rounded-xl shadow-card ring-1 ring-black/5">
              <AustraliaFlag className="h-14 w-[112px]" />
            </motion.div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Australia</h1>
              <p className="text-sm text-muted">General Skilled Migration · Points & cost calculator · Subclasses 189, 190 and 491</p>
            </div>
            <a
              href={AU_LINKS.pointsTable}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-royal shadow-card ring-1 ring-line hover:ring-royal/40"
            >
              Official points table <ExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:px-8">
        <div className="min-w-0 space-y-6">
          {/* Sticky score bar */}
          <div className="sticky top-16 z-30 -mx-1">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-brand-night/95 px-4 py-3 text-white shadow-lift backdrop-blur">
              <div className="min-w-0">
                <p className="text-sm">
                  Your points:{" "}
                  {result.eligible ? (
                    <strong className="text-lg">
                      <AnimatedNumber value={result.base} currency={null} /> pts
                    </strong>
                  ) : (
                    <strong className="text-red-300">Not eligible</strong>
                  )}
                </p>
                <p className="truncate text-xs text-white/60">+5 with 190 nomination · +15 with 491 nomination</p>
              </div>
              <a href="#result" className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-brand-night">
                Breakdown ↓
              </a>
            </div>
          </div>

          <div className="space-y-6">
            <StepCard step={1} title="Client">
              <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                <label className="block">
                  <span className="text-sm font-semibold text-ink">Client name</span>
                  <input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g. Mr. Ahmed Khan"
                    className="mt-2 h-11 w-full rounded-xl px-3.5 text-sm font-semibold text-ink ring-1 ring-line outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:ring-2 focus:ring-royal/50"
                  />
                </label>
                <div className="text-sm sm:text-right">
                  <span className="font-semibold text-ink">Assessment</span>
                  <p className="mt-2 font-mono text-xs leading-5 text-muted">
                    {stamp.reference}
                    <br />
                    {stamp.date}
                  </p>
                </div>
              </div>
            </StepCard>

            {/* 2 · Profile */}
            <StepCard step={2} title="Your profile" aside={<span className="text-xs font-semibold text-muted">No points</span>}>
              <p className="-mt-3 mb-5 text-xs text-muted">These answers set the visa badges and the result card. They do not change your points.</p>
              <div className="space-y-5">
                <label className="block">
                  <span className="text-sm font-semibold text-ink">What is your occupation?</span>
                  <OccupationPicker value={input.occupation} onChange={(v) => set("occupation", v)} />
                </label>
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-sm font-semibold text-ink">Select your location</span>
                    <select
                      value={input.location}
                      onChange={(e) => {
                        const loc = e.target.value as AuInput["location"];
                        setInput((s) => (loc === "onshore" ? { ...s, location: loc } : { ...s, location: loc, state: "", livingInDra: false, salary: -1 }));
                      }}
                      className={selectCls}
                    >
                      <option value="">Select location</option>
                      <option value="onshore">Onshore (in Australia)</option>
                      <option value="offshore">Offshore (outside Australia)</option>
                    </select>
                  </label>
                  {onshore && (
                    <label className="block">
                      <span className="text-sm font-semibold text-ink">Residence state</span>
                      <select value={input.state} onChange={(e) => set("state", e.target.value as "" | AuState)} className={selectCls}>
                        <option value="">Select state</option>
                        {AU_STATES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.id} — {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {onshore && (
                    <label className="block">
                      <span className="text-sm font-semibold text-ink">What is your current salary?</span>
                      <select value={input.salary} onChange={(e) => set("salary", Number(e.target.value))} className={selectCls}>
                        <option value={-1}>Select salary</option>
                        {AU_SALARIES.map((s) => (
                          <option key={s} value={s}>
                            At least AUD {num(s)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                <div className="space-y-3 rounded-xl bg-canvas px-4 py-4">
                  {onshore && <CheckRow label="I am living in a Designated Regional Area (DRA)" checked={input.livingInDra} onChange={(v) => set("livingInDra", v)} />}
                  <CheckRow
                    label="I have at least 1 year of skilled work experience in my nominated or a closely related occupation"
                    checked={input.hasOneYearExp}
                    onChange={(v) => set("hasOneYearExp", v)}
                  />
                  <CheckRow label="I am currently working in my nominated or a closely related occupation" checked={input.workingInNominated} onChange={(v) => set("workingInNominated", v)} />
                  <CheckRow label="I am currently working in a Skill Level 1, 2 or 3 occupation" checked={input.workingInSkilled} onChange={(v) => set("workingInSkilled", v)} />
                </div>
              </div>
            </StepCard>

            {/* 3 · Points test */}
            <StepCard step={3} title="Points test">
              <Factor title="Age" points={score("age")} help={AU_HELP.age} note="Age bands and experience can change while your EOI waits — points are counted on the day you are invited.">
                <Options name="Age" options={T.factors.age} value={input.age} onChange={(v) => set("age", v)} />
                {!result.eligible && <Warning>Not eligible for points-tested visas. Applicants must be under 45 when invited.</Warning>}
              </Factor>
              <Factor title="English" points={score("english")} help={AU_HELP.english}>
                <Options name="English" options={T.factors.english} value={input.english} onChange={(v) => set("english", v)} />
              </Factor>
              <Factor title="Skilled work outside Australia (last 10 years)" points={score("overseasEmployment")} help={AU_HELP.employment} note={experienceNote}>
                <Options name="Overseas employment" options={T.factors.overseasEmployment} value={input.overseasEmployment} onChange={(v) => set("overseasEmployment", v)} />
              </Factor>
              <Factor title="Skilled work in Australia (last 10 years)" points={score("australianEmployment")} help={AU_HELP.employment} note={experienceNote}>
                <Options name="Australian employment" options={T.factors.australianEmployment} value={input.australianEmployment} onChange={(v) => set("australianEmployment", v)} />
              </Factor>
              <Factor title="Highest qualification" points={score("qualification")} help={AU_HELP.qualification}>
                <Options name="Highest qualification" options={T.factors.qualification} value={input.qualification} onChange={(v) => set("qualification", v)} />
              </Factor>
              <Factor title="Australian study requirement" points={score("australianStudy")} help={AU_HELP.australianStudy}>
                <YesNo
                  label="Australian study requirement"
                  checked={input.australianStudy}
                  onChange={(v) => setInput((s) => ({ ...s, australianStudy: v, regionalStudy: v ? s.regionalStudy : false }))}
                />
              </Factor>
              <Factor title="Study in regional Australia" points={score("regionalStudy")} help={AU_HELP.regionalStudy}>
                <YesNo
                  label="Study in regional Australia"
                  checked={input.regionalStudy}
                  onChange={(v) => setInput((s) => ({ ...s, regionalStudy: v, australianStudy: v ? true : s.australianStudy }))}
                />
                {input.regionalStudy && <p className="mt-2 text-xs text-muted">Regional study needs the Australian study requirement, so it has been ticked too.</p>}
              </Factor>
              <Factor title="Specialist education (Masters by research or Doctorate, STEM / ICT, 2+ years)" points={score("specialistStudy")} help={AU_HELP.specialistStudy}>
                <YesNo label="Specialist education" checked={input.specialistStudy} onChange={(v) => set("specialistStudy", v)} />
                {specialistWarning && <Warning>Specialist education usually means a Masters by research or Doctorate — check the highest qualification above.</Warning>}
              </Factor>
              <Factor title="Credentialled community language (NAATI / CCL)" points={score("naati")} help={AU_HELP.naati}>
                <YesNo label="NAATI / CCL" checked={input.naati} onChange={(v) => set("naati", v)} />
              </Factor>
              <Factor title="Professional Year in Australia" points={score("professionalYear")} help={AU_HELP.professionalYear}>
                <YesNo label="Professional Year" checked={input.professionalYear} onChange={(v) => set("professionalYear", v)} />
              </Factor>
            </StepCard>

            {/* 4 · Partner */}
            <StepCard step={4} title="Partner" aside={<Pts value={score("partner")} />}>
              <Options name="Partner" options={T.factors.partner} value={input.partner} onChange={(v) => set("partner", v)} />
              <Help {...AU_HELP.partner} />
            </StepCard>
          </div>

          <AnimatePresence>
            {result.warnings.length > 0 && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {result.warnings.map((w) => (
                  <Warning key={w}>{w}</Warning>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <ResultCard
            input={input}
            result={result}
            date={stamp.date}
            onReset={() => {
              setInput(DEFAULT_AU_INPUT);
              setCost(DEFAULT_AU_COST_INPUT);
              setClientName("");
            }}
          />

          {/* Mobile: the sidebar drops below the result card */}
          <div className="space-y-6 lg:hidden">
            {costPanel}
            <ProgramStatus />
          </div>

          <Explainer />
        </div>

        <aside className="hidden space-y-6 lg:block">
          {costPanel}
          <ProgramStatus />
        </aside>
      </div>
      </div>

      {/* Print: points assessment, then the payment schedule on a new page */}
      <AustraliaPointsDocument input={input} result={result} clientName={clientName} reference={`${stamp.reference}-P`} date={stamp.date} />
      <div className="print:break-before-page">
        <QuoteDocument
          title="Payment Schedule — Australia General Skilled Migration"
          programLabel="General Skilled Migration — Subclass 189, 190 and 491"
          clientName={clientName}
          date={stamp.date}
          reference={stamp.reference}
          family={AU_MEMBERS.filter((m) => cost.family[m.key] > 0).map((m) => ({ label: m.label, count: cost.family[m.key] }))}
          quote={quote}
          notes={AU_COST_NOTES}
          info={govInfo}
          totalLabel="Total TEG professional fee"
        />
      </div>
    </>
  );
}
