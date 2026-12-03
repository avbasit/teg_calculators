"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Check, ChevronDown, ChevronRight, ExternalLink, Printer, RotateCcw, Search, X } from "lucide-react";
import { agePoints, CAN_WORK, CRS_MAX_TOTAL, CRS_RULES_EFFECTIVE, EDU, SPOUSE_CAN_WORK, type CrsResult, type LmiPath } from "@/lib/calculators/canada-crs";
import {
  ABILITIES,
  bandRanges,
  clbLabel,
  LANG_TESTS,
  levelName,
  parseScore,
  secondTestOptions,
  type LangTestId,
} from "@/lib/calculators/canada-crs-language";
import {
  CANADIAN_CREDENTIAL_OPTIONS,
  CANADIAN_WORK_OPTIONS,
  crsBreakdown,
  CRS_DISCLAIMER,
  CRS_FAQ,
  CRS_HELP,
  CRS_INELIGIBLE_MESSAGE,
  CRS_LINKS,
  DEFAULT_CRS_ANSWERS,
  EDUCATION_OPTIONS,
  EMPTY_SCORES,
  encodeCrsAnswers,
  evaluateCrs,
  findHighWageNoc,
  FOREIGN_WORK_OPTIONS,
  HIGH_WAGE_LIST,
  isNocCode,
  JOB_OFFER_LEVEL_OPTIONS,
  MARITAL_OPTIONS,
  normalizeAnswers,
  parseAge,
  searchHighWageNocs,
  visibility,
  WAGE_LEVEL_LABEL,
  type CrsAnswers,
  type CrsEvaluation,
  type CrsOption,
  type Scores,
  type YesNo,
} from "@/lib/calculators/canada-crs-form";
import { CanadaFlag } from "@/components/flags";
import { AnimatedNumber, Segmented, Switch } from "./controls";
import { StepCard, useQuoteStamp } from "./shell";
import { CanadaCrsDocument } from "./canada-crs-document";
import { CanadaCostPanel } from "./canada-cost-panel";
import { quoteFileName, usePrintFileName } from "./print-name";
import { QuoteDocument } from "./quote-document";
import {
  CA_COST_NOTES,
  CA_MEMBERS,
  caGovernmentInfo,
  caNominationInfo,
  caSettlementInfo,
  computeCaCostQuote,
  DEFAULT_CA_COST_INPUT,
  type CaCostInput,
} from "@/lib/calculators/canada-cost";

type Scored = Extract<CrsEvaluation, { status: "ok" }>;

/* ---------- Small pieces ---------- */

const inputCls =
  "h-11 w-full rounded-xl bg-white px-3.5 text-sm font-semibold text-ink ring-1 ring-line outline-none transition placeholder:font-normal placeholder:text-muted/60 focus:ring-2 focus:ring-royal/50";

function Pts({ value }: { value: number | null }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold tabular ${
        value !== null && value > 0 ? "bg-royal text-white" : "bg-canvas text-muted ring-1 ring-line"
      }`}
    >
      {value === null ? "—" : value} pts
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

/** One question. `points` is null while the profile can't be scored yet. */
function Question({
  title,
  points,
  children,
  help,
  note,
}: {
  title: string;
  points?: number | null;
  children: React.ReactNode;
  help?: { rules: readonly string[]; link: string };
  note?: React.ReactNode;
}) {
  return (
    <motion.div
      layout="position"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="border-b border-line/70 py-5 first:pt-0 last:border-0 last:pb-0"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-ink">{title}</h3>
        {points !== undefined && <Pts value={points} />}
      </div>
      {children}
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
      {help && <Help {...help} />}
    </motion.div>
  );
}

function Options<T extends string>({
  name,
  options,
  value,
  onChange,
  points,
  cols = 2,
}: {
  name: string;
  options: readonly CrsOption<T>[];
  value: T | "";
  onChange: (v: T) => void;
  /** Points shown on each option, when the option scores directly. */
  points?: (id: T) => number;
  cols?: 1 | 2 | 3;
}) {
  const grid = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-3" }[cols];
  return (
    <div role="radiogroup" aria-label={name} className={`grid gap-2 ${grid}`}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={`flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left ring-1 transition ${
              active ? "bg-royal-soft ring-2 ring-royal" : "bg-white ring-line hover:ring-royal/40"
            }`}
          >
            <span>
              <span className={`block text-sm font-semibold ${active ? "text-royal" : "text-ink"}`}>{o.label}</span>
              {o.sub && <span className="mt-0.5 block text-[11px] leading-snug text-muted">{o.sub}</span>}
            </span>
            {points && <span className={`shrink-0 text-xs font-bold tabular ${active ? "text-royal" : "text-muted"}`}>{points(o.id)}</span>}
          </button>
        );
      })}
    </div>
  );
}

const YES_NO: CrsOption<"yes" | "no">[] = [
  { id: "yes", label: "Yes" },
  { id: "no", label: "No" },
];

function YesNoChoice({ name, value, onChange }: { name: string; value: YesNo; onChange: (v: "yes" | "no") => void }) {
  return <Options name={name} options={YES_NO} value={value} onChange={onChange} />;
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl bg-canvas px-4 py-3">
      <span className="text-sm text-ink">{checked ? "Yes" : "No"}</span>
      <Switch checked={checked} onChange={onChange} label={label} />
    </div>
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

/* ---------- Language scores ---------- */

const testOption = (id: LangTestId): CrsOption<LangTestId> => ({ id, label: LANG_TESTS[id].label, sub: LANG_TESTS[id].lang === "en" ? "English" : "French" });
const NOT_APPLICABLE: CrsOption<"none"> = { id: "none", label: "Not applicable" };

function ScoreInputs({ test, scores, onChange, label }: { test: LangTestId; scores: Scores; onChange: (s: Scores) => void; label: string }) {
  const t = LANG_TESTS[test];
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ABILITIES.map((a) => {
          const raw = scores[a.id];
          const parsed = raw.trim() ? parseScore(test, a.id, raw) : null;
          const scale = t.abilities[a.id];
          return (
            <label key={a.id} className="block">
              <span className="text-xs font-semibold text-ink">{a.label}</span>
              <input
                value={raw}
                inputMode={t.step < 1 ? "decimal" : t.allowsM ? "text" : "numeric"}
                aria-label={`${label} ${a.label}`}
                aria-invalid={parsed?.ok === false}
                onChange={(e) => onChange({ ...scores, [a.id]: e.target.value })}
                placeholder={`${scale.min}–${scale.max}`}
                className={`mt-1.5 ${inputCls} ${parsed?.ok === false ? "ring-2 ring-red-400 focus:ring-red-400" : ""}`}
              />
              <span className={`mt-1 block min-h-4 text-[11px] font-semibold leading-tight ${parsed?.ok === false ? "text-red-600" : "text-royal"}`}>
                {parsed === null ? "" : parsed.ok ? clbLabel(parsed.clb, test) : parsed.error}
              </span>
            </label>
          );
        })}
      </div>
      <details className="group mt-1 text-xs text-muted">
        <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-royal">
          <ChevronDown className="size-3.5 transition group-open:rotate-180" /> {t.full} → {levelName(test)} table
        </summary>
        <div className="mt-2 overflow-x-auto rounded-xl ring-1 ring-line">
          <table className="w-full text-left text-xs">
            <thead className="bg-canvas text-[11px] uppercase tracking-wider text-muted">
              <tr>
                <th className="px-3 py-1.5 font-semibold">{levelName(test)}</th>
                {ABILITIES.map((a) => (
                  <th key={a.id} className="px-3 py-1.5 font-semibold">
                    {a.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 tabular">
              {bandRanges(test, "s").map((row, i) => (
                <tr key={row.clb}>
                  <td className="px-3 py-1.5 font-semibold text-ink">{clbLabel(row.clb, test).replace(/^\S+ /, "")}</td>
                  {ABILITIES.map((a) => (
                    <td key={a.id} className="px-3 py-1.5">
                      {bandRanges(test, a.id)[i].range}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

/* ---------- NOC lookup ---------- */

function NocPicker({ value, onChange, placeholder }: { value: string; onChange: (code: string) => void; placeholder: string }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const matches = useMemo(() => searchHighWageNocs(query), [query]);
  const typedCode = query.trim();

  if (isNocCode(value)) {
    const entry = findHighWageNoc(value);
    return (
      <div className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 ring-1 ${entry ? "bg-royal-soft ring-royal/25" : "bg-amber-50 ring-amber-200"}`}>
        <span className="text-sm">
          <span className="font-mono text-xs font-semibold text-royal">NOC {value}</span>{" "}
          <span className="font-semibold text-ink">{entry?.title ?? "Not on the high-wage list"}</span>
          <span className={`block text-xs ${entry ? "text-muted" : "text-amber-800"}`}>
            {entry ? `High-wage level: ${WAGE_LEVEL_LABEL[entry.level]}` : "Occupations not on the list score 0 for a job offer."}
          </span>
        </span>
        <button type="button" onClick={() => onChange("")} aria-label="Change NOC" className="rounded-full p-1.5 text-muted hover:bg-white hover:text-ink">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative">
      <span className="flex h-11 items-center rounded-xl bg-white ring-1 ring-line transition focus-within:ring-2 focus-within:ring-royal/50">
        <Search className="ml-3.5 size-4 shrink-0 text-muted" />
        <input
          role="combobox"
          aria-expanded={open}
          aria-controls="ca-nocs"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && isNocCode(typedCode)) {
              onChange(typedCode);
              setQuery("");
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="h-full w-full bg-transparent px-3 text-sm font-semibold text-ink outline-none placeholder:font-normal placeholder:text-muted/60"
        />
      </span>
      {open && (
        <ul id="ca-nocs" role="listbox" className="absolute inset-x-0 top-12 z-20 max-h-72 overflow-auto rounded-xl bg-white py-1 shadow-lift ring-1 ring-line">
          {isNocCode(typedCode) && !findHighWageNoc(typedCode) && (
            <li>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(typedCode);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm hover:bg-royal-soft"
              >
                <span>
                  <span className="font-mono text-xs text-muted">{typedCode}</span> <span className="font-semibold text-ink">Use this NOC</span>
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-muted">Not on the list</span>
              </button>
            </li>
          )}
          {matches.map((o) => (
            <li key={o.noc}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChange(o.noc);
                  setQuery("");
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-sm hover:bg-royal-soft"
              >
                <span>
                  <span className="font-mono text-xs text-muted">{o.noc}</span> <span className="font-semibold text-ink">{o.title}</span>
                </span>
                <span className="shrink-0 text-[11px] font-semibold text-royal">{o.level}</span>
              </button>
            </li>
          ))}
          {matches.length === 0 && !isNocCode(typedCode) && (
            <li className="px-3.5 py-2 text-sm text-muted">No high-wage occupation matches. Type the full 5-digit NOC to use it anyway.</li>
          )}
        </ul>
      )}
    </div>
  );
}

/** Looks up a NOC's wage level to help answer the official yes/no questions. Does not change the score. */
function NocLevelLookup() {
  const [code, setCode] = useState("");
  return (
    <details className="group mt-3 text-xs text-muted">
      <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-royal">
        <ChevronDown className="size-3.5 transition group-open:rotate-180" /> Check a NOC&apos;s wage level
      </summary>
      <div className="mt-2 space-y-2 rounded-xl bg-canvas px-4 py-3">
        <NocPicker value={code} onChange={setCode} placeholder="Search by NOC code or job title, e.g. 21231" />
        <p className="leading-relaxed">
          For reference only — your answers above set the points. If the year combines jobs at different levels, answer using the rules: 2x needs 12 months in 2x
          occupations; 1.5x and 1.3x allow a combination.
        </p>
      </div>
    </details>
  );
}

/* ---------- Result ---------- */

const PATH_TEXT: Record<LmiPath, string> = {
  experience: "Canadian work experience",
  jobOffer: "High-wage job offer",
  tie: "Work experience and job offer score the same",
  none: "No Canadian work or high-wage job offer",
};

function lmiSentence(r: CrsResult, path: LmiPath) {
  const exp = r.workLen + r.hwExp;
  if (path === "none") return "Neither path scores yet: no skilled Canadian work and no high-wage job offer.";
  return `Work experience path ${exp} (${r.workLen} work + ${r.hwExp} high-wage) vs job offer path ${r.jobOffer}. ${
    path === "tie" ? "Both give" : `${PATH_TEXT[path]} wins with`
  } ${r.lmi} — the two are never added together.`;
}

const SECTIONS = (r: CrsResult, withSpouse: boolean) => [
  { label: "Core", points: r.core, max: withSpouse ? 530 : 570 },
  { label: "Spouse", points: r.spouse, max: withSpouse ? 40 : 0 },
  { label: "Skill transferability", points: r.skill, max: 100 },
  { label: "Additional", points: r.additional, max: 600 },
];

function ResultCard({ evaluation, date, onReset }: { evaluation: CrsEvaluation; date: string; onReset: () => void }) {
  const e = evaluation;
  return (
    <section id="result" className="scroll-mt-36">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-night via-brand-deep to-royal p-6 text-white shadow-lift sm:p-8">
        <div className="absolute -right-16 -top-16 size-56 rounded-full bg-royal/50 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs font-medium uppercase tracking-[0.2em] text-white/60">Canada · Express Entry CRS</p>
              {e.status === "ok" ? (
                <p className="mt-2 text-5xl font-bold tracking-tight">
                  <AnimatedNumber value={e.result.total} currency={null} /> <span className="text-2xl text-white/70">/ 1,270</span>
                </p>
              ) : e.status === "ineligible" ? (
                <p className="mt-3 text-2xl font-bold">Not eligible for Express Entry</p>
              ) : (
                <p className="mt-3 text-2xl font-bold">Complete the required answers</p>
              )}
              <p className="mt-1 text-sm text-white/70">Rules effective {CRS_RULES_EFFECTIVE}</p>
            </div>
            <Image src="/brand/teg-logo-white.webp" alt="TEG" width={90} height={60} className="h-12 w-auto opacity-90" />
          </div>

          {e.status === "ok" && (
            <>
              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {SECTIONS(e.result, e.withSpouse).map((s) => (
                  <div key={s.label} className={`rounded-2xl p-3 ring-1 ${s.points > 0 ? "bg-white/12 ring-white/15" : "bg-white/5 ring-white/10 opacity-60"}`}>
                    <p className="text-xs font-semibold text-white/70">{s.label}</p>
                    <p className="mt-1 text-2xl font-bold tabular">{s.points}</p>
                    <p className="text-[11px] text-white/55">{s.max ? `of ${s.max}` : "Not with spouse"}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
                <p className="flex items-center gap-2 text-sm font-bold">
                  {e.path !== "none" && <Check className="size-4 shrink-0 text-emerald-300" />}
                  Labour market integration: {PATH_TEXT[e.path]}
                  <span className="ml-auto shrink-0 tabular">{e.result.lmi} pts</span>
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/65">{lmiSentence(e.result, e.path)}</p>
              </div>
            </>
          )}
          {e.status === "ineligible" && (
            <p className="mt-4 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85">
              {CRS_INELIGIBLE_MESSAGE}{" "}
              <a href={CRS_LINKS.language} target="_blank" rel="noreferrer" className="font-semibold underline">
                Language testing
              </a>
            </p>
          )}
          {e.status === "incomplete" && (
            <ul className="mt-4 grid gap-1.5 rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/80 sm:grid-cols-2">
              {e.missing.map((m) => (
                <li key={m} className="flex items-center gap-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-white/50" /> {m}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-[11px] text-white/60">
            <span>{date && `Created on ${date}`}</span>
            <span className="font-semibold tracking-wide">tegconsultancy.com</span>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-white/50">{CRS_DISCLAIMER}</p>
        </div>
      </div>

      {e.status === "ok" && <BreakdownTable evaluation={e} />}

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => window.print()}
          className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-night text-sm font-bold text-white transition hover:bg-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Printer className="size-4" /> Print / Save as PDF
        </button>
        <button type="button" onClick={onReset} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-white text-sm font-bold text-ink ring-1 ring-line transition hover:ring-royal/40">
          <RotateCcw className="size-4" /> Reset
        </button>
      </div>
    </section>
  );
}

function BreakdownTable({ evaluation }: { evaluation: Scored }) {
  return (
    <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-line">
      <h2 className="px-5 pt-5 text-base font-bold text-ink">Score breakdown</h2>
      <table className="mt-3 w-full text-sm">
        {crsBreakdown(evaluation).map((s) => (
          <tbody key={s.title} className="border-t border-line">
            <tr>
              <th colSpan={2} className="bg-canvas px-5 py-2 text-left font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                {s.title}
              </th>
            </tr>
            {s.rows.map((r) => (
              <tr key={r.label} className={r.total ? "bg-royal-soft/60 font-bold text-ink" : "border-t border-line/60"}>
                <td className={`px-5 py-2 ${r.sub ? "pl-9 text-xs text-muted" : r.total ? "" : "text-ink"}`}>{r.label}</td>
                <td className={`px-5 py-2 text-right tabular ${r.sub ? "text-xs text-muted" : ""}`}>{r.points}</td>
              </tr>
            ))}
          </tbody>
        ))}
        <tbody>
          <tr className="bg-brand-night text-white">
            <td className="px-5 py-3 font-bold uppercase tracking-wide">Comprehensive Ranking System formula grand total</td>
            <td className="px-5 py-3 text-right text-lg font-bold tabular">{evaluation.result.total}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Sidebar ---------- */

function SectionSummary({ evaluation }: { evaluation: CrsEvaluation }) {
  const ok = evaluation.status === "ok" ? evaluation : null;
  const rows = ok ? SECTIONS(ok.result, ok.withSpouse) : SECTIONS({ core: 0, spouse: 0, skill: 0, additional: 0 } as CrsResult, false);
  return (
    <section className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-ink">Score by section</h2>
        <span className="rounded-full bg-royal-soft px-2.5 py-1 text-[11px] font-bold text-royal">Rules effective {CRS_RULES_EFFECTIVE}</span>
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((s) => (
          <li key={s.label}>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-semibold text-ink">{s.label}</span>
              <span className="tabular text-muted">
                <strong className="text-ink">{ok ? s.points : "—"}</strong> / {s.max}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-canvas ring-1 ring-line">
              <motion.div className="h-full rounded-full bg-royal" animate={{ width: ok && s.max ? `${(s.points / s.max) * 100}%` : "0%" }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-baseline justify-between border-t border-line pt-3">
        <span className="text-sm font-bold text-ink">Total</span>
        <span className="text-lg font-bold tabular text-ink">
          {ok ? ok.result.total : "—"} <span className="text-sm font-semibold text-muted">/ {CRS_MAX_TOTAL.toLocaleString("en")}</span>
        </span>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        High-wage occupation list dated {HIGH_WAGE_LIST.effective} ({HIGH_WAGE_LIST.occupations.length} NOCs, wage data {HIGH_WAGE_LIST.dataYears}).
      </p>
    </section>
  );
}

/* ---------- Explainer ---------- */

const MAX_ROWS: [string, string, string][] = [
  ["Core — age, education, languages, labour market integration", "530", "570"],
  ["Spouse — education, language, Canadian work", "40", "0"],
  ["Skill transferability", "100", "100"],
  ["Additional — PNP 600, French 50, study 30, sibling 15", "600", "600"],
  ["Maximum total", "1,270", "1,270"],
];

function Explainer() {
  return (
    <section className="space-y-6">
      <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-lg font-bold text-ink">How the CRS works</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Express Entry candidates are ranked by the Comprehensive Ranking System. Points come from four sections: core human capital factors, your partner&apos;s
          factors, skill transferability, and additional points. Every table has two columns — “with spouse” applies only when your partner is coming with you
          and is not a Canadian citizen or permanent resident. IRCC invites the highest-ranked candidates in each round.
        </p>
        <div className="mt-5 overflow-hidden rounded-xl ring-1 ring-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-canvas text-left font-display text-[11px] uppercase tracking-[0.14em] text-muted">
                <th className="px-3 py-2 font-medium">Section</th>
                <th className="px-3 py-2 text-right font-medium">With spouse</th>
                <th className="px-3 py-2 text-right font-medium">Without</th>
              </tr>
            </thead>
            <tbody>
              {MAX_ROWS.map(([label, ws, single], i) => (
                <tr key={label} className={`border-t border-line/70 ${i === MAX_ROWS.length - 1 ? "font-bold text-ink" : ""}`}>
                  <td className="px-3 py-2 text-muted">{label}</td>
                  <td className="px-3 py-2 text-right font-semibold text-ink tabular">{ws}</td>
                  <td className="px-3 py-2 text-right font-semibold text-ink tabular">{single}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">Rules effective {CRS_RULES_EFFECTIVE}. Scores under earlier rules are not comparable.</p>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-card ring-1 ring-line sm:p-6">
        <h2 className="text-lg font-bold text-ink">Frequently asked questions</h2>
        <div className="mt-3 divide-y divide-line/70">
          {CRS_FAQ.map((f) => (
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
            ["Official CRS tool", CRS_LINKS.calculator],
            ["CRS criteria", CRS_LINKS.criteria],
            ["High-wage occupation list", CRS_LINKS.highWage],
            ["Express Entry rounds of invitations", CRS_LINKS.rounds],
          ].map(([label, href]) => (
            <li key={href}>
              <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-royal hover:underline">
                {label} <ExternalLink className="size-3.5" />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-muted">{CRS_DISCLAIMER}</p>
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

const reveal = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -8 } };

/** Canada Express Entry: CRS score in the main column, section summary (and later costing) on the right. */
export function CanadaCrsCalculator({ initial = DEFAULT_CRS_ANSWERS }: { initial?: CrsAnswers }) {
  const [answers, setAnswers] = useState<CrsAnswers>(initial);
  const [clientName, setClientName] = useState("");
  const [cost, setCost] = useState<CaCostInput>(DEFAULT_CA_COST_INPUT);
  const quote = useMemo(() => computeCaCostQuote(cost), [cost]);
  const govInfo = useMemo(() => caGovernmentInfo(cost), [cost]);
  const fundsInfo = useMemo(() => caSettlementInfo(cost), [cost]);
  const nominationInfo = useMemo(() => caNominationInfo(cost), [cost]);
  const stamp = useQuoteStamp("CA");
  usePrintFileName(quoteFileName("CA", "EE", clientName, stamp.reference));
  const evaluation = useMemo(() => evaluateCrs(answers), [answers]);
  const v = visibility(answers);
  const a = answers;
  const ok = evaluation.status === "ok" ? evaluation : null;
  const r = ok?.result;
  const ws = v.withSpouse;
  const pts = (n: number | undefined) => (r ? (n ?? 0) : null);

  /** Every change re-applies the show/hide rules, so hidden answers are cleared straight away. */
  const update = (patch: Partial<CrsAnswers>) => setAnswers((s) => normalizeAnswers({ ...s, ...patch }));

  // Keep the answers in the address bar so a copied link reopens the same profile.
  useEffect(() => {
    const qs = encodeCrsAnswers(answers);
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [answers]);

  const age = parseAge(a.age);
  const costPanel = <CanadaCostPanel input={cost} onChange={setCost} quote={quote} info={govInfo} funds={fundsInfo} />;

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
              <span className="text-ink">Canada</span>
            </nav>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <motion.div initial={{ opacity: 0, rotate: -8, scale: 0.8 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} className="overflow-hidden rounded-xl shadow-card ring-1 ring-black/5">
                <CanadaFlag className="h-14 w-[112px]" />
              </motion.div>
              <div className="flex-1">
                <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Canada</h1>
                <p className="text-sm text-muted">Express Entry · CRS & cost calculator · Rules effective {CRS_RULES_EFFECTIVE}</p>
              </div>
              <a
                href={CRS_LINKS.calculator}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-royal shadow-card ring-1 ring-line hover:ring-royal/40"
              >
                Official CRS tool <ExternalLink className="size-3.5" />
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
                    CRS score:{" "}
                    {evaluation.status === "ok" ? (
                      <strong className="text-lg">
                        <AnimatedNumber value={evaluation.result.total} currency={null} /> <span className="text-sm font-semibold text-white/60">/ 1,270</span>
                      </strong>
                    ) : evaluation.status === "ineligible" ? (
                      <strong className="text-red-300">Not eligible</strong>
                    ) : (
                      <strong className="text-white/80">
                        {evaluation.missing.length} required answer{evaluation.missing.length === 1 ? "" : "s"} left
                      </strong>
                    )}
                  </p>
                  <p className="truncate text-xs text-white/60">
                    {ok ? `Labour market integration: ${PATH_TEXT[ok.path]} (${ok.result.lmi} pts)` : `Rules effective ${CRS_RULES_EFFECTIVE} · estimate only`}
                  </p>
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
                    <input value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. Mr. Ahmed Khan" className={`mt-2 ${inputCls}`} />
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

              {/* 2 · Marital status (q1–q2ii) */}
              <StepCard step={2} title="Marital status" aside={<span className="text-xs font-semibold text-muted">{a.marital ? (ws ? "Scored with spouse" : "Scored as single") : ""}</span>}>
                <Question title="1) What is your marital status?" help={CRS_HELP.marital}>
                  <Options name="Marital status" options={MARITAL_OPTIONS} value={a.marital} onChange={(m) => update({ marital: m })} />
                </Question>
                {v.spouseCitizen && (
                  <Question title="2i) Is your spouse or common-law partner a citizen or permanent resident of Canada?">
                    <YesNoChoice name="Partner is a Canadian citizen or PR" value={a.spouseCitizenPR} onChange={(x) => update({ spouseCitizenPR: x })} />
                  </Question>
                )}
                {v.spouseComing && (
                  <Question title="2ii) Will your spouse or common-law partner come with you to Canada?">
                    <YesNoChoice name="Partner coming to Canada" value={a.spouseComing} onChange={(x) => update({ spouseComing: x })} />
                  </Question>
                )}
              </StepCard>

              <AnimatePresence initial={false}>
                {v.ageEducation && (
                  <motion.div key="age-edu" {...reveal}>
                    <StepCard step={3} title="Age and education" aside={<Pts value={r ? r.age + r.edu : null} />}>
                      <Question title="3) How old are you?" points={pts(r?.age)} help={CRS_HELP.age}>
                        <div className="flex items-center gap-3">
                          <input
                            value={a.age}
                            onChange={(e) => update({ age: e.target.value.replace(/\D/g, "").slice(0, 3) })}
                            inputMode="numeric"
                            aria-label="Age"
                            placeholder="Age in years"
                            className={`${inputCls} max-w-40`}
                          />
                          {age !== null && (
                            <span className="text-xs text-muted">
                              {age <= 17 ? "17 or under" : age >= 45 ? "45 or over" : `${age} years`} · {agePoints(age, ws)} pts {ws ? "with spouse" : "single"}
                            </span>
                          )}
                        </div>
                        {age !== null && age >= 45 && <Warning>Age scores 0 from 45, but you can still enter the pool and score on other factors.</Warning>}
                      </Question>
                      <Question title="4) Level of education" points={pts(r?.edu)} help={CRS_HELP.education}>
                        <Options name="Level of education" options={EDUCATION_OPTIONS} value={a.education} onChange={(x) => update({ education: x })} points={(id) => EDU[id][ws ? 0 : 1]} />
                      </Question>
                      <Question title="4b) Have you earned a Canadian degree, diploma or certificate?" points={pts(r?.study)} help={CRS_HELP.canadianStudy}>
                        <Toggle label="Canadian degree, diploma or certificate" checked={a.canadianCredential} onChange={(x) => update({ canadianCredential: x })} />
                        {v.canadianCredentialLevel && (
                          <div className="mt-3">
                            <p className="mb-2 text-xs font-semibold text-ink">4c) Level of that Canadian credential</p>
                            <Options
                              name="Canadian credential level"
                              options={CANADIAN_CREDENTIAL_OPTIONS}
                              value={a.canadianCredentialLevel}
                              onChange={(x) => update({ canadianCredentialLevel: x })}
                              points={(id) => ({ A: 0, B: 15, C: 30 })[id]}
                              cols={1}
                            />
                          </div>
                        )}
                      </Question>
                    </StepCard>
                  </motion.div>
                )}

                {v.language && (
                  <motion.div key="language" {...reveal}>
                    <StepCard step={4} title="Official languages" aside={<Pts value={r ? r.lang1 + r.lang2 : null} />}>
                      <Question title="5i) Are your language test results less than 2 years old?" help={CRS_HELP.language}>
                        <YesNoChoice name="Language results under 2 years old" value={a.langRecent} onChange={(x) => update({ langRecent: x })} />
                        {v.ineligible && (
                          <Warning>
                            {CRS_INELIGIBLE_MESSAGE}{" "}
                            <a href={CRS_LINKS.language} target="_blank" rel="noreferrer" className="font-semibold underline">
                              Language testing
                            </a>
                          </Warning>
                        )}
                      </Question>
                      {v.firstTest && (
                        <Question title="5ii) First official language test" points={pts(r?.lang1)}>
                          <Options
                            name="First official language test"
                            options={(Object.keys(LANG_TESTS) as LangTestId[]).map(testOption)}
                            value={a.firstTest}
                            onChange={(t) => t !== a.firstTest && update({ firstTest: t, firstScores: EMPTY_SCORES })}
                            cols={3}
                          />
                          {a.firstTest && <ScoreInputs test={a.firstTest} scores={a.firstScores} onChange={(s) => update({ firstScores: s })} label="First language" />}
                        </Question>
                      )}
                      {v.rest && a.firstTest && (
                        <Question
                          title={`5iii) Do you have results in ${LANG_TESTS[a.firstTest].lang === "en" ? "French" : "English"} (your second official language)?`}
                          points={pts(r?.lang2)}
                          note={ws ? "Second-language points are capped at 22 with a spouse." : undefined}
                        >
                          <Options
                            name="Second official language test"
                            options={[NOT_APPLICABLE, ...secondTestOptions(a.firstTest).map(testOption)]}
                            value={a.secondTest}
                            onChange={(t) => t !== a.secondTest && update({ secondTest: t, secondScores: EMPTY_SCORES })}
                            cols={3}
                          />
                          {a.secondTest !== "none" && <ScoreInputs test={a.secondTest} scores={a.secondScores} onChange={(s) => update({ secondScores: s })} label="Second language" />}
                        </Question>
                      )}
                    </StepCard>
                  </motion.div>
                )}

                {v.rest && (
                  <motion.div key="work" {...reveal}>
                    <StepCard step={5} title="Work experience" aside={<Pts value={r ? r.workLen + r.hwExp : null} />}>
                      <Question
                        title="6i) Skilled Canadian work experience in the last 10 years"
                        points={pts(r?.workLen)}
                        note="Paid, full-time (or equal part-time), TEER 0, 1, 2 or 3, physically in Canada, for a Canadian employer."
                      >
                        <Options
                          name="Canadian work experience"
                          options={CANADIAN_WORK_OPTIONS}
                          value={String(a.canWorkYears)}
                          onChange={(x) => update({ canWorkYears: Number(x) })}
                          points={(id) => CAN_WORK[ws ? "withSpouse" : "single"][Number(id)]}
                          cols={3}
                        />
                      </Question>
                      {v.highWage && (
                        <Question title="6ii) Do you have at least 1 year (1,560 hours) of Canadian work in an occupation on the high-wage list?" points={pts(r?.hwExp)} help={CRS_HELP.highWage}>
                          <Toggle label="High-wage Canadian work experience" checked={a.highWage} onChange={(x) => update({ highWage: x })} />
                          {v.highWage2x && (
                            <div className="mt-3">
                              <p className="mb-2 text-xs font-semibold text-ink">6iii) Was it at least 1 year in occupations at 2 times the median wage? (70 pts)</p>
                              <YesNoChoice name="High-wage experience at 2x" value={a.highWage2x} onChange={(x) => update({ highWage2x: x })} />
                            </div>
                          )}
                          {v.highWage15x && (
                            <div className="mt-3">
                              <p className="mb-2 text-xs font-semibold text-ink">
                                6iv) Was it at least 1 year combined in occupations at 1.5 times the median wage or more? (Yes 40 pts · No 20 pts at 1.3x)
                              </p>
                              <YesNoChoice name="High-wage experience at 1.5x" value={a.highWage15x} onChange={(x) => update({ highWage15x: x })} />
                            </div>
                          )}
                          <NocLevelLookup />
                        </Question>
                      )}
                      <Question title="6v) Foreign skilled work experience in the last 10 years" help={CRS_HELP.foreignWork} note="Scores through skill transferability only.">
                        <Options name="Foreign work experience" options={FOREIGN_WORK_OPTIONS} value={String(a.foreignWorkYears)} onChange={(x) => update({ foreignWorkYears: Number(x) })} />
                        {r && <p className="mt-2 text-xs font-semibold text-royal">Foreign work transferability: {r.fwT} pts</p>}
                      </Question>
                      <Question title="7) Do you have a certificate of qualification from a province, territory or federal body?" points={pts(r?.cert)} help={CRS_HELP.certificate}>
                        <Toggle label="Certificate of qualification" checked={a.certQual} onChange={(x) => update({ certQual: x })} />
                        {a.certQual && r && r.cert === 0 && <Warning>A certificate needs CLB 5 or higher in every first-language ability to score.</Warning>}
                      </Question>
                    </StepCard>
                  </motion.div>
                )}

                {v.rest && (
                  <motion.div key="additional" {...reveal}>
                    <StepCard step={6} title="Job offer and additional points" aside={<Pts value={r ? r.jobOffer + r.pnp + r.sib : null} />}>
                      <Question
                        title="8) Do you have a valid job offer in an occupation on the high-wage list?"
                        points={pts(r?.jobOffer)}
                        help={CRS_HELP.jobOffer}
                        note={r && r.jobOffer > 0 && ok?.path !== "jobOffer" ? `Your work experience path (${r.workLen + r.hwExp}) is higher, so the offer doesn't change your score.` : undefined}
                      >
                        <Toggle label="High-wage job offer" checked={a.jobOffer} onChange={(x) => update({ jobOffer: x })} />
                        {v.jobOfferDetail && (
                          <div className="mt-3 space-y-3">
                            <Segmented
                              id="ca-job-offer-mode"
                              value={a.jobOfferMode}
                              onChange={(m) => update({ jobOfferMode: m })}
                              options={[
                                { value: "noc", label: "Look up by NOC", sub: "Level from the high-wage list" },
                                { value: "yesno", label: "Answer the wage level", sub: "Official question 8a" },
                              ]}
                            />
                            {a.jobOfferMode === "noc" ? (
                              <NocPicker value={a.jobOfferNoc} onChange={(code) => update({ jobOfferNoc: code })} placeholder="Job offer NOC — search by code or title, e.g. 21231" />
                            ) : (
                              <div>
                                <p className="mb-2 text-xs font-semibold text-ink">8a) High-wage level of the offer</p>
                                <Options
                                  name="Job offer wage level"
                                  options={JOB_OFFER_LEVEL_OPTIONS}
                                  value={a.jobOfferLevel}
                                  onChange={(x) => update({ jobOfferLevel: x })}
                                  points={(id) => ({ "2x": 100, "1.5x": 70, "1.3x": 50 })[id]}
                                  cols={1}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </Question>
                      <Question title="9) Do you have a nomination certificate from a province or territory?" points={pts(r?.pnp)} help={CRS_HELP.pnp}>
                        <Toggle label="Provincial nomination" checked={a.pnp} onChange={(x) => update({ pnp: x })} />
                      </Question>
                      <Question title="10) Do you or your accompanying partner have a brother or sister in Canada who is a citizen or permanent resident?" points={pts(r?.sib)} help={CRS_HELP.sibling}>
                        <Toggle label="Sibling in Canada" checked={a.sibling} onChange={(x) => update({ sibling: x })} />
                      </Question>
                      {r && r.french > 0 && (
                        <p className="mt-4 rounded-xl bg-royal-soft px-3.5 py-2.5 text-xs font-semibold text-royal">
                          French-language skills: +{r.french} pts (from your language results)
                        </p>
                      )}
                    </StepCard>
                  </motion.div>
                )}

                {v.spouse && (
                  <motion.div key="spouse" {...reveal}>
                    <StepCard step={7} title="Spouse or common-law partner" aside={<Pts value={r ? r.spouse : null} />}>
                      <Question title="11) Your partner's level of education" points={pts(r?.sp.edu)} help={CRS_HELP.spouse}>
                        <Options name="Partner's education" options={EDUCATION_OPTIONS} value={a.spouseEducation} onChange={(x) => update({ spouseEducation: x })} points={(id) => EDU[id][2]} />
                      </Question>
                      <Question title="12) Your partner's skilled Canadian work experience in the last 10 years" points={pts(r?.sp.work)}>
                        <Options
                          name="Partner's Canadian work"
                          options={CANADIAN_WORK_OPTIONS}
                          value={String(a.spouseCanWorkYears)}
                          onChange={(x) => update({ spouseCanWorkYears: Number(x) })}
                          points={(id) => SPOUSE_CAN_WORK[Number(id)]}
                          cols={3}
                        />
                      </Question>
                      <Question title="13) Your partner's language test (English or French)" points={pts(r?.sp.lang)}>
                        <Options
                          name="Partner's language test"
                          options={[NOT_APPLICABLE, ...(Object.keys(LANG_TESTS) as LangTestId[]).map(testOption)]}
                          value={a.spouseTest}
                          onChange={(t) => t !== a.spouseTest && update({ spouseTest: t, spouseScores: EMPTY_SCORES })}
                          cols={3}
                        />
                        {a.spouseTest !== "none" && <ScoreInputs test={a.spouseTest} scores={a.spouseScores} onChange={(s) => update({ spouseScores: s })} label="Partner's" />}
                      </Question>
                    </StepCard>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <ResultCard evaluation={evaluation} date={stamp.date} onReset={() => {
              setAnswers(DEFAULT_CRS_ANSWERS);
              setCost(DEFAULT_CA_COST_INPUT);
              setClientName("");
            }} />

            {/* Mobile: the sidebar drops below the result card */}
            <div className="space-y-6 lg:hidden">
              {costPanel}
              <SectionSummary evaluation={evaluation} />
            </div>

            <Explainer />
          </div>

          <aside className="hidden space-y-6 lg:block">
            {costPanel}
            <SectionSummary evaluation={evaluation} />
          </aside>
        </div>
      </div>

      {/* Print: CRS assessment (once the profile is scored), then the payment schedule on a new page */}
      {ok && <CanadaCrsDocument answers={answers} evaluation={ok} clientName={clientName} reference={`${stamp.reference}-P`} date={stamp.date} />}
      <div className={ok ? "print:break-before-page" : undefined}>
        <QuoteDocument
          title="Payment Schedule — Canada Express Entry"
          programLabel="Express Entry — Permanent Residence"
          clientName={clientName}
          date={stamp.date}
          reference={stamp.reference}
          family={CA_MEMBERS.filter((m) => cost.family[m.key] > 0).map((m) => ({ label: m.label, count: cost.family[m.key] }))}
          quote={quote}
          notes={CA_COST_NOTES}
          info={[nominationInfo, govInfo, fundsInfo]}
          totalLabel="Total TEG professional fee"
        />
      </div>
    </>
  );
}
