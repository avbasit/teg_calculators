import type { Metadata } from "next";
import { UaeAccountingCalculator } from "@/components/calculator/uae-accounting-calculator";

export const metadata: Metadata = {
  title: "UAE Accounting & Financial Services",
  description: "Quotation calculator for UAE accounting, bookkeeping, VAT, corporate tax, audit, TRC and AML services.",
};

export default function Page() {
  return <UaeAccountingCalculator />;
}
