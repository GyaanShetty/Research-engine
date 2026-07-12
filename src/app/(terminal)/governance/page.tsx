import { PageHeader } from "@/components/layout/shell";
import { GovernanceBoard } from "@/features/governance/governance-board";

export const metadata = { title: "Governance" };

export default function GovernancePage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Governance"
        subtitle="Aggregated proposals across Snapshot, Tally and on-chain Governors, with whale voting weight and impact calls."
      />
      <GovernanceBoard />
    </div>
  );
}
