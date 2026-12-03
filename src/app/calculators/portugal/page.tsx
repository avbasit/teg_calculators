import type { Metadata } from "next";
import { PortugalCalculator } from "@/components/calculator/portugal-calculator";

export const metadata: Metadata = {
  title: "Portugal",
  description: "Portugal payment schedule calculators: Golden Visa (investment fund, cultural donation, job creation) and the D2, D7 and D8 residence visas.",
};

export default function Page() {
  return <PortugalCalculator />;
}
