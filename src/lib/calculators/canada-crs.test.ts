import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { crs, CRS_MAX_TOTAL, lmiPath, type CrsProfile, type EduCode, type HighWageLevel } from "./canada-crs";
import { ABILITIES, bandRanges, LANG_TESTS, parseScore, type LangTestId } from "./canada-crs-language";
import {
  decodeCrsAnswers,
  DEFAULT_CRS_ANSWERS,
  encodeCrsAnswers,
  evaluateCrs,
  findHighWageNoc,
  HIGH_WAGE_LIST,
  nocLevel,
  normalizeAnswers,
  searchHighWageNocs,
  type CrsAnswers,
  type Scores,
} from "./canada-crs-form";

/* ---------------- Helpers ---------------- */

const all = (v: string | number): Scores => ({ s: String(v), l: String(v), r: String(v), w: String(v) });
const answers = (p: Partial<CrsAnswers>): CrsAnswers => ({ ...DEFAULT_CRS_ANSWERS, langRecent: "yes", ...p });
function score(p: Partial<CrsAnswers>) {
  const e = evaluateCrs(answers(p));
  if (e.status !== "ok") throw new Error(`Expected a score, got ${JSON.stringify(e)}`);
  return e;
}
const sections = (r: { core: number; spouse: number; skill: number; additional: number; total: number }) => [r.core, r.spouse, r.skill, r.additional, r.total];

/** NCLC 7 on every TEF Canada ability (lowest score of each band). */
const TEF_NCLC7: Scores = { s: "310", l: "249", r: "207", w: "310" };

/* Spec test cases, entered the way a user would: typed test scores. */
const T1 = { marital: "F", age: "29", education: "G", firstTest: "celpip", firstScores: all(9), foreignWorkYears: 3 } as const satisfies Partial<CrsAnswers>;
const T2 = { marital: "F", age: "27", education: "E", firstTest: "celpip", firstScores: all(10), canWorkYears: 1, highWage: true, highWage2x: "yes" } as const satisfies Partial<CrsAnswers>;
const T3 = { marital: "F", age: "33", education: "E", firstTest: "celpip", firstScores: all(8), foreignWorkYears: 3, jobOffer: true, jobOfferMode: "noc", jobOfferNoc: "20012" } as const satisfies Partial<CrsAnswers>;
const T4 = {
  marital: "E",
  spouseCitizenPR: "no",
  spouseComing: "yes",
  age: "31",
  education: "F",
  canadianCredential: true,
  canadianCredentialLevel: "C",
  firstTest: "celpip",
  firstScores: all(9),
  secondTest: "tef",
  secondScores: TEF_NCLC7,
  canWorkYears: 2,
  highWage: true,
  highWage2x: "no",
  highWage15x: "no",
  foreignWorkYears: 1,
  jobOffer: true,
  jobOfferMode: "noc",
  jobOfferNoc: "21231",
  sibling: true,
  spouseEducation: "E",
  spouseCanWorkYears: 1,
  spouseTest: "celpip",
  spouseScores: all(7),
} as const satisfies Partial<CrsAnswers>;
/** English CLB 4/5/5/5 via IELTS: speaking 4.0 (CLB 4), listening 5.0, reading 4.0, writing 5.0 (all CLB 5). */
const T5 = {
  marital: "F",
  age: "35",
  education: "D",
  firstTest: "tef",
  firstScores: TEF_NCLC7,
  secondTest: "ielts",
  secondScores: { s: "4.0", l: "5.0", r: "4.0", w: "5.0" },
  foreignWorkYears: 2,
  certQual: true,
  pnp: true,
} as const satisfies Partial<CrsAnswers>;
const MAX_SINGLE = {
  marital: "F",
  age: "25",
  education: "H",
  canadianCredential: true,
  canadianCredentialLevel: "C",
  firstTest: "tcf",
  firstScores: { s: "16", l: "549", r: "549", w: "16" },
  secondTest: "celpip",
  secondScores: all(10),
  canWorkYears: 5,
  highWage: true,
  highWage2x: "yes",
  foreignWorkYears: 3,
  certQual: true,
  pnp: true,
  sibling: true,
} as const satisfies Partial<CrsAnswers>;
const MAX_SPOUSE = {
  ...MAX_SINGLE,
  marital: "B",
  spouseCitizenPR: "no",
  spouseComing: "yes",
  spouseEducation: "H",
  spouseCanWorkYears: 5,
  spouseTest: "ielts",
  spouseScores: all("9.0"),
} as const satisfies Partial<CrsAnswers>;

/* ---------------- Spec test-case table ---------------- */

describe("CRS spec test cases (typed scores → CLB → points)", () => {
  it("T1 · single, 29, Master's, CELPIP 9, 3 yrs foreign → 369 / 0 / 100 / 0 = 469", () => {
    expect(sections(score(T1).result)).toEqual([369, 0, 100, 0, 469]);
  });

  it("T2 · single, 27, Bachelor's, CELPIP 10, 1 yr Canadian work at 2x → 476 / 0 / 38 / 0 = 514, LMI 40 + 70", () => {
    const e = score(T2);
    expect(sections(e.result)).toEqual([476, 0, 38, 0, 514]);
    expect([e.result.workLen, e.result.hwExp, e.result.lmi]).toEqual([40, 70, 110]);
    expect(e.path).toBe("experience");
  });

  it("T3 · single, 33, Bachelor's, CLB 8, 3 yrs foreign, 2x job offer (NOC 20012) → 400 / 0 / 38 / 0 = 438, LMI = offer", () => {
    const e = score(T3);
    expect(sections(e.result)).toEqual([400, 0, 38, 0, 438]);
    expect(e.result.lmi).toBe(100);
    expect(e.path).toBe("jobOffer");
  });

  it("T3 gives the same result with the official yes/no job-offer question", () => {
    const e = score({ ...T3, jobOfferMode: "yesno", jobOfferNoc: "", jobOfferLevel: "2x" });
    expect(e.result.total).toBe(438);
  });

  it("T4 · married with spouse, full profile → 407 / 25 / 100 / 95 = 627, matching the official tool line by line", () => {
    const e = score(T4);
    const r = e.result;
    expect(sections(r)).toEqual([407, 25, 100, 95, 627]);
    expect([r.age, r.edu, r.lang1, r.lang2, r.lmi]).toEqual([90, 119, 116, 12, 70]);
    expect([r.workLen, r.hwExp, r.jobOffer]).toEqual([46, 20, 70]);
    expect(r.sp).toEqual({ edu: 8, lang: 12, work: 5 });
    expect([r.eduT, r.fwT, r.cert]).toEqual([50, 50, 0]);
    expect([r.study, r.sib, r.french]).toEqual([30, 15, 50]);
    expect(e.path).toBe("jobOffer");
  });

  it("T5 · single, 35, two-year diploma, TEF NCLC 7, English 4/5/5/5, cert, PNP → 246 / 0 / 76 / 600 = 922", () => {
    const e = score(T5);
    expect(sections(e.result)).toEqual([246, 0, 76, 600, 922]);
    expect(e.second?.clb).toEqual({ s: 4, l: 5, r: 5, w: 5 });
    expect(e.result.french).toBe(25);
  });

  it("MAX · every factor at maximum → 1,270 single (570 core) and with spouse (530 core + 40 spouse)", () => {
    expect(sections(score(MAX_SINGLE).result)).toEqual([570, 0, 100, 600, CRS_MAX_TOTAL]);
    expect(sections(score(MAX_SPOUSE).result)).toEqual([530, 40, 100, 600, CRS_MAX_TOTAL]);
    expect(CRS_MAX_TOTAL).toBe(1270);
  });
});

describe("CRS scoring port (CLB profiles, straight from the spec table)", () => {
  const base: CrsProfile = {
    withSpouse: false, age: 29, edu: "G", canadianEdu: "none",
    first: { lang: "en", s: 9, l: 9, r: 9, w: 9 }, second: null,
    canWorkYears: 0, highWageExp: "none", foreignWorkYears: 3, certQual: false,
    jobOffer: "none", pnp: false, sibling: false,
  };
  it("T1 = 469 and T2 = 514", () => {
    expect(crs(base).total).toBe(469);
    expect(crs({ ...base, age: 27, edu: "E", first: { lang: "en", s: 10, l: 10, r: 10, w: 10 }, foreignWorkYears: 0, canWorkYears: 1, highWageExp: "2x" }).total).toBe(514);
  });
  it("high-wage experience needs at least 1 year of Canadian work", () => {
    expect(crs({ ...base, highWageExp: "2x" }).hwExp).toBe(0);
  });
  it("LMI takes the higher path and never adds them", () => {
    const r = crs({ ...base, canWorkYears: 5, highWageExp: "2x", jobOffer: "2x" });
    expect([r.workLen + r.hwExp, r.jobOffer, r.lmi]).toEqual([150, 100, 150]);
    expect(lmiPath(r)).toBe("experience");
    expect(lmiPath(crs(base))).toBe("none");
    expect(lmiPath({ workLen: 40, hwExp: 0, jobOffer: 40 })).toBe("tie");
  });
});

/* ---------------- Port matches the reference crs.js ---------------- */

/** Local, untracked source material (see .gitignore). Skipped where the folder isn't present. */
const REFERENCE_CRS = fileURLToPath(new URL("../../../docs/crs/crs.js", import.meta.url));

describe.skipIf(!existsSync(REFERENCE_CRS))("TypeScript port matches docs/crs/crs.js", () => {
  // Small deterministic PRNG so failures are reproducible.
  let seed = 20261103;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rand() * xs.length)];
  const clb = () => pick([0, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const lang = (l: "en" | "fr") => ({ lang: l, s: clb(), l: clb(), r: clb(), w: clb() });
  const EDUS: EduCode[] = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const LEVELS: HighWageLevel[] = ["none", "2x", "1.5x", "1.3x"];

  it("agrees on every sub-line for 5,000 random profiles", () => {
    const ref = createRequire(import.meta.url)(REFERENCE_CRS) as { crs: (p: CrsProfile) => unknown };
    for (let i = 0; i < 5000; i++) {
      const ws = rand() < 0.5;
      const firstLang = pick(["en", "fr"] as const);
      const p: CrsProfile = {
        withSpouse: ws,
        age: Math.floor(rand() * 40) + 15,
        edu: pick(EDUS),
        canadianEdu: pick(["none", "1-2yr", "3yr+"] as const),
        first: lang(firstLang),
        second: rand() < 0.5 ? null : lang(firstLang === "en" ? "fr" : "en"),
        canWorkYears: Math.floor(rand() * 7),
        highWageExp: pick(LEVELS),
        foreignWorkYears: Math.floor(rand() * 4),
        certQual: rand() < 0.5,
        jobOffer: pick(LEVELS),
        pnp: rand() < 0.2,
        sibling: rand() < 0.5,
        spouse: { edu: pick(EDUS), canWorkYears: Math.floor(rand() * 7), lang: rand() < 0.3 ? null : { s: clb(), l: clb(), r: clb(), w: clb() } },
      };
      expect(crs(p)).toEqual(ref.crs(p));
    }
  });
});

/* ---------------- Spouse answers ---------------- */

describe("spouse answers only count with an accompanying, non-Canadian partner", () => {
  const withSpouse = { ...T2, marital: "E", spouseCitizenPR: "no", spouseComing: "yes", spouseEducation: "H", spouseCanWorkYears: 5, spouseTest: "celpip", spouseScores: all(10) } as const;

  it("counts the spouse section while the partner is accompanying", () => {
    expect(score(withSpouse).result.spouse).toBe(40);
  });

  it("T2 scores 514, not the official tool's 539, after switching to single with spouse answers filled in", () => {
    const e = score({ ...withSpouse, marital: "F" });
    expect(e.withSpouse).toBe(false);
    expect(e.result.spouse).toBe(0);
    expect(e.result.total).toBe(514);
  });

  it("clears every spouse answer when the applicant is not with spouse", () => {
    for (const change of [{ marital: "F" }, { spouseComing: "no" }, { spouseCitizenPR: "yes" }] as const) {
      const n = normalizeAnswers(answers({ ...withSpouse, ...change }));
      expect([n.spouseEducation, n.spouseCanWorkYears, n.spouseTest, n.spouseScores]).toEqual(["", 0, "none", all("")]);
      expect(score({ ...withSpouse, ...change }).result.spouse).toBe(0);
    }
  });

  it("drops the partner follow-up answers when marital status no longer asks them", () => {
    const n = normalizeAnswers(answers({ ...withSpouse, marital: "G" }));
    expect([n.spouseCitizenPR, n.spouseComing]).toEqual(["", ""]);
  });
});

/* ---------------- Flow ---------------- */

describe("question flow", () => {
  it("stops with not eligible when language results are 2 years old or more", () => {
    expect(evaluateCrs(answers({ ...T1, langRecent: "no" })).status).toBe("ineligible");
  });

  it("lists missing required answers instead of scoring", () => {
    const e = evaluateCrs(DEFAULT_CRS_ANSWERS);
    expect(e.status).toBe("incomplete");
    if (e.status === "incomplete") expect(e.missing).toEqual(["Marital status", "Age", "Level of education", "Whether language results are under 2 years old", "First language test"]);
    const bad = evaluateCrs(answers({ ...T1, firstScores: { ...all(9), w: "13" } }));
    expect(bad.status === "incomplete" && bad.missing).toEqual(["First language writing score"]);
  });

  it("asks the 1.5x question only after a No to 2x, and ignores high-wage answers without Canadian work", () => {
    expect(score({ ...T2, highWage2x: "no", highWage15x: "yes" }).result.hwExp).toBe(40);
    expect(score({ ...T2, highWage2x: "no", highWage15x: "no" }).result.hwExp).toBe(20);
    const n = normalizeAnswers(answers({ ...T2, canWorkYears: 0 }));
    expect([n.highWage, n.highWage2x]).toEqual([false, ""]);
  });

  it("drops a second-language test that is not the other official language", () => {
    expect(normalizeAnswers(answers({ ...T1, secondTest: "ielts", secondScores: all(9) })).secondTest).toBe("none");
  });

  it("scores a job offer in a NOC that is not on the high-wage list as 0", () => {
    const e = score({ ...T3, jobOfferNoc: "62020" });
    expect(e.jobOffer).toBe("none");
    expect(e.result.lmi).toBe(0);
    expect(e.jobOfferNoc).toEqual({ code: "62020", entry: undefined });
  });
});

/* ---------------- Language conversion ---------------- */

/** Score ranges per CLB 10, 9, 8, 7, 6, 5, 4, 0–3, copied from the spec (lower ends raised to each test's real minimum). */
const SPEC_BANDS: Record<LangTestId, Record<"s" | "l" | "r" | "w", string[]>> = {
  celpip: {
    s: ["10–12", "9", "8", "7", "6", "5", "4", "M, 0–3"],
    l: ["10–12", "9", "8", "7", "6", "5", "4", "M, 0–3"],
    r: ["10–12", "9", "8", "7", "6", "5", "4", "M, 0–3"],
    w: ["10–12", "9", "8", "7", "6", "5", "4", "M, 0–3"],
  },
  ielts: {
    s: ["7.5–9.0", "7.0", "6.5", "6.0", "5.5", "5.0", "4.0–4.5", "0.0–3.5"],
    l: ["8.5–9.0", "8.0", "7.5", "6.0–7.0", "5.5", "5.0", "4.5", "0.0–4.0"],
    r: ["8.0–9.0", "7.0–7.5", "6.5", "6.0", "5.0–5.5", "4.0–4.5", "3.5", "0.0–3.0"],
    w: ["7.5–9.0", "7.0", "6.5", "6.0", "5.5", "5.0", "4.0–4.5", "0.0–3.5"],
  },
  pte: {
    s: ["89–90", "84–88", "76–83", "68–75", "59–67", "51–58", "42–50", "10–41"],
    l: ["89–90", "82–88", "71–81", "60–70", "50–59", "39–49", "28–38", "10–27"],
    r: ["88–90", "78–87", "69–77", "60–68", "51–59", "42–50", "33–41", "10–32"],
    w: ["90", "88–89", "79–87", "69–78", "60–68", "51–59", "41–50", "10–40"],
  },
  tef: {
    s: ["393–450", "371–392", "349–370", "310–348", "271–309", "226–270", "181–225", "0–180"],
    l: ["316–360", "298–315", "280–297", "249–279", "217–248", "181–216", "145–180", "0–144"],
    r: ["263–300", "248–262", "233–247", "207–232", "181–206", "151–180", "121–150", "0–120"],
    w: ["393–450", "371–392", "349–370", "310–348", "271–309", "226–270", "181–225", "0–180"],
  },
  tcf: {
    s: ["16–20", "14–15", "12–13", "10–11", "7–9", "6", "4–5", "0–3"],
    l: ["549–699", "523–548", "503–522", "458–502", "398–457", "369–397", "331–368", "100–330"],
    r: ["549–699", "524–548", "499–523", "453–498", "406–452", "375–405", "342–374", "100–341"],
    w: ["16–20", "14–15", "12–13", "10–11", "7–9", "6", "4–5", "0–3"],
  },
};

describe("language test → CLB / NCLC", () => {
  const tests = Object.keys(LANG_TESTS) as LangTestId[];

  it.each(tests)("%s bands match the spec conversion table", (t) => {
    for (const { id } of ABILITIES) expect(bandRanges(t, id).map((b) => b.range)).toEqual(SPEC_BANDS[t][id]);
  });

  it.each(tests)("%s: every score the test issues maps to exactly one CLB, never rising as the score falls", (t) => {
    const test = LANG_TESTS[t];
    for (const { id } of ABILITIES) {
      const { min, max } = test.abilities[id];
      let prev = Infinity;
      for (let n = max; n >= min - 1e-9; n -= test.step) {
        const p = parseScore(t, id, test.step === 0.5 ? n.toFixed(1) : String(Math.round(n)));
        expect(p.ok).toBe(true);
        if (p.ok) {
          expect(p.clb).toBeLessThanOrEqual(prev);
          prev = p.clb;
        }
      }
    }
  });

  it("converts boundary scores", () => {
    const clb = (t: LangTestId, a: "s" | "l" | "r" | "w", v: string) => {
      const p = parseScore(t, a, v);
      return p.ok ? p.clb : p.error;
    };
    expect([clb("ielts", "l", "7.0"), clb("ielts", "l", "7.5"), clb("ielts", "r", "3.5"), clb("ielts", "r", "3")]).toEqual([7, 8, 4, 3]);
    expect([clb("pte", "w", "90"), clb("pte", "w", "89"), clb("tcf", "r", "524"), clb("tcf", "r", "523")]).toEqual([10, 9, 9, 8]);
    expect([clb("celpip", "s", "12"), clb("celpip", "s", "M"), clb("celpip", "s", "m"), clb("tef", "s", "450")]).toEqual([10, 3, 3, 10]);
  });

  it("rejects scores the test cannot issue", () => {
    for (const [t, a, v] of [
      ["ielts", "s", "6.25"],
      ["ielts", "s", "9.5"],
      ["celpip", "s", "13"],
      ["celpip", "s", "8.5"],
      ["pte", "l", "9"],
      ["pte", "l", "91"],
      ["tcf", "l", "99"],
      ["tcf", "s", "21"],
      ["tef", "r", "301"],
      ["ielts", "w", "M"],
      ["tef", "w", "-5"],
      ["tef", "w", "abc"],
      ["tef", "w", ""],
    ] as const) {
      expect(parseScore(t, a, v).ok, `${t} ${a} ${v}`).toBe(false);
    }
  });
});

/* ---------------- High-wage NOC list ---------------- */

describe("high-wage occupation list", () => {
  it("loads the 3 Nov 2026 list: 186 NOCs (31 at 2x, 89 at 1.5x, 66 at 1.3x)", () => {
    const count = (l: string) => HIGH_WAGE_LIST.occupations.filter((o) => o.level === l).length;
    expect(HIGH_WAGE_LIST.effective).toBe("2026-11-03");
    expect(HIGH_WAGE_LIST.occupations).toHaveLength(186);
    expect([count("2x"), count("1.5x"), count("1.3x")]).toEqual([31, 89, 66]);
  });

  it("looks up levels by NOC code", () => {
    expect([nocLevel("31102"), nocLevel("21231"), nocLevel("21234"), nocLevel("62020"), nocLevel(" 20012 ")]).toEqual(["2x", "1.5x", "1.3x", "none", "2x"]);
    expect(findHighWageNoc("21211")?.title).toBe("Data scientists");
  });

  it("searches by code or title", () => {
    expect(searchHighWageNocs("2123").map((o) => o.noc)).toEqual(["21230", "21231", "21232", "21233", "21234"].filter((c) => findHighWageNoc(c)));
    expect(searchHighWageNocs("software")[0].noc).toBe("21231");
  });
});

/* ---------------- Shareable link ---------------- */

describe("shareable link", () => {
  it("round-trips the answers", () => {
    for (const p of [T1, T2, T3, T4, T5, MAX_SPOUSE]) {
      const a = normalizeAnswers(answers(p));
      expect(decodeCrsAnswers(Object.fromEntries(new URLSearchParams(encodeCrsAnswers(a))))).toEqual(a);
    }
    expect(encodeCrsAnswers(DEFAULT_CRS_ANSWERS)).toBe("");
  });

  it("ignores invalid values", () => {
    expect(decodeCrsAnswers({ ms: "Z", cw: "9", t1: "toefl", noc: "abc" })).toEqual(DEFAULT_CRS_ANSWERS);
  });
});
