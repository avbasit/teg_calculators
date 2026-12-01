/**
 * Australia — Skilled points test for subclasses 189, 190 and 491.
 *
 * Built from "Australia Skilled Points Calculator – Build Spec (189 190 491).docx" (1 Dec 2026).
 * Every point value lives in AU_POINTS_TABLE. When Home Affairs legislates a new table (a reform was
 * announced in the 2026–27 Budget), add a new table version rather than editing the form.
 */
import { AU_OCCUPATIONS } from "./australia-occupations";

/* ---------------- Versioned points table ---------------- */

export interface AuOption {
  id: string;
  label: string;
  /** Extra detail shown under the label, e.g. test score thresholds. */
  sub?: string;
  points: number;
  /** Selecting this option blocks the result (age 45 or over). */
  ineligible?: boolean;
}

export const AU_POINTS_TABLE = {
  version: "AU-2012-table",
  effectiveFrom: "2012-07-01",
  passMark: 65,
  employmentCap: 20,
  nomination: { "189": 0, "190": 5, "491": 15 },
  factors: {
    age: [
      { id: "under18", label: "Under 18", points: 0 },
      { id: "18-24", label: "18 to 24", points: 25 },
      { id: "25-32", label: "25 to 32", points: 30 },
      { id: "33-39", label: "33 to 39", points: 25 },
      { id: "40-44", label: "40 to 44", points: 15 },
      { id: "45plus", label: "45 or over", points: 0, ineligible: true },
    ],
    english: [
      { id: "competent", label: "Competent", sub: "IELTS 6 each · PTE L47 R48 W51 S54 · or UK, US, Canada, NZ or Ireland passport", points: 0 },
      { id: "proficient", label: "Proficient", sub: "IELTS 7 each · PTE L58 R59 W69 S76", points: 10 },
      { id: "superior", label: "Superior", sub: "IELTS 8 each · PTE L69 R70 W85 S88", points: 20 },
    ],
    overseasEmployment: [
      { id: "lt3", label: "Under 3 years", points: 0 },
      { id: "3-4", label: "3 to 4 years", points: 5 },
      { id: "5-7", label: "5 to 7 years", points: 10 },
      { id: "8plus", label: "8 years or more", points: 15 },
    ],
    australianEmployment: [
      { id: "lt1", label: "Under 1 year", points: 0 },
      { id: "1-2", label: "1 to 2 years", points: 5 },
      { id: "3-4", label: "3 to 4 years", points: 10 },
      { id: "5-7", label: "5 to 7 years", points: 15 },
      { id: "8plus", label: "8 years or more", points: 20 },
    ],
    qualification: [
      { id: "none", label: "Not applicable", points: 0 },
      { id: "recognised", label: "Qualification recognised by the assessing authority", points: 10 },
      { id: "diploma", label: "Australian diploma or trade qualification", points: 10 },
      { id: "bachelor", label: "Bachelor degree", sub: "Australian, or overseas of a recognised standard", points: 15 },
      { id: "doctorate", label: "Doctorate", sub: "Australian, or overseas of a recognised standard", points: 20 },
    ],
    partner: [
      { id: "single", label: "Single", sub: "No partner, or partner not applying", points: 10 },
      { id: "partner_pr_citizen", label: "Partner is an Australian citizen or permanent resident", points: 10 },
      { id: "partner_english_skills", label: "Partner has a skills assessment and competent English", points: 10 },
      { id: "partner_english", label: "Partner has competent English only", points: 5 },
      { id: "unskilled_partner", label: "Partner has neither", points: 0 },
    ],
  },
  /** Yes / No factors — No scores 0. */
  yesNo: {
    australianStudy: 5,
    regionalStudy: 5,
    specialistStudy: 10,
    naati: 5,
    professionalYear: 5,
  },
} as const satisfies {
  version: string;
  effectiveFrom: string;
  passMark: number;
  employmentCap: number;
  nomination: Record<AuVisa, number>;
  factors: Record<string, readonly AuOption[]>;
  yesNo: Record<string, number>;
};

export type AuVisa = "189" | "190" | "491";
export const AU_VISAS: { id: AuVisa; name: string; nomination: string }[] = [
  { id: "189", name: "Skilled Independent", nomination: "No nomination" },
  { id: "190", name: "Skilled Nominated", nomination: "+5 state nomination" },
  { id: "491", name: "Skilled Work Regional", nomination: "+15 state or family nomination" },
];

type Factors = typeof AU_POINTS_TABLE.factors;
type OptionId<K extends keyof Factors> = Factors[K][number]["id"];

/* ---------------- Profile (no points) ---------------- */

export type AuState = "ACT" | "NSW" | "NT" | "QLD" | "SA" | "TAS" | "VIC" | "WA";
export const AU_STATES: { id: AuState; name: string }[] = [
  { id: "ACT", name: "Australian Capital Territory" },
  { id: "NSW", name: "New South Wales" },
  { id: "NT", name: "Northern Territory" },
  { id: "QLD", name: "Queensland" },
  { id: "SA", name: "South Australia" },
  { id: "TAS", name: "Tasmania" },
  { id: "VIC", name: "Victoria" },
  { id: "WA", name: "Western Australia" },
];

/** AUD, "at least". */
export const AU_SALARIES = [0, 20000, 40000, 50000, 60000, 70000, 80000, 90000, 100000, 120000, 140000, 160000, 180000, 200000] as const;

export interface AuInput {
  /* Profile — drives badges and the result card, never the score */
  occupation: string;
  location: "" | "onshore" | "offshore";
  state: "" | AuState;
  livingInDra: boolean;
  hasOneYearExp: boolean;
  workingInNominated: boolean;
  workingInSkilled: boolean;
  /** -1 = not given. */
  salary: number;
  /* Points */
  age: OptionId<"age">;
  english: OptionId<"english">;
  overseasEmployment: OptionId<"overseasEmployment">;
  australianEmployment: OptionId<"australianEmployment">;
  qualification: OptionId<"qualification">;
  australianStudy: boolean;
  regionalStudy: boolean;
  specialistStudy: boolean;
  naati: boolean;
  professionalYear: boolean;
  partner: OptionId<"partner">;
}

export const DEFAULT_AU_INPUT: AuInput = {
  occupation: "",
  location: "",
  state: "",
  livingInDra: false,
  hasOneYearExp: false,
  workingInNominated: false,
  workingInSkilled: false,
  salary: -1,
  age: "25-32",
  english: "competent",
  overseasEmployment: "lt3",
  australianEmployment: "lt1",
  qualification: "none",
  australianStudy: false,
  regionalStudy: false,
  specialistStudy: false,
  naati: false,
  professionalYear: false,
  partner: "single",
};

/* ---------------- Scoring ---------------- */

export type AuFactorKey =
  | "age"
  | "english"
  | "overseasEmployment"
  | "australianEmployment"
  | "qualification"
  | "australianStudy"
  | "specialistStudy"
  | "regionalStudy"
  | "naati"
  | "partner"
  | "professionalYear";

export interface AuFactorScore {
  key: AuFactorKey;
  /** Tile label; partner reads "Single" when single. */
  label: string;
  /** Points that count toward the total (experience after the cap). */
  points: number;
  /** Points before the employment cap, when different. */
  raw?: number;
  note?: string;
}

export interface AuResult {
  /** False when age is 45 or over — no score is shown. */
  eligible: boolean;
  factors: AuFactorScore[];
  employment: { raw: number; counted: number; capped: boolean };
  base: number;
  totals: Record<AuVisa, number>;
  passes: Record<AuVisa, boolean>;
  warnings: string[];
}

function pick<K extends keyof Factors>(key: K, id: string): AuOption {
  const list = AU_POINTS_TABLE.factors[key] as readonly AuOption[];
  return list.find((o) => o.id === id) ?? list[0];
}

export function computeAuPoints(input: AuInput): AuResult {
  const T = AU_POINTS_TABLE;
  const Y = T.yesNo;
  const age = pick("age", input.age);
  const english = pick("english", input.english).points;
  const overseas = pick("overseasEmployment", input.overseasEmployment).points;
  const australian = pick("australianEmployment", input.australianEmployment).points;
  const qualification = pick("qualification", input.qualification).points;
  const partner = pick("partner", input.partner).points;

  const rawEmployment = overseas + australian;
  const counted = Math.min(rawEmployment, T.employmentCap);
  const capped = rawEmployment > T.employmentCap;
  // Overseas counts first; Australian experience fills the rest of the cap.
  const overseasCounted = Math.min(overseas, counted);
  const australianCounted = counted - overseasCounted;

  const warnings: string[] = [];
  // Regional study only counts when the Australian study requirement is also met.
  const regionalCounts = input.regionalStudy && input.australianStudy;
  if (input.regionalStudy && !input.australianStudy)
    warnings.push("Study in regional Australia needs the Australian study requirement too — tick Australian study for it to count.");
  if (input.specialistStudy && pick("qualification", input.qualification).points < 15)
    warnings.push("Specialist education is a Masters by research or Doctorate — check the highest qualification selected.");
  if (input.australianEmployment !== "lt1" && input.location === "offshore")
    warnings.push("Australian work experience is selected while living offshore — make sure it was within the last 10 years.");

  const capNote = capped ? `Capped at ${T.employmentCap} combined` : undefined;
  const factors: AuFactorScore[] = [
    { key: "age", label: "Age", points: age.points },
    { key: "english", label: "English", points: english },
    { key: "overseasEmployment", label: "Overseas experience", points: overseasCounted, raw: capped ? overseas : undefined, note: capNote },
    { key: "australianEmployment", label: "Australian experience", points: australianCounted, raw: capped ? australian : undefined, note: capNote },
    { key: "qualification", label: "Qualification", points: qualification },
    { key: "australianStudy", label: "Australian study", points: input.australianStudy ? Y.australianStudy : 0 },
    { key: "specialistStudy", label: "Specialist study", points: input.specialistStudy ? Y.specialistStudy : 0 },
    { key: "regionalStudy", label: "Regional study", points: regionalCounts ? Y.regionalStudy : 0 },
    { key: "naati", label: "NAATI / CCL", points: input.naati ? Y.naati : 0 },
    { key: "partner", label: input.partner === "single" ? "Single" : "Partner", points: partner },
    { key: "professionalYear", label: "Professional Year", points: input.professionalYear ? Y.professionalYear : 0 },
  ];

  const base = factors.reduce((s, f) => s + f.points, 0);
  const totals = {
    "189": base + T.nomination["189"],
    "190": base + T.nomination["190"],
    "491": base + T.nomination["491"],
  };
  const eligible = !age.ineligible;
  const passes = {
    "189": eligible && totals["189"] >= T.passMark,
    "190": eligible && totals["190"] >= T.passMark,
    "491": eligible && totals["491"] >= T.passMark,
  };

  return { eligible, factors, employment: { raw: rawEmployment, counted, capped }, base, totals, passes, warnings };
}

/* ---------------- Occupations & visa badges ---------------- */

export type AuOccupationList = "MLTSSL" | "STSOL" | "ROL";

export type AuBadge = "189" | "190" | "491" | "491F";
export const AU_BADGE_LABEL: Record<AuBadge, string> = { "189": "189", "190": "190", "491": "491", "491F": "491 Family" };

export interface AuOccupation {
  /** Usually the ANZSCO 2013 code; "<code>-2022" for new occupations that only have a 2022 code. */
  id: string;
  /** ANZSCO code shown to the user. */
  code: string;
  title: string;
  /** Skilled lists the occupation is on (empty = none of them). */
  lists: AuOccupationList[];
  authority?: string;
  /** Points-tested visas Home Affairs attaches to the occupation (491F = 491 family sponsored). */
  visas: AuBadge[];
  note?: string;
}

export const AU_LIST_NAME: Record<AuOccupationList, string> = {
  MLTSSL: "Medium and Long-term Strategic Skills List",
  STSOL: "Short-term Skilled Occupation List",
  ROL: "Regional Occupation List",
};

/** "MLTSSL · ROL", or a plain statement when the occupation is on none of the skilled lists. */
export function auListLabel(o: AuOccupation, long = false): string {
  if (!o.lists.length) return "Not on the MLTSSL, STSOL or ROL";
  return o.lists.map((l) => (long ? AU_LIST_NAME[l] : l)).join(" · ");
}

export { AU_OCCUPATIONS };

const OCCUPATIONS_BY_ID = new Map(AU_OCCUPATIONS.map((o) => [o.id, o]));

export function findAuOccupation(id: string): AuOccupation | undefined {
  return OCCUPATIONS_BY_ID.get(id);
}

export function auBadges(id: string): AuBadge[] {
  return findAuOccupation(id)?.visas ?? [];
}

/** Occupations matching a title or ANZSCO code search; best matches (code or title start) first. */
export function searchAuOccupations(query: string, limit = 40): AuOccupation[] {
  const q = query.trim().toLowerCase();
  if (!q) return AU_OCCUPATIONS.slice(0, limit);
  const scored: [number, AuOccupation][] = [];
  for (const o of AU_OCCUPATIONS) {
    const t = o.title.toLowerCase();
    const score = o.code.startsWith(q) ? 0 : t.startsWith(q) ? 1 : t.includes(` ${q}`) ? 2 : t.includes(q) ? 3 : -1;
    if (score >= 0) scored.push([score, o]);
  }
  return scored
    .sort((a, b) => a[0] - b[0])
    .slice(0, limit)
    .map(([, o]) => o);
}

/* ---------------- Program status (reference values) ---------------- */

export type AuProgramStatus = "open" | "partly" | "closed";

/** Benchmark values on 1 Dec 2026, for reference only. Update here until the admin table exists. */
export const AU_PROGRAM_STATUS = {
  lastChecked: "30 Nov 2026",
  subclass189: "open" as AuProgramStatus,
  states: [
    { state: "ACT", "190": "open", "491": "open" },
    { state: "NSW", "190": "open", "491": "closed" },
    { state: "NT", "190": "closed", "491": "partly" },
    { state: "QLD", "190": "open", "491": "open" },
    { state: "SA", "190": "open", "491": "open" },
    { state: "TAS", "190": "open", "491": "partly" },
    { state: "VIC", "190": "open", "491": "closed" },
    { state: "WA", "190": "open", "491": "open" },
  ] satisfies { state: AuState; "190": AuProgramStatus; "491": AuProgramStatus }[],
};

/* ---------------- Help text & links ---------------- */

export const AU_LINKS = {
  pointsTable: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/skilled-independent-189/points-table",
  english: "https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/english-language",
  australianStudy: "https://immi.homeaffairs.gov.au/help-support/meeting-our-requirements/australian-study-requirement",
  occupationList: "https://immi.homeaffairs.gov.au/visas/working-in-australia/skill-occupation-list",
  invitationRounds: "https://immi.homeaffairs.gov.au/visas/working-in-australia/skillselect/invitation-rounds",
  cricos: "https://cricos.education.gov.au/",
};

export const AU_HELP: Record<
  "age" | "english" | "employment" | "qualification" | "australianStudy" | "regionalStudy" | "specialistStudy" | "naati" | "professionalYear" | "partner",
  { rules: string[]; link: string }
> = {
  age: {
    rules: [
      "Your age is taken on the day you are invited to apply, not when you lodge your EOI.",
      "Applicants aged 45 or over cannot be invited for a points-tested skilled visa.",
    ],
    link: AU_LINKS.pointsTable,
  },
  english: {
    rules: [
      "Each level needs the minimum score in every component of an accepted test (IELTS, PTE Academic, TOEFL iBT, OET or Cambridge C1 Advanced).",
      "Holders of a current UK, US, Canadian, New Zealand or Irish passport are treated as having competent English. A British National (Overseas) passport does not count.",
      "Competent English is the minimum to apply and scores 0 points.",
    ],
    link: AU_LINKS.english,
  },
  employment: {
    rules: [
      "Only work in your nominated occupation or a closely related one counts, at 20 or more paid hours a week.",
      "Only the 10 years before the invitation date count.",
      "Work in Australia must have been on a substantive visa or a Bridging A or B visa with work rights.",
      "Overseas and Australian experience together score at most 20 points.",
    ],
    link: AU_LINKS.pointsTable,
  },
  qualification: {
    rules: [
      "Count your highest qualification only — points are never added across qualifications.",
      "Overseas qualifications must be recognised as comparable, usually by your assessing authority (VETASSESS assesses comparability for many occupations).",
      "Doctorate means a PhD-level research degree. Professional degrees that carry the title “Doctor” (GP, dentist, vet) are not Doctorates for points.",
    ],
    link: AU_LINKS.pointsTable,
  },
  australianStudy: {
    rules: [
      "One or more Australian degrees, diplomas or trade qualifications that together took at least two academic years of study.",
      "Courses must be CRICOS-registered, taught in English and completed while in Australia.",
    ],
    link: AU_LINKS.australianStudy,
  },
  regionalStudy: {
    rules: [
      "You must also meet the Australian study requirement.",
      "You lived and studied at a campus in a regional area for the whole course. Distance learning does not count.",
    ],
    link: AU_LINKS.pointsTable,
  },
  specialistStudy: {
    rules: [
      "An Australian Masters by research or Doctorate that took at least two academic years.",
      "In natural and physical sciences, information technology or engineering and related fields. Check the course field on CRICOS.",
    ],
    link: AU_LINKS.pointsTable,
  },
  naati: {
    rules: [
      "A NAATI credential at paraprofessional level or above, certified provisional level or above, or a credentialled community language (CCL) credential.",
    ],
    link: AU_LINKS.pointsTable,
  },
  professionalYear: {
    rules: [
      "A Professional Year in accounting, ICT or engineering, run by ACS, CPA Australia, CA ANZ, IPA or Engineers Australia.",
      "At least 12 months, completed in Australia within the 4 years before your invitation.",
    ],
    link: AU_LINKS.pointsTable,
  },
  partner: {
    rules: [
      "Choose exactly one option.",
      "Single applicants and applicants whose partner is an Australian citizen or permanent resident both score 10 points.",
      "A partner skills assessment must be in an occupation on the same list as yours, with the partner under 45 when you are invited.",
    ],
    link: AU_LINKS.pointsTable,
  },
};

export const AU_FAQ: { q: string; a: string }[] = [
  {
    q: "What is the pass mark?",
    a: "65 points, including any nomination points. Reaching 65 lets you lodge an Expression of Interest (EOI); most occupations need well above 65 to be invited.",
  },
  {
    q: "How many points does a nomination add?",
    a: "A state or territory nomination adds 5 points for the 190 visa. A state nomination or eligible family sponsorship adds 15 points for the 491 visa. The 189 visa has no nomination points.",
  },
  {
    q: "Why are my experience points lower than expected?",
    a: "Overseas and Australian skilled employment together are capped at 20 points, however many years you have in each.",
  },
  {
    q: "When are my points counted?",
    a: "On the day you are invited to apply. Your age band and experience can change while your EOI waits, so check your score again before each invitation round.",
  },
];

export const AU_DISCLAIMER =
  "General information based on the Home Affairs points table. This is not migration advice. Points are assessed at invitation, and meeting 65 does not guarantee an invitation. Australian immigration assistance must be given by a registered migration agent.";

/* ---------------- Shareable URL ---------------- */

const URL_KEYS: Record<keyof AuInput, string> = {
  occupation: "occ",
  location: "loc",
  state: "st",
  livingInDra: "dra",
  hasOneYearExp: "exp1",
  workingInNominated: "wno",
  workingInSkilled: "wsk",
  salary: "sal",
  age: "age",
  english: "en",
  overseasEmployment: "os",
  australianEmployment: "au",
  qualification: "q",
  australianStudy: "as",
  regionalStudy: "rs",
  specialistStudy: "ss",
  naati: "cl",
  professionalYear: "py",
  partner: "p",
};

/** Only answers that differ from the defaults go into the link. */
export function encodeAuInput(input: AuInput): string {
  const q = new URLSearchParams();
  for (const k of Object.keys(URL_KEYS) as (keyof AuInput)[]) {
    const v = input[k];
    if (v === DEFAULT_AU_INPUT[k]) continue;
    q.set(URL_KEYS[k], typeof v === "boolean" ? (v ? "1" : "0") : String(v));
  }
  return q.toString();
}

const OPTION_KEYS = ["age", "english", "overseasEmployment", "australianEmployment", "qualification", "partner"] as const;

/** Reads a shared link back into answers; unknown or invalid values fall back to the defaults. */
export function decodeAuInput(params: Record<string, string | string[] | undefined>): AuInput {
  const get = (k: keyof AuInput) => {
    const v = params[URL_KEYS[k]];
    return Array.isArray(v) ? v[0] : v;
  };
  const out: AuInput = { ...DEFAULT_AU_INPUT };
  const flag = (k: "livingInDra" | "hasOneYearExp" | "workingInNominated" | "workingInSkilled" | "australianStudy" | "regionalStudy" | "specialistStudy" | "naati" | "professionalYear") => {
    const v = get(k);
    if (v !== undefined) out[k] = v === "1";
  };

  const occ = get("occupation");
  if (occ && findAuOccupation(occ)) out.occupation = occ;
  const loc = get("location");
  if (loc === "onshore" || loc === "offshore") out.location = loc;
  const st = get("state");
  if (st && AU_STATES.some((s) => s.id === st)) out.state = st as AuState;
  const sal = Number(get("salary"));
  if ((AU_SALARIES as readonly number[]).includes(sal)) out.salary = sal;
  for (const k of OPTION_KEYS) {
    const v = get(k);
    const list = AU_POINTS_TABLE.factors[k] as readonly AuOption[];
    if (v && list.some((o) => o.id === v)) (out as unknown as Record<string, string>)[k] = v;
  }
  (["livingInDra", "hasOneYearExp", "workingInNominated", "workingInSkilled", "australianStudy", "regionalStudy", "specialistStudy", "naati", "professionalYear"] as const).forEach(flag);
  return out;
}
