"""Generate src/lib/calculators/australia-occupations.ts from the Home Affairs occupation workbook.

Usage (from the repo root, needs openpyxl):
    python scripts/generate-au-occupations.py "ExcelSheets/Australia_Skilled_Occupations_Database.xlsx" src/lib/calculators/australia-occupations.ts
"""
import json
import sys

import openpyxl

src, out = sys.argv[1], sys.argv[2]
wb = openpyxl.load_workbook(src, data_only=True)
ws = wb["Occupation Database"]
rows = list(ws.iter_rows(min_row=2, values_only=True))

entries = []
seen = set()
for r in rows:
    title, c2013, c2022 = r[0], r[1], r[2]
    if not title:
        continue
    # A few 2022-only occupations list two codes ("139916 / 139914"); the first is used.
    code = c2013 or (c2022 or "").split("/")[0].strip()
    assert isinstance(code, str) and len(code) == 6 and code.isdigit(), (title, code)
    key = code if c2013 else f"{code}-2022"
    assert key not in seen, ("duplicate", key, title)
    seen.add(key)
    lists = "".join(k for k, col in (("M", 4), ("S", 5), ("R", 6)) if r[col] == "Yes")
    visas = []
    if r[7] == "Yes":
        visas.append("189")
    if r[8] == "Yes":
        visas.append("190")
    v491 = r[9] or "No"
    if v491.startswith("Yes"):
        visas.append("491")
        if "Family" in v491:
            visas.append("491F")
    elif v491 != "No":
        raise ValueError((title, v491))
    authority = r[13] if r[13] and r[13] != "—" else ""
    note = r[17] or ""
    if not c2013:
        note = note or "New ANZSCO 2022 occupation – employer-sponsored visas only."
    entries.append([key, title, lists, authority, " ".join(visas), note])

legacy = wb["Legacy RSMS exclusions"]
for r in legacy.iter_rows(min_row=2, values_only=True):
    if not r[0]:
        continue
    code = r[1]
    assert code not in seen, ("legacy duplicate", code)
    seen.add(code)
    entries.append([code, r[0], "", "", "", "Legacy exclusion (former subclass 187). No current visa eligibility and no assessing authority."])

entries.sort(key=lambda e: e[1].lower())

# Repeated notes are stored once and referenced by index.
notes = sorted({e[5] for e in entries if e[5]})
note_idx = {n: i for i, n in enumerate(notes)}

lines = []
for key, title, lists, authority, visas, note in entries:
    row = [key, title, lists, authority, visas]
    if note:
        row.append(note_idx[note])
    lines.append("  " + json.dumps(row, ensure_ascii=False) + ",")

counts = {k: sum(1 for e in entries if k in e[4].split()) for k in ("189", "190", "491", "491F")}
header = f'''import type {{ AuBadge, AuOccupation, AuOccupationList }} from "./australia-points";

/**
 * GENERATED from "Australia_Skilled_Occupations_Database.xlsx" (Home Affairs skilled occupation list,
 * page last updated 6 August 2025, extracted 1 December 2026) — do not edit by hand.
 * When Home Affairs updates the lists, update the workbook and rerun scripts/generate-au-occupations.py.
 *
 * {len(entries)} entries: {len(rows)} occupations + legacy exclusions.
 * Eligible: 189 = {counts["189"]}, 190 = {counts["190"]}, 491 = {counts["491"]}, 491 Family = {counts["491F"]}.
 * Visa eligibility is taken from the visas Home Affairs attaches to each occupation, not inferred from the list.
 * Occupations without an ANZSCO 2013 code (new 2022 occupations, CSOL only) use their ANZSCO 2022 code; their id\n * ends in "-2022" because some 2022 codes match a different occupation's 2013 code.
 *
 * Row: [id, title, lists (M = MLTSSL, S = STSOL, R = ROL), assessing authority, visas, note index?]
 */
const NOTES = {json.dumps(notes, ensure_ascii=False, indent=2)};

const ROWS: [string, string, string, string, string, number?][] = [
'''
footer = '''];

const LIST_KEYS: Record<string, AuOccupationList> = { M: "MLTSSL", S: "STSOL", R: "ROL" };

export const AU_OCCUPATIONS: AuOccupation[] = ROWS.map(([id, title, lists, authority, visas, note]) => ({
  id,
  code: id.slice(0, 6),
  title,
  lists: [...lists].map((k) => LIST_KEYS[k]),
  authority: authority || undefined,
  visas: (visas ? visas.split(" ") : []) as AuBadge[],
  note: note === undefined ? undefined : NOTES[note],
}));
'''
with open(out, "w", encoding="utf-8", newline="\n") as f:
    f.write(header + "\n".join(lines) + "\n" + footer)
print(len(entries), counts, "notes:", len(notes))
