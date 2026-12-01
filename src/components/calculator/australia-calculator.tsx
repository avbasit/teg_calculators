"use client";

import { useState } from "react";
import { DEFAULT_AU_INPUT, encodeAuInput, type AuInput } from "@/lib/calculators/australia-points";
import { AU_COST_DESCRIPTION, AustraliaCostCalculator } from "./australia-cost-calculator";
import { AustraliaPointsCalculator } from "./australia-points-calculator";
import { ProgrammeCard, type ProgrammeOption } from "./shell";

/** Australia calculators. Add new ones here; the switch grows with them. */
type AuTool = "cost" | "points";

const TOOLS: ProgrammeOption<AuTool>[] = [
  { value: "cost", label: "Cost calculator", sub: "General Skilled Migration payment schedule", description: AU_COST_DESCRIPTION },
  {
    value: "points",
    label: "Points calculator",
    sub: "Skilled points test · 189, 190, 491",
    description: <>Scores the client against the Home Affairs points table and shows the 189, 190 and 491 totals against the 65-point pass mark.</>,
  },
];

export function AustraliaCalculator({ initial = DEFAULT_AU_INPUT }: { initial?: AuInput }) {
  // A link that carries points answers opens straight on the points calculator.
  const [tool, setTool] = useState<AuTool>(encodeAuInput(initial) ? "points" : "cost");
  const card = <ProgrammeCard id="au-tool" title="Calculator" value={tool} onChange={setTool} options={TOOLS} />;

  switch (tool) {
    case "cost":
      return <AustraliaCostCalculator programme={card} />;
    case "points":
      return <AustraliaPointsCalculator initial={initial} programme={card} />;
  }
}
