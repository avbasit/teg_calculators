import { Suspense } from "react";
import type { Metadata } from "next";
import { AustraliaPointsCalculator } from "@/components/calculator/australia-points-calculator";
import { decodeAuInput } from "@/lib/calculators/australia-points";

export const metadata: Metadata = {
  title: "Australia",
  description: "Australia skilled points calculator for subclasses 189, 190 and 491.",
};

/** Reads a shared link (?age=…&en=…) back into the calculator. */
async function SharedProfile({ searchParams }: { searchParams: PageProps<"/calculators/australia">["searchParams"] }) {
  return <AustraliaPointsCalculator initial={decodeAuInput(await searchParams)} />;
}

export default function Page(props: PageProps<"/calculators/australia">) {
  return (
    <Suspense fallback={<AustraliaPointsCalculator />}>
      <SharedProfile searchParams={props.searchParams} />
    </Suspense>
  );
}
