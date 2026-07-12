import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { LENDING_MARKETS, PROPOSALS, PROTOCOLS, REPOS, TOKENS, protocolBySlug } from "@/data/seed";
import { getProtocolTvlSeries, getProtocolTvls } from "@/server/datasources/defillama";
import { assessProtocolRisk } from "@/server/risk";
import { fmtApy, fmtPct, fmtUsd } from "@/lib/format";
import { ProtocolTvlChart } from "@/features/protocols/protocol-tvl-chart";
import { RiskBreakdown } from "@/features/protocols/risk-breakdown";
import { CompetitiveMatrix } from "@/features/protocols/competitive-matrix";
import { ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";

export const revalidate = 300;

export function generateStaticParams() {
  return PROTOCOLS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = protocolBySlug(slug);
  return { title: p ? `${p.name} — Protocol` : "Protocol" };
}

export default async function ProtocolDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = protocolBySlug(slug);
  if (!p) notFound();

  const [series, tvls] = await Promise.all([getProtocolTvlSeries(slug, 120), getProtocolTvls()]);
  const liveTvl = tvls[slug] ?? p.tvlUsd;
  const risk = assessProtocolRisk(p);
  const token = TOKENS.find((t) => t.protocolSlug === slug);
  const market = LENDING_MARKETS.find((m) => m.protocolSlug === slug);
  const repo = REPOS.find((r) => r.protocolSlug === slug);
  const proposals = PROPOSALS.filter((g) => g.protocolSlug === slug);
  const weakest = risk.factors.slice().sort((a, b) => a.score - b.score)[0];
  const strongest = risk.factors.slice().sort((a, b) => b.score - a.score)[0];

  const aiSummary = [
    `${p.name} is a ${p.category.toLowerCase()} protocol holding ${fmtUsd(liveTvl)} in TVL across ${p.chains.length} chain${p.chains.length > 1 ? "s" : ""}, generating ${fmtUsd(p.revenue30dUsd)} of protocol revenue over the last 30 days.`,
    `Sentinel grades it ${risk.grade} (${risk.score}/100): its strongest pillar is ${strongest.label.toLowerCase()} (${strongest.score}/100), while ${weakest.label.toLowerCase()} (${weakest.score}/100) is the factor to underwrite most carefully — ${weakest.explanation.split(".")[0].toLowerCase()}.`,
    token
      ? `The ${token.symbol} token trades at an FDV of ${fmtUsd(token.fdvUsd)} (~${(token.fdvUsd / Math.max(p.revenue30dUsd * 12, 1)).toFixed(0)}x annualized revenue); ${token.narrative.toLowerCase()}.`
      : `The protocol currently has no liquid token tracked by the terminal.`,
    repo
      ? `Developer activity ${repo.commits30d >= repo.commitsPrev30d ? "increased" : "decreased"} ${Math.abs(Math.round(((repo.commits30d - repo.commitsPrev30d) / Math.max(repo.commitsPrev30d, 1)) * 100))}% over the past month (${repo.commits30d} commits, ${repo.contributors30d} contributors).`
      : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={p.name}
        subtitle={p.description}
        action={
          <div className="flex items-center gap-2">
            {token && (
              <Link href={`/tokens/${token.slug}`}>
                <Badge tone="accent" className="cursor-pointer text-xs">
                  ${token.symbol} · {fmtUsd(token.priceUsd)}
                </Badge>
              </Link>
            )}
            <a
              href={p.website}
              target="_blank"
              rel="noopener noreferrer"
              className="glass glass-hover ring-focus flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs text-ink-2"
            >
              Website <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        }
      />

      {/* Key metrics */}
      <div className="mb-5 grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
        <Metric label="TVL" value={fmtUsd(liveTvl)} sub={fmtPct(p.tvlChange30d) + " 30d"} />
        <Metric label="Borrowed" value={p.borrowedUsd ? fmtUsd(p.borrowedUsd) : "—"} />
        <Metric label="Collateral" value={p.collateralUsd ? fmtUsd(p.collateralUsd) : "—"} />
        <Metric label="Avg yield" value={fmtApy(p.avgSupplyApy)} />
        <Metric label="Revenue 30d" value={fmtUsd(p.revenue30dUsd)} />
        <Metric label="Treasury" value={fmtUsd(p.treasuryUsd)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* TVL history */}
        <div className="lg:col-span-2">
          <ProtocolTvlChart data={series} name={p.name} />
        </div>

        {/* AI summary */}
        <Card>
          <CardHeader title="AI summary" subtitle="Synthesized from terminal data" />
          <p className="text-sm leading-relaxed text-ink-2">{aiSummary}</p>
          <Link
            href={`/ai?q=${encodeURIComponent(`Generate an investment thesis for ${p.name}`)}`}
            className="mt-4 inline-block text-xs text-accent hover:underline"
          >
            Ask Sentinel for a full thesis →
          </Link>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {/* Risk */}
        <RiskBreakdown risk={risk} />

        <div className="space-y-5">
          {/* Security */}
          <Card>
            <CardHeader title="Security" subtitle={`${p.audits.length} audits · ${p.incidents.length} incidents`} />
            <div className="space-y-2.5">
              {p.audits.map((a) => (
                <div key={a.firm + a.year} className="flex items-center gap-2.5 text-sm">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-good" />
                  <span className="flex-1">{a.firm}</span>
                  <span className="text-xs text-ink-3">{a.scope}</span>
                  <span className="tabular text-xs text-ink-3">{a.year}</span>
                </div>
              ))}
              {p.incidents.map((inc) => (
                <div key={inc.date} className="rounded-lg border border-critical/25 bg-critical/[0.06] p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-critical" />
                    <span className="flex-1 font-medium">{inc.title}</span>
                    <span className="tabular text-xs text-ink-3">{inc.date}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-2">{inc.summary}</p>
                </div>
              ))}
              {p.incidents.length === 0 && (
                <p className="text-xs text-ink-3">No security incidents on record.</p>
              )}
            </div>
          </Card>

          {/* Deployment & integrations */}
          <Card>
            <CardHeader title="Footprint" />
            <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Chains</p>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {p.chains.map((c) => (
                <Badge key={c}>{c}</Badge>
              ))}
            </div>
            <p className="mb-2 text-[11px] font-medium tracking-widest text-ink-3 uppercase">Integrations</p>
            <div className="flex flex-wrap gap-1.5">
              {p.integrations.map((x) => (
                <Badge key={x} tone="neutral">{x}</Badge>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Markets */}
      {market && (
        <Card className="mt-5">
          <CardHeader title="Live markets" subtitle="Rates, collateral factors and utilization" />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] tracking-wide text-ink-3 uppercase">
                  <th className="border-b border-line pb-2 pr-4">Asset</th>
                  <th className="border-b border-line pb-2 pr-4 text-right">Supply APY</th>
                  <th className="border-b border-line pb-2 pr-4 text-right">Borrow APR</th>
                  <th className="border-b border-line pb-2 pr-4 text-right">Max LTV</th>
                  <th className="border-b border-line pb-2 pr-4 text-right">Liq. threshold</th>
                  <th className="border-b border-line pb-2 pr-4 text-right">Utilization</th>
                  <th className="border-b border-line pb-2 text-right">Supplied</th>
                </tr>
              </thead>
              <tbody>
                {market.assets.map((a) => (
                  <tr key={a.symbol} className="border-b border-line/60 last:border-0">
                    <td className="py-2.5 pr-4 font-medium">{a.symbol}</td>
                    <td className="tabular py-2.5 pr-4 text-right text-up">{a.supplyApy ? fmtApy(a.supplyApy) : "—"}</td>
                    <td className="tabular py-2.5 pr-4 text-right">{a.borrowApr ? fmtApy(a.borrowApr) : "—"}</td>
                    <td className="tabular py-2.5 pr-4 text-right text-ink-2">{a.ltv ? `${(a.ltv * 100).toFixed(0)}%` : "—"}</td>
                    <td className="tabular py-2.5 pr-4 text-right text-ink-2">{a.liquidationThreshold ? `${(a.liquidationThreshold * 100).toFixed(1)}%` : "—"}</td>
                    <td className="tabular py-2.5 pr-4 text-right text-ink-2">{`${(a.utilization * 100).toFixed(0)}%`}</td>
                    <td className="tabular py-2.5 text-right">{fmtUsd(a.suppliedUsd)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Governance + competitive */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Governance"
            subtitle={`${p.governance.platform} · ${proposals.length} tracked proposals`}
          />
          <div className="space-y-3">
            {proposals.length ? (
              proposals.map((g) => (
                <Link key={g.id} href="/governance" className="block rounded-lg border border-line p-3 transition-colors hover:border-line-strong">
                  <div className="flex items-center gap-2">
                    <Badge tone={g.status === "active" ? "accent" : g.status === "passed" || g.status === "executed" || g.status === "queued" ? "good" : "critical"}>
                      {g.status}
                    </Badge>
                    <span className="line-clamp-1 flex-1 text-sm">{g.title}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-3">{g.summary}</p>
                </Link>
              ))
            ) : (
              <p className="text-xs text-ink-3">No tracked proposals for this protocol.</p>
            )}
          </div>
        </Card>

        <CompetitiveMatrix currentSlug={p.slug} />
      </div>
    </div>
  );
}

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{label}</p>
      <p className="tabular mt-1 text-lg font-semibold">{value}</p>
      {sub && <p className="tabular mt-0.5 text-xs text-ink-3">{sub}</p>}
    </Card>
  );
}
