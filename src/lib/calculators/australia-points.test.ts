import { describe, expect, it } from "vitest";
import {
  AU_OCCUPATIONS,
  auBadges,
  computeAuPoints,
  decodeAuInput,
  DEFAULT_AU_INPUT,
  encodeAuInput,
  findAuOccupation,
  searchAuOccupations,
  type AuInput,
} from "./australia-points";

const profile = (p: Partial<AuInput>) => computeAuPoints({ ...DEFAULT_AU_INPUT, ...p });
const totals = (r: ReturnType<typeof computeAuPoints>) => [r.totals["189"], r.totals["190"], r.totals["491"]];
const passes = (r: ReturnType<typeof computeAuPoints>) => [r.passes["189"], r.passes["190"], r.passes["491"]];

describe("Australia skilled points (build spec test cases)", () => {
  it("1 · 25–32, Superior, overseas 8+, Australia 8+, Bachelor, single → 95 / 100 / 110, experience capped", () => {
    const r = profile({ age: "25-32", english: "superior", overseasEmployment: "8plus", australianEmployment: "8plus", qualification: "bachelor" });
    expect(totals(r)).toEqual([95, 100, 110]);
    expect(passes(r)).toEqual([true, true, true]);
    expect(r.employment).toEqual({ raw: 35, counted: 20, capped: true });
    const exp = r.factors.filter((f) => f.key === "overseasEmployment" || f.key === "australianEmployment");
    expect(exp.reduce((s, f) => s + f.points, 0)).toBe(20);
    expect(exp.every((f) => f.note === "Capped at 20 combined")).toBe(true);
  });

  it("2 · 33–39, Competent, overseas 3–4, Bachelor, partner with neither → 45 / 50 / 60, fail all", () => {
    const r = profile({ age: "33-39", overseasEmployment: "3-4", qualification: "bachelor", partner: "unskilled_partner" });
    expect(totals(r)).toEqual([45, 50, 60]);
    expect(passes(r)).toEqual([false, false, false]);
  });

  it("3 · 40–44, Proficient, overseas 5–7, Bachelor, partner competent English → 55 / 60 / 70, pass 491 only", () => {
    const r = profile({ age: "40-44", english: "proficient", overseasEmployment: "5-7", qualification: "bachelor", partner: "partner_english" });
    expect(totals(r)).toEqual([55, 60, 70]);
    expect(passes(r)).toEqual([false, false, true]);
  });

  it("4 · 18–24, Proficient, Australia 1–2, Bachelor, Aus + regional study, Prof Year, NAATI, single → 85 / 90 / 100", () => {
    const r = profile({
      age: "18-24",
      english: "proficient",
      australianEmployment: "1-2",
      qualification: "bachelor",
      australianStudy: true,
      regionalStudy: true,
      professionalYear: true,
      naati: true,
    });
    expect(totals(r)).toEqual([85, 90, 100]);
    expect(passes(r)).toEqual([true, true, true]);
  });

  it("5 · 25–32, Proficient, overseas 3–4, Bachelor, single → 70 / 75 / 85", () => {
    const r = profile({ english: "proficient", overseasEmployment: "3-4", qualification: "bachelor" });
    expect(totals(r)).toEqual([70, 75, 85]);
    expect(passes(r)).toEqual([true, true, true]);
  });

  it("6 · 45 or over → not eligible, no pass", () => {
    const r = profile({ age: "45plus", english: "superior", qualification: "doctorate" });
    expect(r.eligible).toBe(false);
    expect(passes(r)).toEqual([false, false, false]);
  });
});

describe("Australia skilled points rules", () => {
  it("regional study counts only with the Australian study requirement, and warns otherwise", () => {
    const r = profile({ regionalStudy: true });
    expect(r.factors.find((f) => f.key === "regionalStudy")?.points).toBe(0);
    expect(r.warnings.length).toBe(1);
  });

  it("warns when specialist study is selected below a Bachelor", () => {
    expect(profile({ specialistStudy: true, qualification: "diploma" }).warnings).toHaveLength(1);
    expect(profile({ specialistStudy: true, qualification: "doctorate" }).warnings).toHaveLength(0);
  });

  it("partner tile reads Single when single", () => {
    expect(profile({}).factors.find((f) => f.key === "partner")?.label).toBe("Single");
    expect(profile({ partner: "partner_english" }).factors.find((f) => f.key === "partner")?.label).toBe("Partner");
  });

  it("badges follow the occupation's list", () => {
    expect(auBadges("261313")).toEqual(["189", "190", "491", "491F"]);
    expect(auBadges("141111")).toEqual(["190", "491"]);
    expect(auBadges("211111")).toEqual([]);
    expect(auBadges("351311")).toEqual(["189", "190", "491", "491F"]);
    expect(auBadges("221111")).toEqual(["189", "190", "491", "491F"]);
  });

  it("loads the full Home Affairs occupation database", () => {
    expect(AU_OCCUPATIONS).toHaveLength(714);
    const count = (v: string) => AU_OCCUPATIONS.filter((o) => o.visas.includes(v as never)).length;
    expect([count("189"), count("190"), count("491"), count("491F")]).toEqual([212, 427, 504, 212]);
    expect(new Set(AU_OCCUPATIONS.map((o) => o.id)).size).toBe(714);
    expect(findAuOccupation("261313")).toMatchObject({ title: "Software Engineer", lists: ["MLTSSL"], authority: "ACS" });
  });

  it("keeps a 2022-only occupation apart from the 2013 occupation with the same code", () => {
    expect(findAuOccupation("421111")?.title).toBe("Child Care Worker (group leaders only)");
    expect(findAuOccupation("421111-2022")).toMatchObject({ title: "Child Care Worker", code: "421111", visas: [] });
  });

  it("searches by code or title, best matches first", () => {
    expect(searchAuOccupations("2613")[0].code.startsWith("2613")).toBe(true);
    expect(searchAuOccupations("software").map((o) => o.title)).toContain("Software Engineer");
    expect(searchAuOccupations("engineer").every((o) => o.title.toLowerCase().includes("engineer"))).toBe(true);
    expect(searchAuOccupations("zzzz")).toEqual([]);
  });

  it("a shared link reopens the same answers", () => {
    const input: AuInput = {
      ...DEFAULT_AU_INPUT,
      occupation: "261313",
      location: "onshore",
      state: "VIC",
      salary: 100000,
      age: "33-39",
      english: "superior",
      australianStudy: true,
      partner: "partner_pr_citizen",
    };
    const params = Object.fromEntries(new URLSearchParams(encodeAuInput(input)));
    expect(decodeAuInput(params)).toEqual(input);
    expect(encodeAuInput(DEFAULT_AU_INPUT)).toBe("");
    expect(decodeAuInput({ age: "99", st: "XX", occ: "abc" })).toEqual(DEFAULT_AU_INPUT);
  });
});
