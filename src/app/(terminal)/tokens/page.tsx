import { PageHeader } from "@/components/layout/shell";
import { TokenTable } from "@/features/tokens/token-table";

export const metadata = { title: "Token Explorer" };

export default function TokensPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Token Explorer"
        subtitle="Prices, valuation, supply structure and narratives for tracked assets."
      />
      <TokenTable />
    </div>
  );
}
