import { notFound } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/layout/shell";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader } from "@/components/ui/card";
import { PROTOCOLS, TOKENS, tokenBySlug } from "@/data/seed";
import { changeColor, fmtDate, fmtNum, fmtPct, fmtUsd, fmtUsdFull } from "@/lib/format";
import { seededSeries, cn } from "@/lib/utils";
import { TokenPriceChart } from "@/features/tokens/token-price-chart";
import { SupplyStructure } from "@/features/tokens/supply-structure";
import { CalendarClock, TrendingDown, TrendingUp } from "lucide-react";

export function generateStaticParams() {
  return TOKENS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = tokenBySlug(slug);
  return { title: t ? `${t.symbol} — Token` : "Token" };
}

export default async function TokenDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = tokenBySlug(slug);
  if (!t) notFound();

  const protocol = PROTOCOLS.find((p) => p.slug === t.protocolSlug);
  const priceSeries = seededSeries({
    id: `price:${t.slug}`,
    points: 180,
    endValue: t.priceUsd,
    drift: t.change7d * 8,
    volatility: 0.035,
  });

  const annualRevenue = protocol ? protocol.revenue30dUsd * 12 : 0;
  const fdvOverRev = annualRevenue > 0 ? t.fdvUsd / annualRevenue : null;
  const dilution = t.fdvUsd / Math.max(t.marketCapUsd, 1);

  const bull = [
    protocol
      ? `Underlying protocol earns ${fmtUsd(protocol.revenue30dUsd)}/30d${fdvOverRev ? ` — FDV/annualized revenue of ~${fdvOverRev.toFixed(0)}x` : ""}, giving the token a fundamental anchor most of the market lacks.`
      : `Deep liquidity (${fmtUsd(t.liquidityUsd)}) and structural demand make ${t.symbol} a core portfolio building block.`,
    `Narrative tailwind: ${t.narrative.toLowerCase()}.`,
    t.utility.length > 1
      ? `Utility beyond governance: ${t.utility.slice(1).join(", ").toLowerCase()}.`
      : `Simple, focused token design limits reflexive-emission risk.`,
  ];
  const bear = [
    dilution > 1.8
      ? `Dilution overhang: FDV is ${dilution.toFixed(1)}x the circulating cap — ${((1 - t.circulatingSupply / Math.max(t.totalSupply, 1)) * 100).toFixed(0)}% of supply is not yet circulating.`
      : `Valuation already reflects success: limited re-rating room if growth slows.`,
    t.top10HolderPct > 0.4
      ? `Concentration: top-10 holders control ~${(t.top10HolderPct * 100).toFixed(0)}% of supply — coordinated exits move the market.`
      : `Emissions of ${t.emissionsPerYearPct}%/yr create steady structural sell pressure.`,
    t.unlocks.length
      ? `Unlock calendar: ${t.unlocks[0].label} adds ${t.unlocks[0].amountPct}% of supply on ${fmtDate(t.unlocks[0].date)}.`
      : `Category competition compresses the protocol's take rate over time.`,
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={`${t.name} (${t.symbol})`}
        subtitle={t.narrative}
        action={
          protocol ? (
            <Link href={`/protocols/${protocol.slug}`}>
              <Badge tone="accent" className="cursor-pointer">
                {protocol.name} protocol →
              </Badge>
            </Link>
          ) : undefined
        }
      />

      {/* Price header */}
      <div className="mb-5 grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-6">
        <Stat label="Price" value={fmtUsdFull(t.priceUsd)} sub={<span className={cn("tabular", changeColor(t.change24h))}>{fmtPct(t.change24h)} 24h</span>} />
        <Stat label="Market cap" value={fmtUsd(t.marketCapUsd)} />
        <Stat label="FDV" value={fmtUsd(t.fdvUsd)} sub={`${dilution.toFixed(2)}x mcap`} />
        <Stat label="Volume 24h" value={fmtUsd(t.volume24hUsd)} />
        <Stat label="Liquidity" value={fmtUsd(t.liquidityUsd)} />
        <Stat label="Circulating" value={fmtNum(t.circulatingSupply)} sub={t.maxSupply ? `of ${fmtNum(t.maxSupply)} max` : "no max supply"} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TokenPriceChart data={priceSeries} symbol={t.symbol} />
        </div>
        <SupplyStructure token={t} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* Thesis */}
        <Card className="lg:col-span-2">
          <CardHeader title="AI investment thesis" subtitle="Bull and bear framing from terminal data — not investment advice" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-up/25 bg-up/[0.05] p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-up uppercase">
                <TrendingUp className="h-3.5 w-3.5" /> Bull case
              </p>
              <ul className="space-y-2 text-[13px] leading-relaxed text-ink-2">
                {bull.map((b, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-up">▪</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-down/25 bg-down/[0.05] p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-down uppercase">
                <TrendingDown className="h-3.5 w-3.5" /> Bear case
              </p>
              <ul className="space-y-2 text-[13px] leading-relaxed text-ink-2">
                {bear.map((b, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-down">▪</span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <Link
            href={`/ai?q=${encodeURIComponent(`Generate an investment thesis for ${t.name}`)}`}
            className="mt-4 inline-block text-xs text-accent hover:underline"
          >
            Expand into a full research note →
          </Link>
        </Card>

        {/* Utility + unlocks */}
        <div className="space-y-5">
          <Card>
            <CardHeader title="Utility & value accrual" />
            <ul className="space-y-2 text-sm text-ink-2">
              {t.utility.map((u) => (
                <li key={u} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-accent" />
                  {u}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs">
              <span className="text-ink-3">Annual emissions</span>
              <span className="tabular">{t.emissionsPerYearPct}%</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-xs">
              <span className="text-ink-3">Top-10 holders</span>
              <span className="tabular">{(t.top10HolderPct * 100).toFixed(0)}% of supply</span>
            </div>
          </Card>

          <Card>
            <CardHeader title="Unlock schedule" subtitle={t.unlocks.length ? undefined : "Fully vested / no cliffs tracked"} />
            {t.unlocks.length ? (
              <div className="space-y-2.5">
                {t.unlocks.map((u) => (
                  <div key={u.date + u.label} className="flex items-center gap-3 rounded-lg border border-line p-3">
                    <CalendarClock className="h-4 w-4 shrink-0 text-warning" />
                    <div className="flex-1">
                      <p className="text-sm">{u.label}</p>
                      <p className="text-xs text-ink-3">{fmtDate(u.date)}</p>
                    </div>
                    <Badge tone="warning" className="tabular">+{u.amountPct}%</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-3">No scheduled unlock events for {t.symbol}.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: React.ReactNode }) {
  return (
    <Card className="p-4">
      <p className="text-[11px] font-medium tracking-wide text-ink-3 uppercase">{label}</p>
      <p className="tabular mt-1 text-lg font-semibold">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </Card>
  );
}
