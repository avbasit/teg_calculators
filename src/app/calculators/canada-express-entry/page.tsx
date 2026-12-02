import { Suspense } from "react";
import type { Metadata } from "next";
import { CanadaCrsCalculator } from "@/components/calculator/canada-crs-calculator";
import { decodeCrsAnswers } from "@/lib/calculators/canada-crs-form";

export const metadata: Metadata = {
  title: "Canada Express Entry",
  description: "Canada Express Entry CRS score and cost calculator, with settlement funds, under the rules effective 3 November 2026.",
};

/** A link carrying CRS answers (?ms=…&age=…) reopens the page with them. */
async function WithLinkAnswers({ searchParams }: { searchParams: PageProps<"/calculators/canada-express-entry">["searchParams"] }) {
  return <CanadaCrsCalculator initial={decodeCrsAnswers(await searchParams)} />;
}

export default function Page(props: PageProps<"/calculators/canada-express-entry">) {
  return (
    <Suspense fallback={<CanadaCrsCalculator />}>
      <WithLinkAnswers searchParams={props.searchParams} />
    </Suspense>
  );
}
