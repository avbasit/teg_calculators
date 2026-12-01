import { crsBreakdown, CRS_DISCLAIMER, CRS_LINKS, EDUCATION_OPTIONS, HIGH_WAGE_LIST, MARITAL_OPTIONS, WAGE_LEVEL_LABEL, type CrsAnswers, type CrsEvaluation, type LangSummary } from "@/lib/calculators/canada-crs-form";
import { CRS_RULES_EFFECTIVE } from "@/lib/calculators/canada-crs";
import { ABILITIES, clbLabel, LANG_TESTS } from "@/lib/calculators/canada-crs-language";
import { DocumentFooter, DocumentHeader } from "./quote-document";

type Scored = Extract<CrsEvaluation, { status: "ok" }>;

const yesNo = (v: boolean) => (v ? "Yes" : "No");
const years = (n: number, max: number) => (n === 0 ? "None or less than a year" : `${n}${n === max ? " or more" : ""} year${n === 1 ? "" : "s"}`);
const label = <T extends string>(list: { id: T; label: string }[], id: T | "") => list.find((o) => o.id === id)?.label ?? "—";

function langLine(l: LangSummary | null, scores?: Record<string, string>) {
  if (!l) return "Not applicable";
  const t = LANG_TESTS[l.test];
  return `${t.label} · ${ABILITIES.map((a) => `${a.label[0]} ${scores?.[a.id] ?? ""} (${clbLabel(l.clb[a.id], l.test)})`).join(" · ")}`;
}

const PATH_LABEL = { experience: "Canadian work experience", jobOffer: "High-wage job offer", tie: "Equal — work experience and job offer", none: "Neither" } as const;

/** Client-facing CRS assessment. Hidden on screen; this is what prints / saves to PDF. */
export function CanadaCrsDocument({
  answers: a,
  evaluation: e,
  clientName,
  reference,
  date,
}: {
  answers: CrsAnswers;
  evaluation: Scored;
  clientName: string;
  reference: string;
  date: string;
}) {
  const r = e.result;
  const noc = e.jobOfferNoc;
  const profile: { label: string; value: string }[] = [
    { label: "Marital status", value: `${label(MARITAL_OPTIONS, a.marital)} · scored ${e.withSpouse ? "with spouse (partner accompanying)" : "as single"}` },
    { label: "Age", value: a.age },
    { label: "Level of education", value: label(EDUCATION_OPTIONS, a.education) },
    { label: "Canadian credential", value: a.canadianCredential ? `Yes · ${r.study} pts` : "No" },
    { label: "First official language", value: langLine(e.first, a.firstScores) },
    { label: "Second official language", value: langLine(e.second, e.second ? a.secondScores : undefined) },
    { label: "Skilled Canadian work (last 10 years)", value: years(a.canWorkYears, 5) },
    { label: "High-wage Canadian experience", value: WAGE_LEVEL_LABEL[e.highWageExp] },
    { label: "Foreign skilled work (last 10 years)", value: years(a.foreignWorkYears, 3) },
    { label: "Certificate of qualification", value: yesNo(a.certQual) },
    {
      label: "High-wage job offer",
      value: !a.jobOffer ? "No" : noc ? `NOC ${noc.code}${noc.entry ? ` ${noc.entry.title}` : ""} · ${WAGE_LEVEL_LABEL[e.jobOffer]}` : WAGE_LEVEL_LABEL[e.jobOffer],
    },
    { label: "Provincial nomination", value: yesNo(a.pnp) },
    { label: "Sibling in Canada", value: yesNo(a.sibling) },
    ...(e.withSpouse
      ? [
          { label: "Partner's education", value: label(EDUCATION_OPTIONS, a.spouseEducation) },
          { label: "Partner's Canadian work", value: years(a.spouseCanWorkYears, 5) },
          { label: "Partner's language test", value: langLine(e.spouseLang, e.spouseLang ? a.spouseScores : undefined) },
        ]
      : []),
  ];

  const notes = [
    `Labour market integration takes the higher of the work experience path (${r.workLen + r.hwExp}) and the job offer path (${r.jobOffer}); they are never added. Result: ${PATH_LABEL[e.path]}, ${r.lmi} points.`,
    `High-wage occupation levels from IRCC's list dated ${HIGH_WAGE_LIST.effective}. The level follows the NOC's national median wage, not the applicant's salary.`,
    "Language results must be less than 2 years old. Age points change on each birthday; points are counted on the date of invitation.",
    `Scores under rules before ${CRS_RULES_EFFECTIVE} are not comparable. Check current round cut-offs at ${CRS_LINKS.rounds.replace("https://", "")}.`,
    CRS_DISCLAIMER,
  ];

  return (
    <article className="hidden text-[11px] leading-snug text-body print:block">
      <DocumentHeader title="CRS Score Assessment — Canada Express Entry" reference={reference} date={date} />

      <section className="mt-5 grid grid-cols-2 gap-6">
        <div>
          <p className="font-bold uppercase tracking-wider text-muted">Prepared for</p>
          <p className="mt-1 text-sm font-bold text-ink">{clientName || "—"}</p>
          <p className="mt-3 font-bold uppercase tracking-wider text-muted">Programme</p>
          <p className="mt-1 text-sm font-bold text-ink">Express Entry — Comprehensive Ranking System</p>
          <p className="text-muted">Rules effective {CRS_RULES_EFFECTIVE}</p>
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-muted">CRS score</p>
          <p className="mt-1 text-3xl font-bold text-brand tabular">
            {r.total} <span className="text-sm text-muted">/ 1,270</span>
          </p>
          <p className="mt-1 text-muted">
            Labour market integration: <span className="font-semibold text-ink">{PATH_LABEL[e.path]}</span> ({r.lmi} pts)
          </p>
        </div>
      </section>

      <table className="mt-5 w-full border-collapse">
        {crsBreakdown(e).map((s) => (
          <tbody key={s.title} className="break-inside-avoid">
            <tr className="bg-brand text-left text-white">
              <th colSpan={2} className="px-2 py-1.5 font-bold uppercase">
                {s.title}
              </th>
            </tr>
            {s.rows.map((row) => (
              <tr key={row.label} className={row.total ? "bg-royal-soft font-bold" : "border-b border-line"}>
                <td className={`px-2 py-1 ${row.sub ? "pl-6 text-muted" : ""}`}>{row.label}</td>
                <td className={`px-2 py-1 text-right tabular ${row.sub ? "text-muted" : ""}`}>{row.points}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>

      <div className="mt-4 flex items-center justify-between rounded bg-brand-night px-3 py-2.5 text-sm font-bold text-white">
        <span className="uppercase">Comprehensive Ranking System grand total</span>
        <span className="tabular">{r.total}</span>
      </div>

      <section className="mt-6 break-inside-avoid">
        <p className="font-bold uppercase tracking-wider text-ink">Answers</p>
        <table className="mt-1.5 w-full border-collapse">
          <tbody>
            {profile.map((row) => (
              <tr key={row.label} className="border-b border-line">
                <td className="px-2 py-1 font-semibold">{row.label}</td>
                <td className="px-2 py-1 text-right text-muted">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mt-6 break-inside-avoid">
        <p className="font-bold uppercase tracking-wider text-ink">Notes</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-muted">
          {notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      </section>

      <DocumentFooter />
    </article>
  );
}
