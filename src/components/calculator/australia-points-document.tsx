import {
  AU_BADGE_LABEL,
  AU_DISCLAIMER,
  AU_LIST_BADGES,
  AU_LIST_NAME,
  AU_POINTS_TABLE,
  AU_STATES,
  AU_VISAS,
  findAuOccupation,
  type AuFactorKey,
  type AuInput,
  type AuOption,
  type AuResult,
} from "@/lib/calculators/australia-points";
import { num } from "@/lib/format";
import { DocumentFooter, DocumentHeader } from "./quote-document";

const T = AU_POINTS_TABLE;

const optionLabel = (list: readonly AuOption[], id: string) => list.find((o) => o.id === id)?.label ?? "—";
const yesNo = (v: boolean) => (v ? "Yes" : "No");

/** What the client chose for each factor, in the order of the result tiles. */
function selections(input: AuInput): Record<AuFactorKey, string> {
  const F = T.factors;
  return {
    age: optionLabel(F.age, input.age),
    english: optionLabel(F.english, input.english),
    overseasEmployment: optionLabel(F.overseasEmployment, input.overseasEmployment),
    australianEmployment: optionLabel(F.australianEmployment, input.australianEmployment),
    qualification: optionLabel(F.qualification, input.qualification),
    australianStudy: yesNo(input.australianStudy),
    specialistStudy: yesNo(input.specialistStudy),
    regionalStudy: yesNo(input.regionalStudy),
    naati: yesNo(input.naati),
    partner: optionLabel(F.partner, input.partner),
    professionalYear: yesNo(input.professionalYear),
  };
}

const FACTOR_TITLE: Record<AuFactorKey, string> = {
  age: "Age",
  english: "English",
  overseasEmployment: "Skilled work outside Australia (last 10 years)",
  australianEmployment: "Skilled work in Australia (last 10 years)",
  qualification: "Highest qualification",
  australianStudy: "Australian study requirement",
  specialistStudy: "Specialist education qualification",
  regionalStudy: "Study in regional Australia",
  naati: "Credentialled community language (NAATI / CCL)",
  partner: "Partner",
  professionalYear: "Professional Year in Australia",
};

/** Client-facing points assessment. Hidden on screen; this is what prints / saves to PDF. */
export function AustraliaPointsDocument({
  input,
  result,
  clientName,
  reference,
  date,
}: {
  input: AuInput;
  result: AuResult;
  clientName: string;
  reference: string;
  date: string;
}) {
  const sel = selections(input);
  const occupation = findAuOccupation(input.occupation);
  const badges = occupation ? AU_LIST_BADGES[occupation.list] : [];
  const onshore = input.location === "onshore";
  const state = AU_STATES.find((s) => s.id === input.state);

  const profile: { label: string; value: string }[] = [
    { label: "Location", value: input.location ? (onshore ? "Onshore (in Australia)" : "Offshore (outside Australia)") : "—" },
    ...(onshore
      ? [
          { label: "Residence state", value: state ? `${state.id} — ${state.name}` : "—" },
          { label: "Living in a Designated Regional Area", value: yesNo(input.livingInDra) },
          { label: "Current salary", value: input.salary >= 0 ? `At least AUD ${num(input.salary)}` : "—" },
        ]
      : []),
    { label: "At least 1 year of skilled work in the nominated or a closely related occupation", value: yesNo(input.hasOneYearExp) },
    { label: "Currently working in the nominated or a closely related occupation", value: yesNo(input.workingInNominated) },
    { label: "Currently working in a Skill Level 1, 2 or 3 occupation", value: yesNo(input.workingInSkilled) },
  ];

  const notes = [
    `The pass mark is ${T.passMark} points, including nomination points. Meeting ${T.passMark} allows an Expression of Interest (EOI) to be lodged; invitations for most occupations need more than ${T.passMark}.`,
    `Overseas and Australian skilled employment together count for at most ${T.employmentCap} points.`,
    "Points are counted on the day of invitation. Age bands and experience can change while the EOI waits.",
    "Visa options depend on the occupation list; each state also publishes its own 190 and 491 occupation lists.",
    `Based on the Home Affairs points table (${T.version}, in effect from ${T.effectiveFrom}). A new points test has been announced but is not yet legislated.`,
    AU_DISCLAIMER,
  ];

  return (
    <article className="hidden text-[11px] leading-snug text-body print:block">
      <DocumentHeader title="Skilled Points Assessment — Australia" reference={reference} date={date} />

      <section className="mt-5 grid grid-cols-2 gap-6">
        <div>
          <p className="font-bold uppercase tracking-wider text-muted">Prepared for</p>
          <p className="mt-1 text-sm font-bold text-ink">{clientName || "—"}</p>
          <p className="mt-3 font-bold uppercase tracking-wider text-muted">Programme</p>
          <p className="mt-1 text-sm font-bold text-ink">General Skilled Migration — Subclass 189, 190 and 491</p>
          <p className="mt-3 font-bold uppercase tracking-wider text-muted">Occupation</p>
          {occupation ? (
            <>
              <p className="mt-1 text-sm font-bold text-ink">
                {occupation.code} {occupation.title}
              </p>
              <p className="text-muted">
                {AU_LIST_NAME[occupation.list]}
                {occupation.authority && ` · assessed by ${occupation.authority}`}
              </p>
              <p className="text-muted">
                Visa options: {badges.length ? badges.map((b) => AU_BADGE_LABEL[b]).join(", ") : "none — not on a points-tested list"}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm font-bold text-ink">—</p>
          )}
        </div>
        <div>
          <p className="font-bold uppercase tracking-wider text-muted">Points by visa</p>
          {result.eligible ? (
            <table className="mt-1 w-full">
              <tbody>
                {AU_VISAS.map((v) => (
                  <tr key={v.id} className="border-b border-line">
                    <td className="py-1">
                      <span className="font-semibold">Subclass {v.id}</span> <span className="text-muted">· {v.nomination}</span>
                    </td>
                    <td className="py-1 text-right font-bold tabular">{result.totals[v.id]}</td>
                    <td className={`whitespace-nowrap py-1 pl-3 text-right font-semibold ${result.passes[v.id] ? "text-emerald-700" : "text-red-700"}`}>
                      {result.passes[v.id] ? "Can lodge an EOI" : `Below ${T.passMark}`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="mt-1 text-sm font-bold text-red-700">Not eligible for points-tested visas (aged 45 or over at invitation).</p>
          )}
        </div>
      </section>

      <table className="mt-5 w-full border-collapse break-inside-avoid">
        <thead>
          <tr className="bg-brand text-left text-white">
            <th className="px-2 py-1.5 font-bold uppercase">A. Points breakdown</th>
            <th className="px-2 py-1.5">Selection</th>
            <th className="px-2 py-1.5 text-right">Points</th>
          </tr>
        </thead>
        <tbody>
          {result.factors.map((f) => (
            <tr key={f.key} className="border-b border-line">
              <td className="px-2 py-1.5 font-semibold">{FACTOR_TITLE[f.key]}</td>
              <td className="px-2 py-1.5 text-muted">
                {sel[f.key]}
                {f.note && ` · ${f.raw} raw, ${f.note.toLowerCase()}`}
              </td>
              <td className="px-2 py-1.5 text-right tabular">{f.points}</td>
            </tr>
          ))}
          <tr className="bg-royal-soft font-bold">
            <td className="px-2 py-1.5 uppercase" colSpan={2}>
              Points without nomination (A)
            </td>
            <td className="px-2 py-1.5 text-right tabular">{result.eligible ? result.base : "—"}</td>
          </tr>
        </tbody>
      </table>

      <div className="mt-4 flex items-center justify-between rounded bg-brand-night px-3 py-2.5 text-sm font-bold text-white">
        <span className="uppercase">Total points · 189 / 190 / 491</span>
        <span className="tabular">{result.eligible ? `${result.totals["189"]} / ${result.totals["190"]} / ${result.totals["491"]}` : "Not eligible"}</span>
      </div>

      <section className="mt-6 break-inside-avoid">
        <p className="font-bold uppercase tracking-wider text-ink">Profile (does not change the points)</p>
        <table className="mt-1.5 w-full border-collapse">
          <tbody>
            {profile.map((r) => (
              <tr key={r.label} className="border-b border-line">
                <td className="px-2 py-1.5 font-semibold">{r.label}</td>
                <td className="px-2 py-1.5 text-right text-muted">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {result.warnings.length > 0 && (
        <section className="mt-6 break-inside-avoid">
          <p className="font-bold uppercase tracking-wider text-ink">Points to check</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-800">
            {result.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>
      )}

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
