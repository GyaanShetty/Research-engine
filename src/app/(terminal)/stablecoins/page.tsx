import { PageHeader } from "@/components/layout/shell";
import { Card, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { STABLECOINS } from "@/data/seed";
import { getStablecoinSupplySeries } from "@/server/datasources/defillama";
import { fmtUsd } from "@/lib/format";
import { StablecoinSupplyChart } from "@/features/stablecoins/supply-chart";
import { PegMonitor } from "@/features/stablecoins/peg-monitor";

export const revalidate = 300;
export const metadata = { title: "Stablecoins" };

export default async function StablecoinsPage() {
  const supplySeries = await getStablecoinSupplySeries(120);
  const total = STABLECOINS.reduce((a, s) => a + s.supplyUsd, 0);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Stablecoins"
        subtitle={`${fmtUsd(total)} tracked supply across ${STABLECOINS.length} issuers. Peg monitor flags deviations beyond ±20bps.`}
      />

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StablecoinSupplyChart data={supplySeries} />
        </div>
        <PegMonitor coins={STABLECOINS} />
      </div>

      <Card className="mt-5">
        <CardHeader title="Issuer breakdown" subtitle="Supply, mechanism and chain coverage" />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] tracking-wide text-ink-3 uppercase">
                <th className="border-b border-line pb-2 pr-4">Asset</th>
                <th className="border-b border-line pb-2 pr-4">Issuer</th>
                <th className="border-b border-line pb-2 pr-4">Mechanism</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Supply</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Share</th>
                <th className="border-b border-line pb-2 pr-4 text-right">Price</th>
                <th className="border-b border-line pb-2">Chains</th>
              </tr>
            </thead>
            <tbody>
              {STABLECOINS.map((s) => (
                <tr key={s.symbol} className="border-b border-line/60 last:border-0 hover:bg-white/[0.03]">
                  <td className="py-3 pr-4 font-medium">{s.symbol}</td>
                  <td className="py-3 pr-4 text-ink-2">{s.issuer}</td>
                  <td className="py-3 pr-4">
                    <Badge
                      tone={
                        s.mechanism === "Fiat-backed"
                          ? "neutral"
                          : s.mechanism === "Crypto-backed"
                            ? "accent"
                            : "warning"
                      }
                    >
                      {s.mechanism}
                    </Badge>
                  </td>
                  <td className="tabular py-3 pr-4 text-right">{fmtUsd(s.supplyUsd)}</td>
                  <td className="tabular py-3 pr-4 text-right text-ink-2">
                    {((s.supplyUsd / total) * 100).toFixed(1)}%
                  </td>
                  <td className="tabular py-3 pr-4 text-right">{s.price.toFixed(4)}</td>
                  <td className="py-3 text-xs text-ink-3">{s.chains.join(" · ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
