/**
 * Canada Express Entry CRS — the form: questions, options, show/hide rules, help text, NOC lookup
 * and the bridge from typed answers to the scoring profile in canada-crs.ts.
 *
 * Built from "CRS Calculator – Build Specification (Express Entry, Nov 2026 rules).docx" (1 Dec 2026).
 * Option codes (A, B, C…) match the official calculator so profiles can be checked against it.
 */
import nocData from "./data/high_wage_nocs_2026-11-03.json";
import { crs, lmiPath, type CanadianEdu, type CrsProfile, type CrsResult, type EduCode, type HighWageLevel, type LmiPath } from "./canada-crs";
import { ABILITIES, LANG_TESTS, parseScore, secondTestOptions, type Ability, type LangTestId } from "./canada-crs-language";

/* ---------------- Options ---------------- */

export interface CrsOption<T extends string = string> {
  id: T;
  label: string;
  sub?: string;
}

export type MaritalCode = "A" | "B" | "C" | "D" | "E" | "F" | "G";
export const MARITAL_OPTIONS: CrsOption<MaritalCode>[] = [
  { id: "A", label: "Annulled marriage" },
  { id: "B", label: "Common-law" },
  { id: "C", label: "Divorced / separated" },
  { id: "D", label: "Legally separated" },
  { id: "E", label: "Married" },
  { id: "F", label: "Never married / single" },
  { id: "G", label: "Widowed" },
];
/** Married or common-law: the two statuses that ask about the partner. */
const PARTNERED: MaritalCode[] = ["B", "E"];

export const EDUCATION_OPTIONS: CrsOption<EduCode>[] = [
  { id: "A", label: "None, or less than secondary (high school)" },
  { id: "B", label: "Secondary diploma (high school graduation)" },
  { id: "C", label: "One-year program", sub: "At a university, college, trade or technical school, or other institute" },
  { id: "D", label: "Two-year program", sub: "At a university, college, trade or technical school, or other institute" },
  { id: "E", label: "Bachelor's degree, or a program of 3 or more years", sub: "At a university, college, trade or technical school, or other institute" },
  { id: "F", label: "Two or more certificates, diplomas or degrees", sub: "One must be for a program of 3 or more years" },
  { id: "G", label: "Master's degree, or professional degree", sub: "Professional degree needed to practise a licensed profession (medicine, veterinary medicine, dentistry, optometry, law, chiropractic medicine or pharmacy)" },
  { id: "H", label: "Doctoral level university degree (PhD)" },
];

export type CanadianCredentialCode = "A" | "B" | "C";
export const CANADIAN_CREDENTIAL_OPTIONS: CrsOption<CanadianCredentialCode>[] = [
  { id: "A", label: "Secondary (high school) or less" },
  { id: "B", label: "One- or two-year diploma or certificate" },
  { id: "C", label: "Degree, diploma or certificate of 3 years or longer", sub: "Or a Master's, professional or doctoral degree of at least one academic year" },
];
const CANADIAN_EDU: Record<CanadianCredentialCode, CanadianEdu> = { A: "none", B: "1-2yr", C: "3yr+" };

export const CANADIAN_WORK_OPTIONS: CrsOption[] = [
  { id: "0", label: "None or less than a year" },
  { id: "1", label: "1 year" },
  { id: "2", label: "2 years" },
  { id: "3", label: "3 years" },
  { id: "4", label: "4 years" },
  { id: "5", label: "5 years or more" },
];
export const FOREIGN_WORK_OPTIONS: CrsOption[] = [
  { id: "0", label: "None or less than a year" },
  { id: "1", label: "1 year" },
  { id: "2", label: "2 years" },
  { id: "3", label: "3 years or more" },
];

export type WageLevel = Exclude<HighWageLevel, "none">;
/** q8a — high-wage level of the job offer. */
export const JOB_OFFER_LEVEL_OPTIONS: CrsOption<WageLevel>[] = [
  { id: "2x", label: "At least 2 times the median wage" },
  { id: "1.5x", label: "At least 1.5 times, but under 2 times the median wage" },
  { id: "1.3x", label: "At least 1.3 times, but under 1.5 times the median wage" },
];

export const WAGE_LEVEL_LABEL: Record<HighWageLevel, string> = {
  "2x": "2x median wage",
  "1.5x": "1.5x median wage",
  "1.3x": "1.3x median wage",
  none: "Not a high-wage occupation",
};

/* ---------------- High-wage occupation list (dated data file) ---------------- */

export interface HighWageNoc {
  noc: string;
  title: string;
  level: WageLevel;
}

const LEVELS: WageLevel[] = ["2x", "1.5x", "1.3x"];
export const HIGH_WAGE_LIST = {
  effective: nocData.effective,
  dataYears: nocData.dataYears,
  source: nocData.source,
  occupations: nocData.occupations.map((o) => {
    if (!LEVELS.includes(o.level as WageLevel)) throw new Error(`Unknown high-wage level "${o.level}" for NOC ${o.noc}`);
    return { noc: o.noc, title: o.title, level: o.level as WageLevel };
  }) satisfies HighWageNoc[],
};
const NOC_BY_CODE = new Map(HIGH_WAGE_LIST.occupations.map((o) => [o.noc, o]));

export const isNocCode = (code: string) => /^\d{5}$/.test(code.trim());

/** The NOC's entry on the high-wage list, or undefined when it is not listed (scores 0). */
export function findHighWageNoc(code: string): HighWageNoc | undefined {
  return NOC_BY_CODE.get(code.trim());
}

/** The high-wage level of a NOC; "none" for any NOC not on the list. */
export function nocLevel(code: string): HighWageLevel {
  return findHighWageNoc(code)?.level ?? "none";
}

/** High-wage occupations matching a code or title search, best matches first. */
export function searchHighWageNocs(query: string, limit = 40): HighWageNoc[] {
  const q = query.trim().toLowerCase();
  const list = HIGH_WAGE_LIST.occupations;
  if (!q) return list.slice(0, limit);
  const scored: [number, HighWageNoc][] = [];
  for (const o of list) {
    const t = o.title.toLowerCase();
    const s = o.noc.startsWith(q) ? 0 : t.startsWith(q) ? 1 : t.includes(` ${q}`) ? 2 : t.includes(q) ? 3 : -1;
    if (s >= 0) scored.push([s, o]);
  }
  return scored
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit)
    .map(([, o]) => o);
}

/* ---------------- Answers ---------------- */

export type YesNo = "" | "yes" | "no";
export type Scores = Record<Ability, string>;
export const EMPTY_SCORES: Scores = { s: "", l: "", r: "", w: "" };

export interface CrsAnswers {
  /* 1–2 · Marital status */
  marital: "" | MaritalCode;
  spouseCitizenPR: YesNo;
  spouseComing: YesNo;
  /* 3–4 · Age and education */
  age: string;
  education: "" | EduCode;
  canadianCredential: boolean;
  canadianCredentialLevel: "" | CanadianCredentialCode;
  /* 5 · Language */
  langRecent: YesNo;
  firstTest: "" | LangTestId;
  firstScores: Scores;
  secondTest: "none" | LangTestId;
  secondScores: Scores;
  /* 6–7 · Work */
  canWorkYears: number;
  highWage: boolean;
  highWage2x: YesNo;
  highWage15x: YesNo;
  foreignWorkYears: number;
  certQual: boolean;
  /* 8–10 · Job offer, nomination, sibling */
  jobOffer: boolean;
  /** Look the offer's level up from its NOC, or answer the official level question. */
  jobOfferMode: "noc" | "yesno";
  jobOfferNoc: string;
  jobOfferLevel: "" | WageLevel;
  pnp: boolean;
  sibling: boolean;
  /* 11–13 · Spouse or common-law partner */
  spouseEducation: "" | EduCode;
  spouseCanWorkYears: number;
  spouseTest: "none" | LangTestId;
  spouseScores: Scores;
}

const SPOUSE_DEFAULTS = {
  spouseEducation: "",
  spouseCanWorkYears: 0,
  spouseTest: "none",
  spouseScores: EMPTY_SCORES,
} as const satisfies Partial<CrsAnswers>;

export const DEFAULT_CRS_ANSWERS: CrsAnswers = {
  marital: "",
  spouseCitizenPR: "",
  spouseComing: "",
  age: "",
  education: "",
  canadianCredential: false,
  canadianCredentialLevel: "",
  langRecent: "",
  firstTest: "",
  firstScores: EMPTY_SCORES,
  secondTest: "none",
  secondScores: EMPTY_SCORES,
  canWorkYears: 0,
  highWage: false,
  highWage2x: "",
  highWage15x: "",
  foreignWorkYears: 0,
  certQual: false,
  jobOffer: false,
  jobOfferMode: "noc",
  jobOfferNoc: "",
  jobOfferLevel: "",
  pnp: false,
  sibling: false,
  ...SPOUSE_DEFAULTS,
};

/* ---------------- Show / hide ---------------- */

export function parseAge(raw: string): number | null {
  const v = raw.trim();
  if (!/^\d{1,3}$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 && n <= 120 ? n : null;
}

export const scoresValid = (test: LangTestId, scores: Scores) => ABILITIES.every((a) => parseScore(test, a.id, scores[a.id]).ok);

/** Which questions are on screen, following the order and rules of the official form. */
export function visibility(a: CrsAnswers) {
  const spouseCitizen = a.marital !== "" && PARTNERED.includes(a.marital);
  const spouseComing = spouseCitizen && a.spouseCitizenPR === "no";
  const maritalDone = a.marital !== "" && (!spouseCitizen || a.spouseCitizenPR !== "") && (!spouseComing || a.spouseComing !== "");
  const withSpouse = spouseComing && a.spouseComing === "yes";
  const ageEducation = maritalDone;
  const language = ageEducation && parseAge(a.age) !== null && a.education !== "";
  const ineligible = language && a.langRecent === "no";
  const firstTest = language && a.langRecent === "yes";
  const firstDone = firstTest && a.firstTest !== "" && scoresValid(a.firstTest, a.firstScores);
  return {
    spouseCitizen,
    spouseComing,
    withSpouse,
    ageEducation,
    canadianCredentialLevel: a.canadianCredential,
    language,
    ineligible,
    firstTest,
    /** Second language, work, job offer and the rest appear once the four first-language scores are in. */
    rest: firstDone,
    highWage: a.canWorkYears >= 1,
    highWage2x: a.canWorkYears >= 1 && a.highWage,
    highWage15x: a.canWorkYears >= 1 && a.highWage && a.highWage2x === "no",
    jobOfferDetail: a.jobOffer,
    spouse: firstDone && withSpouse,
    spouseScores: withSpouse && a.spouseTest !== "none",
  };
}

/**
 * Clears answers to questions that are no longer shown. Spouse answers are reset whenever the
 * applicant is not "with spouse", so they can never count (the official tool keeps and scores them).
 */
export function normalizeAnswers(a: CrsAnswers): CrsAnswers {
  const v = visibility(a);
  const n: CrsAnswers = { ...a };
  if (!v.spouseCitizen) n.spouseCitizenPR = "";
  if (!v.spouseComing) n.spouseComing = "";
  if (!v.withSpouse) Object.assign(n, SPOUSE_DEFAULTS);
  if (!n.canadianCredential) n.canadianCredentialLevel = "";
  if (n.firstTest && n.secondTest !== "none" && !secondTestOptions(n.firstTest).includes(n.secondTest)) n.secondTest = "none";
  if (n.secondTest === "none") n.secondScores = EMPTY_SCORES;
  if (n.canWorkYears < 1) n.highWage = false;
  if (!n.highWage) n.highWage2x = "";
  if (n.highWage2x !== "no") n.highWage15x = "";
  if (!n.jobOffer) {
    n.jobOfferNoc = "";
    n.jobOfferLevel = "";
  }
  if (n.jobOfferMode === "noc") n.jobOfferLevel = "";
  else n.jobOfferNoc = "";
  if (n.spouseTest === "none") n.spouseScores = EMPTY_SCORES;
  return n;
}

/* ---------------- Evaluation ---------------- */

export interface LangSummary {
  test: LangTestId;
  clb: Record<Ability, number>;
}

export type CrsEvaluation =
  | { status: "incomplete"; missing: string[] }
  | { status: "ineligible" }
  | {
      status: "ok";
      profile: CrsProfile;
      result: CrsResult;
      path: LmiPath;
      withSpouse: boolean;
      first: LangSummary;
      second: LangSummary | null;
      spouseLang: LangSummary | null;
      highWageExp: HighWageLevel;
      jobOffer: HighWageLevel;
      /** The job offer's NOC when it was looked up from the list. */
      jobOfferNoc: { code: string; entry?: HighWageNoc } | null;
    };

function clbs(test: LangTestId, scores: Scores): LangSummary {
  const clb = {} as Record<Ability, number>;
  for (const { id } of ABILITIES) {
    const p = parseScore(test, id, scores[id]);
    clb[id] = p.ok ? p.clb : 0;
  }
  return { test, clb };
}

function missingScores(test: LangTestId | "", scores: Scores, prefix: string): string[] {
  if (!test) return [`${prefix} test`];
  return ABILITIES.filter((ab) => !parseScore(test, ab.id, scores[ab.id]).ok).map((ab) => `${prefix} ${ab.label.toLowerCase()} score`);
}

/** Required answers still missing or invalid, in question order. */
export function missingAnswers(a: CrsAnswers): string[] {
  const v = visibility(a);
  const m: string[] = [];
  if (!a.marital) m.push("Marital status");
  if (v.spouseCitizen && !a.spouseCitizenPR) m.push("Partner's citizenship or PR status");
  if (v.spouseComing && !a.spouseComing) m.push("Whether your partner is coming with you");
  if (parseAge(a.age) === null) m.push("Age");
  if (!a.education) m.push("Level of education");
  if (a.canadianCredential && !a.canadianCredentialLevel) m.push("Level of Canadian credential");
  if (!a.langRecent) m.push("Whether language results are under 2 years old");
  if (a.langRecent !== "no") m.push(...missingScores(a.firstTest, a.firstScores, "First language"));
  if (a.secondTest !== "none") m.push(...missingScores(a.secondTest, a.secondScores, "Second language"));
  if (v.highWage2x && !a.highWage2x) m.push("High-wage experience at 2x the median wage");
  if (v.highWage15x && !a.highWage15x) m.push("High-wage experience at 1.5x the median wage");
  if (a.jobOffer && a.jobOfferMode === "noc" && !isNocCode(a.jobOfferNoc)) m.push("Job offer NOC code");
  if (a.jobOffer && a.jobOfferMode === "yesno" && !a.jobOfferLevel) m.push("Job offer wage level");
  if (v.withSpouse && !a.spouseEducation) m.push("Partner's level of education");
  if (v.withSpouse && a.spouseTest !== "none") m.push(...missingScores(a.spouseTest, a.spouseScores, "Partner's"));
  return m;
}

function highWageExpLevel(a: CrsAnswers): HighWageLevel {
  if (a.canWorkYears < 1 || !a.highWage) return "none";
  if (a.highWage2x === "yes") return "2x";
  return a.highWage15x === "yes" ? "1.5x" : "1.3x";
}

function jobOfferLevel(a: CrsAnswers): HighWageLevel {
  if (!a.jobOffer) return "none";
  return a.jobOfferMode === "noc" ? nocLevel(a.jobOfferNoc) : a.jobOfferLevel || "none";
}

/** Scores the answers, or says why it can't yet. Hidden answers are cleared first. */
export function evaluateCrs(input: CrsAnswers): CrsEvaluation {
  const a = normalizeAnswers(input);
  if (visibility(a).ineligible) return { status: "ineligible" };
  const missing = missingAnswers(a);
  if (missing.length || !a.firstTest || !a.education) return { status: "incomplete", missing };

  const v = visibility(a);
  const first = clbs(a.firstTest, a.firstScores);
  const second = a.secondTest !== "none" ? clbs(a.secondTest, a.secondScores) : null;
  const spouseLang = v.withSpouse && a.spouseTest !== "none" ? clbs(a.spouseTest, a.spouseScores) : null;
  const highWageExp = highWageExpLevel(a);
  const jobOffer = jobOfferLevel(a);

  const profile: CrsProfile = {
    withSpouse: v.withSpouse,
    age: parseAge(a.age)!,
    edu: a.education,
    canadianEdu: a.canadianCredentialLevel ? CANADIAN_EDU[a.canadianCredentialLevel] : "none",
    first: { lang: LANG_TESTS[first.test].lang, ...first.clb },
    second: second ? { lang: LANG_TESTS[second.test].lang, ...second.clb } : null,
    canWorkYears: a.canWorkYears,
    highWageExp,
    foreignWorkYears: a.foreignWorkYears,
    certQual: a.certQual,
    jobOffer,
    pnp: a.pnp,
    sibling: a.sibling,
    ...(v.withSpouse && a.spouseEducation
      ? { spouse: { edu: a.spouseEducation, canWorkYears: a.spouseCanWorkYears, lang: spouseLang ? { ...spouseLang.clb } : null } }
      : {}),
  };
  const result = crs(profile);
  return {
    status: "ok",
    profile,
    result,
    path: lmiPath(result),
    withSpouse: v.withSpouse,
    first,
    second,
    spouseLang,
    highWageExp,
    jobOffer,
    jobOfferNoc: a.jobOffer && a.jobOfferMode === "noc" ? { code: a.jobOfferNoc.trim(), entry: findHighWageNoc(a.jobOfferNoc) } : null,
  };
}

/* ---------------- Result layout ---------------- */

export interface BreakdownRow {
  label: string;
  points: number;
  sub?: boolean;
  total?: boolean;
}
export interface BreakdownSection {
  title: string;
  rows: BreakdownRow[];
}

/** The official tool's result layout. */
export function crsBreakdown(e: Extract<CrsEvaluation, { status: "ok" }>): BreakdownSection[] {
  const r = e.result;
  return [
    {
      title: "A. Core / human capital factors",
      rows: [
        { label: "Age", points: r.age },
        { label: "Level of education", points: r.edu },
        { label: "Official languages", points: r.lang1 + r.lang2 },
        { label: "First official language", points: r.lang1, sub: true },
        { label: "Second official language", points: r.lang2, sub: true },
        { label: "Labour market integration factor", points: r.lmi },
        { label: "Subtotal — Core / human capital factors", points: r.core, total: true },
      ],
    },
    {
      title: "B. Spouse or common-law partner factors",
      rows: [
        { label: "Level of education", points: r.sp.edu ?? 0 },
        { label: "Official languages", points: r.sp.lang ?? 0 },
        { label: "Canadian work experience", points: r.sp.work ?? 0 },
        { label: "Subtotal — Spouse factors", points: r.spouse, total: true },
      ],
    },
    {
      title: "C. Skill transferability factors",
      rows: [
        { label: "Education", points: r.eduT },
        { label: "A) Official language proficiency and education", points: r.eA, sub: true },
        { label: "B) Canadian work experience and education", points: r.eB, sub: true },
        { label: "Foreign work experience", points: r.fwT },
        { label: "A) Official language proficiency and foreign work experience", points: r.fA, sub: true },
        { label: "B) Canadian and foreign work experience", points: r.fB, sub: true },
        { label: "Certificate of qualification (trades)", points: r.cert },
        { label: "Subtotal — Skill transferability factors (max 100)", points: r.skill, total: true },
      ],
    },
    {
      title: "D. Additional points",
      rows: [
        { label: "Provincial nomination", points: r.pnp },
        { label: "Study in Canada", points: r.study },
        { label: "Sibling in Canada", points: r.sib },
        { label: "French-language skills", points: r.french },
        { label: "Subtotal — Additional points (max 600)", points: r.additional, total: true },
      ],
    },
  ];
}

/* ---------------- Help text & links ---------------- */

const IRCC = "https://www.canada.ca/en/immigration-refugees-citizenship";
export const CRS_LINKS = {
  calculator: `${IRCC}/services/immigrate-canada/express-entry/check-score.html`,
  criteria: `${IRCC}/services/immigrate-canada/express-entry/check-score/crs-criteria.html`,
  highWage: HIGH_WAGE_LIST.source,
  language: `${IRCC}/services/immigrate-canada/express-entry/documents/language-requirements.html`,
  eca: `${IRCC}/services/immigrate-canada/express-entry/documents/education-assessed.html`,
  pnp: `${IRCC}/services/immigrate-canada/provincial-nominees.html`,
  rounds: `${IRCC}/corporate/mandate/policies-operational-instructions-agreements/ministerial-instructions/express-entry-rounds.html`,
};

export const CRS_HELP: Record<"marital" | "age" | "education" | "canadianStudy" | "language" | "highWage" | "foreignWork" | "certificate" | "jobOffer" | "pnp" | "sibling" | "spouse", { rules: string[]; link: string }> = {
  marital: {
    rules: [
      "Points use the “with spouse” tables only when you are married or common-law, your partner is not a Canadian citizen or permanent resident, and your partner is coming with you to Canada.",
      "In every other case — including annulled, divorced, separated and widowed — you are scored as a single applicant.",
    ],
    link: CRS_LINKS.criteria,
  },
  age: {
    rules: [
      "If you have been invited to apply, use your age on the date of the invitation. Otherwise use your current age.",
      "Age points fall on each birthday from 30 onwards, so a profile can lose points while it waits in the pool.",
    ],
    link: CRS_LINKS.criteria,
  },
  education: {
    rules: [
      "Use a Canadian credential, or a foreign credential with an Educational Credential Assessment (ECA) from an approved agency, issued within the last 5 years.",
      "A Canadian credential must come from an accredited Canadian institution. Distance learning counts for education points but not for the Canadian study bonus.",
      "With two Bachelor's degrees, or a Bachelor's plus a two-year diploma, choose “Two or more certificates, diplomas or degrees”.",
    ],
    link: CRS_LINKS.eca,
  },
  canadianStudy: {
    rules: [
      "Answer Yes only if English or French as a second language made up no more than half the study.",
      "The study was not under an award that required you to return to your home country.",
      "The school was in Canada (foreign campuses don't count), you were enrolled full-time for at least 8 months, and physically in Canada for at least 8 months.",
      "The full-time and in-Canada rules are waived if any part of the program was completed between March 2020 and August 2022.",
    ],
    link: CRS_LINKS.criteria,
  },
  language: {
    rules: [
      "Results must be less than 2 years old on the day you create your profile and on the day you apply, for every Express Entry program — even for native speakers.",
      "Accepted tests: CELPIP-General, IELTS General Training and PTE Core for English; TEF Canada and TCF Canada for French.",
      "Enter the score exactly as it appears on the test report. The calculator converts it to a CLB (English) or NCLC (French) level.",
    ],
    link: CRS_LINKS.language,
  },
  highWage: {
    rules: [
      "The 1,560 hours (1 year full-time) must be paid, in the last 10 years, physically in Canada, working for a Canadian employer.",
      "Physicians (NOC 31100, 31101, 31102) may be paid by wages, commission, fee-for-service or contract. Other TEER 0–3 jobs need wages or commission.",
      "Hours can come from several jobs or NOCs, up to 30 hours a week combined.",
      "The level depends on the NOC's national median wage on IRCC's high-wage list — not on your own salary.",
    ],
    link: CRS_LINKS.highWage,
  },
  foreignWork: {
    rules: [
      "Paid, full-time (or equal part-time) skilled work in a TEER 0, 1, 2 or 3 occupation outside Canada, in the last 10 years.",
      "Foreign work only scores through skill transferability, combined with your language level or Canadian work.",
    ],
    link: CRS_LINKS.criteria,
  },
  certificate: {
    rules: [
      "Issued only by a province, territory or federal body after it assesses your trade skills and you pass a certification exam.",
      "A certificate of qualification is not a provincial nomination.",
    ],
    link: CRS_LINKS.criteria,
  },
  jobOffer: {
    rules: [
      "The offer must be full-time, in a skilled job, in a NOC on IRCC's high-wage list, for at least 1 year after you become a permanent resident.",
      "An LMIA is no longer needed. An offer from an embassy, high commission or consulate in Canada, or from an employer on the ineligible-employers list, does not count.",
      "Job offer points are not added to your work points: the Labour Market Integration factor takes whichever is higher.",
    ],
    link: CRS_LINKS.highWage,
  },
  pnp: {
    rules: ["Only a nomination certificate issued through a province or territory's Express Entry stream counts.", "A nomination adds 600 points."],
    link: CRS_LINKS.pnp,
  },
  sibling: {
    rules: [
      "You or your accompanying partner has a brother or sister living in Canada who is a citizen or permanent resident and at least 18.",
      "You must share a parent by blood, adoption, marriage or common-law partnership.",
    ],
    link: CRS_LINKS.criteria,
  },
  spouse: {
    rules: [
      "These questions apply only when your partner is coming with you and is not a Canadian citizen or permanent resident.",
      "Your partner's language test can be in English or French. It does not count towards second-language points, skill transferability or French-language points.",
    ],
    link: CRS_LINKS.criteria,
  },
};

export const CRS_INELIGIBLE_MESSAGE =
  "Based on your answers, you do not appear to be eligible for Express Entry at this time. Every Express Entry program needs language test results that are less than 2 years old. Book an approved English or French test, then check your score again once you have your results.";

export const CRS_DISCLAIMER =
  "This is an estimate based on the Comprehensive Ranking System rules effective 3 Nov 2026, not legal or immigration advice. The final score is set by IRCC from the information in your Express Entry profile, and a score does not guarantee an invitation to apply. Canadian immigration advice must be given by a licensed consultant (RCIC) or a lawyer.";

export const CRS_FAQ: { q: string; a: string }[] = [
  {
    q: "What changed on 3 November 2026?",
    a: "The Canadian work experience factor was replaced by the Labour Market Integration (LMI) factor, worth up to 140 points with a partner or 150 without. The separate job offer bonus under Additional points was removed. Job offers now count only for occupations on IRCC's high-wage list, and no LMIA is needed. The maximum score rose from 1,200 to 1,270.",
  },
  {
    q: "How does the Labour Market Integration factor work?",
    a: "It takes the higher of two paths: your Canadian work points plus high-wage experience points, or your high-wage job offer points. You never get both. A job offer usually wins only when you have little or no Canadian work.",
  },
  {
    q: "Why didn't my partner's details change my score?",
    a: "Partner points only apply when your partner is coming with you and is not a Canadian citizen or permanent resident. In every other case you are scored as a single applicant, which uses higher points for your own factors.",
  },
  {
    q: "Is my score enough to be invited?",
    a: "IRCC invites candidates in rounds, each with its own cut-off score and sometimes a category (such as French, healthcare or trades). Scores from before 3 November 2026 are not comparable with scores under the new rules.",
  },
];

/* ---------------- Shareable URL ---------------- */

const URL_KEYS: Record<keyof CrsAnswers, string> = {
  marital: "ms",
  spouseCitizenPR: "spr",
  spouseComing: "sco",
  age: "age",
  education: "edu",
  canadianCredential: "ce",
  canadianCredentialLevel: "cel",
  langRecent: "lr",
  firstTest: "t1",
  firstScores: "s1",
  secondTest: "t2",
  secondScores: "s2",
  canWorkYears: "cw",
  highWage: "hw",
  highWage2x: "hw2",
  highWage15x: "hw15",
  foreignWorkYears: "fw",
  certQual: "cq",
  jobOffer: "jo",
  jobOfferMode: "jom",
  jobOfferNoc: "noc",
  jobOfferLevel: "jol",
  pnp: "pnp",
  sibling: "sib",
  spouseEducation: "pedu",
  spouseCanWorkYears: "pcw",
  spouseTest: "pt",
  spouseScores: "ps",
};

function encodeValue(v: CrsAnswers[keyof CrsAnswers]): string {
  if (typeof v === "boolean") return v ? "1" : "0";
  if (typeof v === "object") return ABILITIES.map((a) => v[a.id]).join(",");
  return String(v);
}

/** Answers that differ from the defaults, as a query string. */
export function encodeCrsAnswers(a: CrsAnswers): string {
  const p = new URLSearchParams();
  for (const k of Object.keys(URL_KEYS) as (keyof CrsAnswers)[]) {
    const v = encodeValue(a[k]);
    if (v !== encodeValue(DEFAULT_CRS_ANSWERS[k])) p.set(URL_KEYS[k], v);
  }
  return p.toString();
}

const TEST_IDS = Object.keys(LANG_TESTS) as LangTestId[];
const oneOf = <T extends string>(v: string, list: readonly T[]): T | undefined => (list as readonly string[]).includes(v) ? (v as T) : undefined;
const intIn = (v: string, max: number) => (/^\d$/.test(v) && Number(v) <= max ? Number(v) : undefined);
const yesNo = (v: string) => oneOf<YesNo>(v, ["yes", "no"]);
const bool = (v: string) => (v === "1" ? true : v === "0" ? false : undefined);
function scores(v: string): Scores | undefined {
  const parts = v.split(",");
  if (parts.length !== 4 || parts.some((p) => p.length > 5)) return undefined;
  return { s: parts[0], l: parts[1], r: parts[2], w: parts[3] };
}

/** Rebuilds answers from a shared link. Unknown or invalid values fall back to the defaults. */
export function decodeCrsAnswers(params: Record<string, string | string[] | undefined>): CrsAnswers {
  const get = (k: keyof CrsAnswers) => {
    const v = params[URL_KEYS[k]];
    return typeof v === "string" ? v : undefined;
  };
  const parsers: { [K in keyof CrsAnswers]: (v: string) => CrsAnswers[K] | undefined } = {
    marital: (v) => oneOf(v, MARITAL_OPTIONS.map((o) => o.id)),
    spouseCitizenPR: yesNo,
    spouseComing: yesNo,
    age: (v) => (/^\d{1,3}$/.test(v) ? v : undefined),
    education: (v) => oneOf(v, EDUCATION_OPTIONS.map((o) => o.id)),
    canadianCredential: bool,
    canadianCredentialLevel: (v) => oneOf(v, CANADIAN_CREDENTIAL_OPTIONS.map((o) => o.id)),
    langRecent: yesNo,
    firstTest: (v) => oneOf(v, TEST_IDS),
    firstScores: scores,
    secondTest: (v) => oneOf(v, ["none", ...TEST_IDS] as const),
    secondScores: scores,
    canWorkYears: (v) => intIn(v, 5),
    highWage: bool,
    highWage2x: yesNo,
    highWage15x: yesNo,
    foreignWorkYears: (v) => intIn(v, 3),
    certQual: bool,
    jobOffer: bool,
    jobOfferMode: (v) => oneOf(v, ["noc", "yesno"] as const),
    jobOfferNoc: (v) => (isNocCode(v) ? v : undefined),
    jobOfferLevel: (v) => oneOf(v, LEVELS),
    pnp: bool,
    sibling: bool,
    spouseEducation: (v) => oneOf(v, EDUCATION_OPTIONS.map((o) => o.id)),
    spouseCanWorkYears: (v) => intIn(v, 5),
    spouseTest: (v) => oneOf(v, ["none", ...TEST_IDS] as const),
    spouseScores: scores,
  };
  const out = { ...DEFAULT_CRS_ANSWERS } as Record<keyof CrsAnswers, unknown>;
  for (const k of Object.keys(parsers) as (keyof CrsAnswers)[]) {
    const raw = get(k);
    const parsed = raw === undefined ? undefined : (parsers[k] as (v: string) => unknown)(raw);
    if (parsed !== undefined) out[k] = parsed;
  }
  return normalizeAnswers(out as unknown as CrsAnswers);
}
