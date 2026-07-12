"use server";

import { z } from "zod";
import { LENDING_MARKETS, NARRATIVES, PROPOSALS, PROTOCOLS, STABLECOINS, TOKENS, GLOBAL_METRICS, protocolBySlug } from "@/data/seed";
import { assessAll, assessProtocolRisk } from "@/server/risk";
import { fmtUsd } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { headers } from "next/headers";

export type ReportKind =
  | "investment"
  | "due-diligence"
  | "protocol"
  | "competitive"
  | "market-outlook"
  | "risk";

const InputSchema = z.object({
  kind: z.enum(["investment", "due-diligence", "protocol", "competitive", "market-outlook", "risk"]),
  subject: z.string().min(1).max(64),
});

/**
 * Report generator. Produces a complete markdown research report from
 * terminal data. When an AI provider key is configured the draft is
 * refined by the model; otherwise the structured draft ships as-is.
 */
export async function generateReport(input: { kind: ReportKind; subject: string }) {
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0] ?? "anon";
  const rl = rateLimit(`report:${ip}`, { limit: 10, windowMs: 60_000 });
  if (!rl.ok) {
    return { ok: false as const, error: "Rate limit exceeded — try again in a minute." };
  }

  const parsed = InputSchema.safeParse(input);
  if (!parsed.success) return { ok: false as const, error: "Invalid report request." };
  const { kind, subject } = parsed.data;

  let markdown = draftReport(kind, subject);

  // Optional AI refinement pass.
  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const { default: Anthropic } = await import("@anthropic-ai/sdk");
      const client = new Anthropic();
      const stream = client.messages.stream({
        model: "claude-opus-4-8",
        max_tokens: 8192,
        thinking: { type: "adaptive" },
        system:
          "You are a senior DeFi research analyst. Rewrite the provided draft report into polished institutional research prose. Keep every figure and section heading; improve narrative flow and add analytical connective tissue. Return only markdown.",
        messages: [{ role: "user", content: markdown }],
      });
      const final = await stream.finalMessage();
      const text = final.content
        .filter((b) => b.type === "text")
        .map((b) => (b.type === "text" ? b.text : ""))
        .join("");
      if (text.trim().length > 200) markdown = text;
    } catch (err) {
      console.error("[reports] AI refinement failed; returning structured draft", err);
    }
  }

  return { ok: true as const, markdown, generatedAt: Date.now() };
}

// ── Draft composition ───────────────────────────────────────────────────────

function draftReport(kind: ReportKind, subject: string): string {
  const date = new Date().toISOString().slice(0, 10);
  const p = protocolBySlug(subject) ?? PROTOCOLS.find((x) => x.name.toLowerCase().includes(subject.toLowerCase()));

  switch (kind) {
    case "market-outlook":
      return marketOutlook(date);
    case "risk":
      return riskAssessment(date);
    case "competitive":
      return competitive(date, p?.category ?? "Lending");
    default:
      if (!p) return `# Report unavailable\n\nUnknown protocol "${subject}".`;
      return protocolReport(kind, date, p.slug);
  }
}

function protocolReport(kind: ReportKind, date: string, slug: string): string {
  const p = protocolBySlug(slug)!;
  const t = TOKENS.find((x) => x.protocolSlug === slug);
  const r = assessProtocolRisk(p);
  const m = LENDING_MARKETS.find((x) => x.protocolSlug === slug);
  const gov = PROPOSALS.filter((g) => g.protocolSlug === slug);
  const weakest = r.factors.slice().sort((a, b) => a.score - b.score).slice(0, 3);

  const title =
    kind === "investment"
      ? `Investment Report — ${p.name}`
      : kind === "due-diligence"
        ? `Due Diligence — ${p.name}`
        : `Protocol Report — ${p.name}`;

  return [
    `# ${title}`,
    `_Sentinel Research · ${date} · Not investment advice_`,
    ``,
    `## Executive summary`,
    `${p.name} is a ${p.category.toLowerCase()} protocol (launched ${p.launched}) holding ${fmtUsd(p.tvlUsd)} of TVL across ${p.chains.join(", ")}. Over the trailing 30 days it generated ${fmtUsd(p.fees30dUsd)} in fees and ${fmtUsd(p.revenue30dUsd)} in protocol revenue, with TVL ${p.tvlChange30d >= 0 ? "up" : "down"} ${(Math.abs(p.tvlChange30d) * 100).toFixed(0)}%. Sentinel's risk engine grades it **${r.grade} (${r.score}/100)**.`,
    ``,
    `${p.description}`,
    ``,
    `## Key metrics`,
    `| Metric | Value |`,
    `|---|---|`,
    `| TVL | ${fmtUsd(p.tvlUsd)} |`,
    `| Borrowed | ${p.borrowedUsd ? fmtUsd(p.borrowedUsd) : "n/a"} |`,
    `| 30d fees / revenue | ${fmtUsd(p.fees30dUsd)} / ${fmtUsd(p.revenue30dUsd)} |`,
    `| Treasury | ${fmtUsd(p.treasuryUsd)} |`,
    `| Avg supply APY | ${p.avgSupplyApy}% |`,
    t ? `| ${t.symbol} price / mcap / FDV | ${fmtUsd(t.priceUsd)} / ${fmtUsd(t.marketCapUsd)} / ${fmtUsd(t.fdvUsd)} |` : "",
    ``,
    kind !== "protocol" && t
      ? [
          `## Valuation`,
          `At ${fmtUsd(t.fdvUsd)} FDV against ~${fmtUsd(p.revenue30dUsd * 12)} annualized revenue, ${t.symbol} trades at roughly ${(t.fdvUsd / Math.max(p.revenue30dUsd * 12, 1)).toFixed(0)}x FDV/revenue. ${(t.fdvUsd / t.marketCapUsd) > 1.8 ? `Dilution overhang is material: FDV is ${(t.fdvUsd / t.marketCapUsd).toFixed(1)}x the circulating cap.` : `Supply overhang is modest (FDV ${(t.fdvUsd / t.marketCapUsd).toFixed(2)}x mcap).`}`,
          ``,
        ].join("\n")
      : "",
    m
      ? [
          `## Market structure`,
          `| Asset | Supply APY | Borrow APR | Max LTV | Utilization |`,
          `|---|---|---|---|---|`,
          ...m.assets.map(
            (a) => `| ${a.symbol} | ${a.supplyApy || "—"}% | ${a.borrowApr || "—"}% | ${a.ltv ? (a.ltv * 100).toFixed(0) + "%" : "—"} | ${(a.utilization * 100).toFixed(0)}% |`,
          ),
          ``,
        ].join("\n")
      : "",
    `## Security & audits`,
    ...p.audits.map((a) => `- ${a.firm} (${a.year}) — ${a.scope}`),
    p.incidents.length
      ? ["", "**Incident history:**", ...p.incidents.map((i) => `- ${i.date} · ${i.title} (${fmtUsd(i.lossUsd)} loss): ${i.summary}`)].join("\n")
      : "\nNo security incidents on record.",
    ``,
    `## Risk assessment`,
    `Composite score **${r.score}/100 (${r.grade})**. Watch items, ranked by weakness:`,
    ...weakest.map((f) => `1. **${f.label}** (${Math.round(f.score)}/100) — ${f.explanation}`),
    ``,
    gov.length
      ? [`## Governance pipeline`, ...gov.map((g) => `- [${g.status}] ${g.title} — ${g.summary}`)].join("\n")
      : "",
    ``,
    `## Conclusion`,
    `${p.name} ${r.score >= 68 ? "screens as a core-quality venue" : r.score >= 55 ? "is investable with active monitoring" : "requires substantial risk tolerance"} within its category. The dominant swing factors are ${weakest[0].label.toLowerCase()} and ${weakest[1].label.toLowerCase()}; both should be re-underwritten quarterly.`,
    ``,
    `---`,
    `*Generated by Sentinel from terminal data. Figures are reference snapshots; verify against live sources before acting.*`,
  ]
    .filter(Boolean)
    .join("\n");
}

function marketOutlook(date: string): string {
  const g = GLOBAL_METRICS;
  const topNarratives = NARRATIVES.slice().sort((a, b) => b.momentum - a.momentum).slice(0, 3);
  const gainers = TOKENS.slice().sort((a, b) => b.change7d - a.change7d).slice(0, 3);
  return [
    `# Market Outlook`,
    `_Sentinel Research · ${date}_`,
    ``,
    `## State of the market`,
    `DeFi TVL stands at ${fmtUsd(g.totalTvlUsd)} with stablecoin supply at ${fmtUsd(g.stablecoinSupplyUsd)} — the money-supply backdrop keeps expanding. Fear & Greed sits at ${g.fearGreed}/100, BTC dominance ${g.btcDominancePct}%, ETH dominance ${g.ethDominancePct}%. Gas at ${g.gasGwei} gwei signals uncongested blockspace despite ${fmtUsd(g.dexVolume24hUsd)} of daily DEX volume.`,
    ``,
    `## Where momentum is`,
    ...topNarratives.map((n) => `- **${n.label}** (momentum ${(n.momentum * 100).toFixed(0)}/100): ${n.summary}`),
    ``,
    `Leadership over 7 days: ${gainers.map((t) => `${t.symbol} (${(t.change7d * 100).toFixed(1)}%)`).join(", ")}.`,
    ``,
    `## Rates picture`,
    `Stablecoin supply yields range ${Math.min(...LENDING_MARKETS.flatMap((m) => m.assets.filter((a) => a.symbol.includes("USD")).map((a) => a.supplyApy))).toFixed(1)}–${Math.max(...LENDING_MARKETS.flatMap((m) => m.assets.filter((a) => a.symbol.includes("USD")).map((a) => a.supplyApy))).toFixed(1)}% across major venues; ETH borrow remains cheap relative to staking yield, keeping the loop trade alive.`,
    ``,
    `## Risks to the view`,
    `- Stablecoin peg stress: ${STABLECOINS.filter((s) => Math.abs(s.pegDeviationBps) > 10).map((s) => s.symbol).join(", ") || "none flagged"} showing >10bps deviation.`,
    `- Liquidations running ${fmtUsd(g.liquidations24hUsd)}/24h — contained, but utilization above 85% on several stable markets leaves little slack.`,
    `- Governance: ${PROPOSALS.filter((p) => p.impact === "high" && p.status === "active").length} high-impact vote(s) pending that could rewire incentive flows.`,
    ``,
    `---`,
    `*Generated by Sentinel from terminal data.*`,
  ].join("\n");
}

function riskAssessment(date: string): string {
  const ranked = assessAll();
  return [
    `# Cross-Protocol Risk Assessment`,
    `_Sentinel Research · ${date}_`,
    ``,
    `## League table`,
    `| Rank | Protocol | Score | Grade | Weakest factor |`,
    `|---|---|---|---|---|`,
    ...ranked.map((r, i) => {
      const p = protocolBySlug(r.protocolSlug)!;
      const weakest = r.factors.slice().sort((a, b) => a.score - b.score)[0];
      return `| ${i + 1} | ${p.name} | ${r.score}/100 | ${r.grade} | ${weakest.label} (${Math.round(weakest.score)}) |`;
    }),
    ``,
    `## Methodology`,
    `Nine weighted factors: smart-contract maturity (20%), sustainability (17.5%), audits (15%), liquidity/utilization (12.5%), TVL concentration (10%), governance decentralization (10%), oracle design (10%), bridge exposure (7.5%), token volatility (7.5%). Every factor score carries a written justification — open any protocol's Risk tab for the full breakdown.`,
    ``,
    `## Observations`,
    `- Incumbents with long incident-free operation (${ranked.slice(0, 2).map((r) => protocolBySlug(r.protocolSlug)!.name).join(", ")}) still dominate the safe end.`,
    `- The riskiest venues cluster on ${protocolBySlug(ranked[ranked.length - 1].protocolSlug)!.chains[0]} exposure and governance concentration rather than raw contract risk.`,
    `- Post-incident rebuilds (Euler) score better than pre-incident naïveté: audits and formal verification budgets rose an order of magnitude.`,
    ``,
    `---`,
    `*Generated by Sentinel's deterministic risk engine.*`,
  ].join("\n");
}

function competitive(date: string, category: string): string {
  const peers = PROTOCOLS.filter((p) => p.category === category).sort((a, b) => b.tvlUsd - a.tvlUsd);
  const leader = peers[0];
  return [
    `# Competitive Analysis — ${category}`,
    `_Sentinel Research · ${date}_`,
    ``,
    `## Landscape`,
    `| Protocol | TVL | 30d revenue | Avg APY | Chains | Risk |`,
    `|---|---|---|---|---|---|`,
    ...peers.map((p) => {
      const r = assessProtocolRisk(p);
      return `| ${p.name} | ${fmtUsd(p.tvlUsd)} | ${fmtUsd(p.revenue30dUsd)} | ${p.avgSupplyApy}% | ${p.chains.length} | ${r.score} (${r.grade}) |`;
    }),
    ``,
    `## Structure of competition`,
    `${leader?.name ?? "The leader"} holds ${leader ? ((leader.tvlUsd / peers.reduce((a, p) => a + p.tvlUsd, 0)) * 100).toFixed(0) : ""}% of category TVL. Challengers compete on capital efficiency (higher LTVs, isolated markets) and curation rather than head-on liquidity, segmenting the market into a safety tier and a yield tier.`,
    ``,
    `## What decides the next share shift`,
    `- Fee switches and buybacks re-rate tokens but risk TVL migration to fee-free forks.`,
    `- Distribution (exchange integrations, wallets-as-frontends) increasingly beats protocol-level innovation.`,
    `- Cross-chain deployment is now table stakes; the marginal chain adds less TVL each cycle.`,
    ``,
    `---`,
    `*Generated by Sentinel from terminal data.*`,
  ].join("\n");
}
