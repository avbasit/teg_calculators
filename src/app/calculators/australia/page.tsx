import { Suspense } from "react";
import type { Metadata } from "next";
import { AustraliaCalculator } from "@/components/calculator/australia-calculator";
import { decodeAuInput } from "@/lib/calculators/australia-points";

export const metadata: Metadata = {
  title: "Australia",
  description: "Australia General Skilled Migration cost calculator and skilled points calculator for subclasses 189, 190 and 491.",
};

/** A link carrying points answers (?age=…&en=…) reopens the points calculator with them. */
async function WithLinkAnswers({ searchParams }: { searchParams: PageProps<"/calculators/australia">["searchParams"] }) {
  return <AustraliaCalculator initial={decodeAuInput(await searchParams)} />;
}

export default function Page(props: PageProps<"/calculators/australia">) {
  return (
    <Suspense fallback={<AustraliaCalculator />}>
      <WithLinkAnswers searchParams={props.searchParams} />
    </Suspense>
  );
}
