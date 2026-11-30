import type { Metadata } from "next";
import { UsaEb5Calculator } from "@/components/calculator/usa-eb5-calculator";

export const metadata: Metadata = {
  title: "United States EB-5",
  description: "USA EB-5 Immigrant Investor Program payment schedule calculator for TEA / Rural and Non-TEA investments.",
};

export default function Page() {
  return <UsaEb5Calculator />;
}
