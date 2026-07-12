import { PageHeader } from "@/components/layout/shell";
import { PortfolioBoard } from "@/features/portfolio/portfolio-board";

export const metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Portfolio"
        subtitle="Your watchlists as a virtual book — track valuation, momentum and concentration across pinned assets and protocols."
      />
      <PortfolioBoard />
    </div>
  );
}
