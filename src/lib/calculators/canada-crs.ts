/**
 * Canada — Express Entry Comprehensive Ranking System (CRS), rules effective 3 Nov 2026.
 *
 * A direct TypeScript port of docs/crs/crs.js, the verified reference implementation of IRCC's
 * official calculator script. Points values and rules are unchanged; only types were added.
 * canada-crs.test.ts runs both versions on random profiles to prove they still agree.
 *
 * The form (questions, show/hide rules, test-score conversion) lives in canada-crs-form.ts.
 */

export const CRS_RULES_EFFECTIVE = "3 Nov 2026";
export const CRS_MAX_TOTAL = 1270;

export type EduCode = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
export type HighWageLevel = "none" | "2x" | "1.5x" | "1.3x";
export type CanadianEdu = "none" | "1-2yr" | "3yr+";
export type OfficialLanguage = "en" | "fr";

/** CLB / NCLC level per ability. */
export interface Clb4 {
  s: number;
  l: number;
  r: number;
  w: number;
}
export interface LangResult extends Clb4 {
  lang: OfficialLanguage;
}

export interface CrsProfile {
  /** Married or common-law AND partner not a Canadian citizen/PR AND partner accompanying. */
  withSpouse: boolean;
  age: number;
  edu: EduCode;
  canadianEdu: CanadianEdu;
  first: LangResult;
  second: LangResult | null;
  /** 0..5 (5 = 5 or more). */
  canWorkYears: number;
  highWageExp: HighWageLevel;
  /** 0..3 (3 = 3 or more). */
  foreignWorkYears: number;
  certQual: boolean;
  jobOffer: HighWageLevel;
  pnp: boolean;
  sibling: boolean;
  spouse?: { edu: EduCode; canWorkYears: number; lang: Clb4 | null };
}

/* ---------------- Tables (verbatim from crs.js) ---------------- */

// Age: [withSpouse, single]
export const AGE: Record<number, [number, number]> = {
  17: [0, 0], 18: [90, 99], 19: [95, 105], 20: [100, 110], 21: [100, 110], 22: [100, 110], 23: [100, 110], 24: [100, 110],
  25: [100, 110], 26: [100, 110], 27: [100, 110], 28: [100, 110], 29: [100, 110], 30: [95, 105], 31: [90, 99], 32: [85, 94],
  33: [80, 88], 34: [75, 83], 35: [70, 77], 36: [65, 72], 37: [60, 66], 38: [55, 61], 39: [50, 55], 40: [45, 50], 41: [35, 39],
  42: [25, 28], 43: [15, 17], 44: [5, 6], 45: [0, 0],
};
export function agePoints(age: number, ws: boolean): number {
  const a = Math.min(Math.max(age, 17), 45);
  return AGE[a][ws ? 0 : 1];
}

// Education codes A..H: [withSpouse, single, spousePts]
export const EDU: Record<EduCode, [number, number, number]> = {
  A: [0, 0, 0], B: [28, 30, 2], C: [84, 90, 6], D: [91, 98, 7], E: [112, 120, 8], F: [119, 128, 9], G: [126, 135, 10], H: [140, 150, 10],
};

// Per-ability points by CLB
export function firstLangPts(clb: number, ws: boolean): number {
  if (clb >= 10) return ws ? 32 : 34;
  if (clb === 9) return ws ? 29 : 31;
  if (clb === 8) return ws ? 22 : 23;
  if (clb === 7) return ws ? 16 : 17;
  if (clb === 6) return ws ? 8 : 9;
  if (clb === 5) return 6;
  if (clb === 4) return 6;
  return 0;
}
export function secondLangPts(clb: number): number {
  if (clb >= 9) return 6;
  if (clb >= 7) return 3;
  if (clb >= 5) return 1;
  return 0;
}
export function spouseLangPts(clb: number): number {
  if (clb >= 9) return 5;
  if (clb >= 7) return 3;
  if (clb >= 5) return 1;
  return 0;
}

export const CAN_WORK = { withSpouse: [0, 35, 46, 56, 63, 70], single: [0, 40, 53, 64, 72, 80] }; // index = years 0..5+
export const SPOUSE_CAN_WORK = [0, 5, 7, 8, 9, 10];
export const HIGH_WAGE_EXP_POINTS: Record<HighWageLevel, number> = { none: 0, "2x": 70, "1.5x": 40, "1.3x": 20 };
export const JOB_OFFER_POINTS: Record<HighWageLevel, number> = { none: 0, "2x": 100, "1.5x": 70, "1.3x": 50 };
export const CANADIAN_EDU_POINTS: Record<CanadianEdu, number> = { none: 0, "1-2yr": 15, "3yr+": 30 };

/* ---------------- Scoring (verbatim logic from crs.js) ---------------- */

export interface CrsResult {
  total: number;
  core: number;
  age: number;
  edu: number;
  lang1: number;
  lang2: number;
  lmi: number;
  workLen: number;
  hwExp: number;
  jobOffer: number;
  spouse: number;
  sp: { edu?: number; work?: number; lang?: number };
  skill: number;
  eduT: number;
  eA: number;
  eB: number;
  fwT: number;
  fA: number;
  fB: number;
  cert: number;
  additional: number;
  study: number;
  pnp: number;
  sib: number;
  french: number;
}

const four = (c: Clb4) => [c.s, c.l, c.r, c.w];

export function crs(p: CrsProfile): CrsResult {
  const ws = p.withSpouse;
  const f = p.first,
    fc = four(f);
  const age = agePoints(p.age, ws);
  const edu = EDU[p.edu][ws ? 0 : 1];
  const lang1 = fc.reduce((t, c) => t + firstLangPts(c, ws), 0);
  let lang2 = p.second ? four(p.second).reduce((t, c) => t + secondLangPts(c), 0) : 0;
  if (ws) lang2 = Math.min(lang2, 22); // official script caps only with-spouse; single max is 24 by construction
  const cw = Math.min(p.canWorkYears, 5);
  const workLen = (ws ? CAN_WORK.withSpouse : CAN_WORK.single)[cw];
  // high-wage Canadian experience only reachable if canWorkYears >= 1
  const hwExp = cw >= 1 ? HIGH_WAGE_EXP_POINTS[p.highWageExp] || 0 : 0;
  const jo = JOB_OFFER_POINTS[p.jobOffer] || 0;
  const lmi = Math.max(workLen + hwExp, jo);
  const core = age + edu + lang1 + lang2 + lmi;

  let spouse = 0;
  const sp: CrsResult["sp"] = {};
  if (ws && p.spouse) {
    sp.edu = EDU[p.spouse.edu][2];
    sp.work = SPOUSE_CAN_WORK[Math.min(p.spouse.canWorkYears, 5)];
    const L = p.spouse.lang;
    sp.lang = L ? four(L).reduce((t, c) => t + spouseLangPts(c), 0) : 0;
    spouse = sp.edu + sp.work + sp.lang;
  }

  const min = Math.min(...fc);
  const all9 = min >= 9,
    all7 = min >= 7,
    all5 = min >= 5;
  // Education transferability
  const eduTier = ["A", "B"].includes(p.edu) ? 0 : ["C", "D", "E"].includes(p.edu) ? 1 : 2;
  const eA = eduTier === 0 || !all7 ? 0 : all9 ? (eduTier === 2 ? 50 : 25) : eduTier === 2 ? 25 : 13;
  const eB = eduTier === 0 || cw === 0 ? 0 : cw === 1 ? (eduTier === 2 ? 25 : 13) : eduTier === 2 ? 50 : 25;
  const eduT = Math.min(eA + eB, 50);
  // Foreign work transferability
  const fwTier = p.foreignWorkYears === 0 ? 0 : p.foreignWorkYears <= 2 ? 1 : 2;
  const fA = fwTier === 0 || !all7 ? 0 : all9 ? (fwTier === 2 ? 50 : 25) : fwTier === 2 ? 25 : 13;
  const fB = fwTier === 0 || cw === 0 ? 0 : cw === 1 ? (fwTier === 2 ? 25 : 13) : fwTier === 2 ? 50 : 25;
  const fwT = Math.min(fA + fB, 50);
  // Certificate of qualification
  const cert = !p.certQual || !all5 ? 0 : all7 ? 50 : 25;
  const skill = Math.min(eduT + fwT + cert, 100);

  // Additional
  const study = CANADIAN_EDU_POINTS[p.canadianEdu] || 0;
  const pnp = p.pnp ? 600 : 0;
  const sib = p.sibling ? 15 : 0;
  let french = 0;
  const fr = f.lang === "fr" ? fc : p.second && p.second.lang === "fr" ? four(p.second) : null;
  const en = f.lang === "en" ? fc : p.second && p.second.lang === "en" ? four(p.second) : null;
  if (fr && Math.min(...fr) >= 7) french = en && Math.min(...en) >= 5 ? 50 : 25;
  const additional = Math.min(study + pnp + sib + french, 600);

  return {
    total: core + spouse + skill + additional,
    core, age, edu, lang1, lang2, lmi, workLen, hwExp, jobOffer: jo,
    spouse, sp, skill, eduT, eA, eB, fwT, fA, fB, cert, additional, study, pnp, sib, french,
  };
}

/* ---------------- TEG additions (do not affect the score) ---------------- */

export type LmiPath = "experience" | "jobOffer" | "tie" | "none";

/**
 * Which Labour Market Integration path set the LMI score. LMI = max(work + high-wage experience, job offer);
 * the two are never added together.
 */
export function lmiPath(r: Pick<CrsResult, "workLen" | "hwExp" | "jobOffer">): LmiPath {
  const exp = r.workLen + r.hwExp;
  if (exp === 0 && r.jobOffer === 0) return "none";
  if (exp === r.jobOffer) return "tie";
  return exp > r.jobOffer ? "experience" : "jobOffer";
}
