import { PageHeader } from "@/components/layout/shell";
import { LendingComparator } from "@/features/lending/lending-comparator";

export const metadata = { title: "Lending Markets" };

export default function LendingPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Lending Analyzer"
        subtitle="Cross-venue comparison of rates, collateral factors and utilization — Aave, Morpho, Compound, Spark and Sky."
      />
      <LendingComparator />
    </div>
  );
}
