import { Suspense } from "react";
import { PageHeader } from "@/components/layout/shell";
import { WalletExplorer } from "@/features/wallets/wallet-explorer";

export const metadata = { title: "Wallet Intelligence" };

export default function WalletsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Wallet Intelligence"
        subtitle="Paste any EVM address for a behavioral portrait: holdings, protocol usage, yield, risk posture and bridge history."
      />
      <Suspense>
        <WalletExplorer />
      </Suspense>
    </div>
  );
}
