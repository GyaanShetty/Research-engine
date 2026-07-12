import "server-only";
import {
  GLOBAL_METRICS,
  LENDING_MARKETS,
  NARRATIVES,
  PROPOSALS,
  PROTOCOLS,
  REPOS,
  STABLECOINS,
  TOKENS,
} from "@/data/seed";
import { assessAll } from "@/server/risk";
import { getProtocolTvls } from "@/server/datasources/defillama";
import { fmtUsd } from "@/lib/format";

/**
 * Builds the grounding context injected into every AI answer.
 * Compact, structured, and assembled from the same data the UI renders —
 * so answers always reference real terminal state.
 */
export async function buildResearchContext(): Promise<string> {
  const liveTvls = await getProtocolTvls().catch(() => null);
  const risk = assessAll();

  const protocolLines = PROTOCOLS.map((p) => {
    const tvl = liveTvls?.[p.slug] ?? p.tvlUsd;
    const r = risk.find((x) => x.protocolSlug === p.slug);
    return `- ${p.name} [${p.slug}] (${p.category}): TVL ${fmtUsd(tvl)}, borrowed ${fmtUsd(
      p.borrowedUsd,
    )}, 30d revenue ${fmtUsd(p.revenue30dUsd)}, avg supply APY ${p.avgSupplyApy}%, avg borrow APR ${
      p.avgBorrowApr
    }%, chains: ${p.chains.join("/")}, risk score ${r?.score}/100 (${r?.grade}). Incidents: ${
      p.incidents.length ? p.incidents.map((i) => `${i.title} (${fmtUsd(i.lossUsd)})`).join("; ") : "none"
    }.`;
  }).join("\n");

  const tokenLines = TOKENS.map(
    (t) =>
      `- ${t.symbol}: ${fmtUsd(t.priceUsd)} (24h ${(t.change24h * 100).toFixed(1)}%, 7d ${(
        t.change7d * 100
      ).toFixed(1)}%), mcap ${fmtUsd(t.marketCapUsd)}, FDV ${fmtUsd(t.fdvUsd)}, top10 holders ${(
        t.top10HolderPct * 100
      ).toFixed(0)}%, narrative: ${t.narrative}`,
  ).join("\n");

  const lendingLines = LENDING_MARKETS.map(
    (m) =>
      `- ${m.protocolSlug}: ` +
      m.assets
        .map(
          (a) =>
            `${a.symbol} supply ${a.supplyApy}%/borrow ${a.borrowApr}% (LTV ${(a.ltv * 100).toFixed(0)}%, LT ${(
              a.liquidationThreshold * 100
            ).toFixed(0)}%, util ${(a.utilization * 100).toFixed(0)}%)`,
        )
        .join("; "),
  ).join("\n");

  const govLines = PROPOSALS.map(
    (g) =>
      `- [${g.status.toUpperCase()}] ${g.protocolSlug}: "${g.title}" — for ${g.forPct}% / against ${
        g.againstPct
      }%, impact ${g.impact}. ${g.summary}`,
  ).join("\n");

  const repoLines = REPOS.map((r) => {
    const delta = ((r.commits30d - r.commitsPrev30d) / Math.max(r.commitsPrev30d, 1)) * 100;
    return `- ${r.org}/${r.repo} (${r.protocolSlug}): ${r.commits30d} commits/30d (${delta >= 0 ? "+" : ""}${delta.toFixed(
      0,
    )}% vs prior 30d), ${r.contributors30d} contributors, last release ${r.lastRelease.tag} on ${r.lastRelease.date}`;
  }).join("\n");

  const stableLines = STABLECOINS.map(
    (s) => `- ${s.symbol} (${s.mechanism}): supply ${fmtUsd(s.supplyUsd)}, peg deviation ${s.pegDeviationBps}bps`,
  ).join("\n");

  const narrativeLines = NARRATIVES.map(
    (n) => `- ${n.label}: momentum ${(n.momentum * 100).toFixed(0)}/100 — ${n.summary}`,
  ).join("\n");

  return [
    `MARKET SNAPSHOT (as of ${new Date().toISOString().slice(0, 10)})`,
    `Global: DeFi TVL ${fmtUsd(GLOBAL_METRICS.totalTvlUsd)}, stablecoin supply ${fmtUsd(
      GLOBAL_METRICS.stablecoinSupplyUsd,
    )}, total borrowed ${fmtUsd(GLOBAL_METRICS.totalBorrowedUsd)}, 24h DEX volume ${fmtUsd(
      GLOBAL_METRICS.dexVolume24hUsd,
    )}, 24h liquidations ${fmtUsd(GLOBAL_METRICS.liquidations24hUsd)}, gas ${GLOBAL_METRICS.gasGwei} gwei, Fear&Greed ${
      GLOBAL_METRICS.fearGreed
    }/100, BTC dominance ${GLOBAL_METRICS.btcDominancePct}%, ETH dominance ${GLOBAL_METRICS.ethDominancePct}%.`,
    `\nPROTOCOLS\n${protocolLines}`,
    `\nTOKENS\n${tokenLines}`,
    `\nLENDING MARKETS\n${lendingLines}`,
    `\nGOVERNANCE\n${govLines}`,
    `\nDEVELOPMENT ACTIVITY\n${repoLines}`,
    `\nSTABLECOINS\n${stableLines}`,
    `\nNARRATIVES\n${narrativeLines}`,
  ].join("\n");
}

export const ANALYST_SYSTEM_PROMPT = `You are Sentinel, the research analyst inside a professional DeFi terminal used by quantitative analysts, protocol researchers and investors.

Rules:
- Ground every claim in the MARKET SNAPSHOT context provided. Cite concrete figures (TVL, APYs, revenue, risk scores) when making comparisons.
- Be direct and information-dense, like a sell-side research note. Use short sections and bullet points when they aid scanning; plain prose otherwise.
- When asked for investment theses, always include a bull case, a bear case, and key risks. Never give personalized financial advice; frame as research.
- If asked about data outside the snapshot, say what the terminal tracks and reason from general knowledge, flagging it as such.
- Keep answers under ~400 words unless the user asks for a full report.`;
