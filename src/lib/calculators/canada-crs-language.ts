/**
 * Language test score → CLB / NCLC conversion for the CRS calculator.
 *
 * Bands come from the conversion tables in the CRS build spec (rules effective 3 Nov 2026). Each list
 * holds the lowest score for CLB 10, 9, 8, 7, 6, 5 and 4; anything lower is CLB 3 or less (band A),
 * which scores the same as CLB 0–3. Accepted ranges are the scores each test actually issues.
 */
import type { OfficialLanguage } from "./canada-crs";

export type LangTestId = "celpip" | "ielts" | "pte" | "tef" | "tcf";
export type Ability = "s" | "l" | "r" | "w";
export const ABILITIES: { id: Ability; label: string }[] = [
  { id: "s", label: "Speaking" },
  { id: "l", label: "Listening" },
  { id: "r", label: "Reading" },
  { id: "w", label: "Writing" },
];

/** CLB level used for band A (CLB 0–3). Points depend only on the band, so 3 stands for all of them. */
export const CLB_BAND_A = 3;

interface AbilityScale {
  min: number;
  max: number;
  /** Lowest score for CLB 10, 9, 8, 7, 6, 5, 4. */
  bands: readonly [number, number, number, number, number, number, number];
}

export interface LangTest {
  id: LangTestId;
  /** Code the official calculator uses for this test. */
  officialCode: "A" | "B" | "C" | "D" | "E";
  label: string;
  full: string;
  lang: OfficialLanguage;
  /** Allowed increment between scores. */
  step: number;
  /** CELPIP reports "M" (minimal proficiency) as well as numbers. */
  allowsM?: boolean;
  abilities: Record<Ability, AbilityScale>;
}

const CELPIP_SCALE: AbilityScale = { min: 0, max: 12, bands: [10, 9, 8, 7, 6, 5, 4] };

export const LANG_TESTS: Record<LangTestId, LangTest> = {
  celpip: {
    id: "celpip",
    officialCode: "A",
    label: "CELPIP-G",
    full: "CELPIP-General",
    lang: "en",
    step: 1,
    allowsM: true,
    abilities: {
      s: CELPIP_SCALE,
      l: CELPIP_SCALE,
      r: CELPIP_SCALE,
      w: CELPIP_SCALE,
    },
  },
  ielts: {
    id: "ielts",
    officialCode: "B",
    label: "IELTS",
    full: "IELTS General Training",
    lang: "en",
    step: 0.5,
    abilities: {
      s: { min: 0, max: 9, bands: [7.5, 7, 6.5, 6, 5.5, 5, 4] },
      l: { min: 0, max: 9, bands: [8.5, 8, 7.5, 6, 5.5, 5, 4.5] },
      r: { min: 0, max: 9, bands: [8, 7, 6.5, 6, 5, 4, 3.5] },
      w: { min: 0, max: 9, bands: [7.5, 7, 6.5, 6, 5.5, 5, 4] },
    },
  },
  pte: {
    id: "pte",
    officialCode: "E",
    label: "PTE Core",
    full: "PTE Core",
    lang: "en",
    step: 1,
    abilities: {
      s: { min: 10, max: 90, bands: [89, 84, 76, 68, 59, 51, 42] },
      l: { min: 10, max: 90, bands: [89, 82, 71, 60, 50, 39, 28] },
      r: { min: 10, max: 90, bands: [88, 78, 69, 60, 51, 42, 33] },
      w: { min: 10, max: 90, bands: [90, 88, 79, 69, 60, 51, 41] },
    },
  },
  tef: {
    id: "tef",
    officialCode: "C",
    label: "TEF Canada",
    full: "TEF Canada",
    lang: "fr",
    step: 1,
    abilities: {
      s: { min: 0, max: 450, bands: [393, 371, 349, 310, 271, 226, 181] },
      l: { min: 0, max: 360, bands: [316, 298, 280, 249, 217, 181, 145] },
      r: { min: 0, max: 300, bands: [263, 248, 233, 207, 181, 151, 121] },
      w: { min: 0, max: 450, bands: [393, 371, 349, 310, 271, 226, 181] },
    },
  },
  tcf: {
    id: "tcf",
    officialCode: "D",
    label: "TCF Canada",
    full: "TCF Canada",
    lang: "fr",
    step: 1,
    abilities: {
      s: { min: 0, max: 20, bands: [16, 14, 12, 10, 7, 6, 4] },
      l: { min: 100, max: 699, bands: [549, 523, 503, 458, 398, 369, 331] },
      r: { min: 100, max: 699, bands: [549, 524, 499, 453, 406, 375, 342] },
      w: { min: 0, max: 20, bands: [16, 14, 12, 10, 7, 6, 4] },
    },
  },
};

export const ENGLISH_TESTS: LangTestId[] = ["celpip", "ielts", "pte"];
export const FRENCH_TESTS: LangTestId[] = ["tef", "tcf"];

/** The second official language must be the other language: French after an English test and vice versa. */
export function secondTestOptions(first: LangTestId): LangTestId[] {
  return LANG_TESTS[first].lang === "en" ? FRENCH_TESTS : ENGLISH_TESTS;
}

/** "CLB" for English tests, "NCLC" for French. */
export const levelName = (test: LangTestId) => (LANG_TESTS[test].lang === "fr" ? "NCLC" : "CLB");

/** CLB 10 for scores at or above the top band, down to CLB_BAND_A below CLB 4. */
export function scoreToClb(test: LangTestId, ability: Ability, score: number): number {
  const bands = LANG_TESTS[test].abilities[ability].bands;
  const i = bands.findIndex((min) => score >= min);
  return i === -1 ? CLB_BAND_A : 10 - i;
}

export type ParsedScore = { ok: true; score: number; clb: number } | { ok: false; error: string };

/** Validates a typed score against what the test can issue, then converts it to CLB / NCLC. */
export function parseScore(test: LangTestId, ability: Ability, raw: string): ParsedScore {
  const t = LANG_TESTS[test];
  const scale = t.abilities[ability];
  const v = raw.trim();
  if (!v) return { ok: false, error: "Enter a score" };
  if (t.allowsM && v.toUpperCase() === "M") return { ok: true, score: 0, clb: CLB_BAND_A };
  if (!/^\d+(\.\d+)?$/.test(v)) return { ok: false, error: t.allowsM ? `Enter ${scale.min}–${scale.max} or M` : `Enter a number from ${scale.min} to ${scale.max}` };
  const n = Number(v);
  if (n < scale.min || n > scale.max) return { ok: false, error: `${t.label} ${abilityLabel(ability).toLowerCase()} scores run from ${scale.min} to ${scale.max}` };
  // Compare in whole steps so 6.5 / 0.5 is exact.
  if (Math.abs(n / t.step - Math.round(n / t.step)) > 1e-9) {
    return { ok: false, error: t.step === 0.5 ? `${t.label} scores go in half bands (e.g. 6.0 or 6.5)` : `${t.label} scores are whole numbers` };
  }
  return { ok: true, score: n, clb: scoreToClb(test, ability, n) };
}

export const abilityLabel = (a: Ability) => ABILITIES.find((x) => x.id === a)!.label;

/** Text for a CLB value, e.g. "CLB 9", "CLB 10+", "NCLC 0–3". */
export function clbLabel(clb: number, test: LangTestId | "en" | "fr" = "en"): string {
  const name = test === "fr" || (test !== "en" && LANG_TESTS[test].lang === "fr") ? "NCLC" : "CLB";
  if (clb >= 10) return `${name} 10+`;
  if (clb <= CLB_BAND_A) return `${name} 0–3`;
  return `${name} ${clb}`;
}

/** Score range for each CLB band, for the help table, e.g. "7.0–7.5". */
export function bandRanges(test: LangTestId, ability: Ability): { clb: number; range: string }[] {
  const t = LANG_TESTS[test];
  const { min, max, bands } = t.abilities[ability];
  const fmt = (n: number) => (t.step === 0.5 ? n.toFixed(1) : String(n));
  const rows: { clb: number; range: string }[] = [];
  let upper = max;
  bands.forEach((lo, i) => {
    rows.push({ clb: 10 - i, range: lo === upper ? fmt(lo) : `${fmt(lo)}–${fmt(upper)}` });
    upper = lo - t.step;
  });
  rows.push({ clb: CLB_BAND_A, range: `${t.allowsM ? "M, " : ""}${fmt(min)}–${fmt(upper)}` });
  return rows;
}
