"use client";

import { useState } from "react";
import { PT_GV_DESCRIPTION, PortugalGvCalculator } from "./portugal-gv-calculator";
import { PT_VISA_DESCRIPTION, PortugalVisaCalculator } from "./portugal-visa-calculator";
import { ProgrammeCard, type ProgrammeOption } from "./shell";

/** Portugal programmes: the Golden Visa (with its investment options) and the D2 / D7 / D8 residence visas. */
type PortugalProgramme = "golden-visa" | "residence-visas";

const PROGRAMMES: ProgrammeOption<PortugalProgramme>[] = [
  { value: "golden-visa", label: "Golden Visa", sub: "Fund, donation or job creation", description: PT_GV_DESCRIPTION },
  { value: "residence-visas", label: "Residence Visas", sub: "D2 · D7 · D8", description: PT_VISA_DESCRIPTION },
];

export function PortugalCalculator() {
  const [programme, setProgramme] = useState<PortugalProgramme>("golden-visa");
  const card = <ProgrammeCard id="pt-programme" value={programme} onChange={setProgramme} options={PROGRAMMES} />;

  switch (programme) {
    case "golden-visa":
      return <PortugalGvCalculator programme={card} />;
    case "residence-visas":
      return <PortugalVisaCalculator programme={card} />;
  }
}
