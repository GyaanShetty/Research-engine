import { PageHeader } from "@/components/layout/shell";
import { PROTOCOLS } from "@/data/seed";
import { getProtocolTvls } from "@/server/datasources/defillama";
import { assessAll } from "@/server/risk";
import { ProtocolTable } from "@/features/protocols/protocol-table";

export const revalidate = 300;
export const metadata = { title: "Protocol Explorer" };

export default async function ProtocolsPage() {
  const [tvls, risks] = await Promise.all([getProtocolTvls(), Promise.resolve(assessAll())]);

  const rows = PROTOCOLS.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    chains: p.chains.length,
    tvlUsd: tvls[p.slug] ?? p.tvlUsd,
    borrowedUsd: p.borrowedUsd,
    revenue30dUsd: p.revenue30dUsd,
    supplyApy: p.avgSupplyApy,
    tvlChange30d: p.tvlChange30d,
    risk: risks.find((r) => r.protocolSlug === p.slug)!,
  })).sort((a, b) => b.tvlUsd - a.tvlUsd);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Protocol Explorer"
        subtitle="TVL, revenue, yield and Sentinel risk grades across tracked protocols. Click any row for the full dossier."
      />
      <ProtocolTable rows={rows} />
    </div>
  );
}
