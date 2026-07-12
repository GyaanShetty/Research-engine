import "server-only";
import {
  LENDING_MARKETS,
  NARRATIVES,
  PROPOSALS,
  PROTOCOLS,
  STABLECOINS,
  TOKENS,
  protocolBySlug,
} from "@/data/seed";
import { assessAll, assessProtocolRisk } from "@/server/risk";
import { fmtUsd } from "@/lib/format";

/**
 * Offline analyst — deterministic, data-grounded answers used when no AI
 * provider key is configured. Pattern-matches common research intents and
 * composes markdown from the same catalog the UI renders, so the terminal
 * is fully functional without external services.
 */

function findProtocols(q: string) {
  return PROTOCOLS.filter(
    (p) => q.includes(p.slug) || q.includes(p.name.toLowerCase().split(" ")[0]),
  );
}

function compareProtocols(a: string, b: string): string {
  const pa = protocolBySlug(a)!;
  const pb = protocolBySlug(b)!;
  const ra = assessProtocolRisk(pa);
  const rb = assessProtocolRisk(pb);
  const ma = LENDING_MARKETS.find((m) => m.protocolSlug === a);
  const mb = LENDING_MARKETS.find((m) => m.protocolSlug === b);
  const usdcA = ma?.assets.find((x) => x.symbol === "USDC");
  const usdcB = mb?.assets.find((x) => x.symbol === "USDC");
  return [
    `## ${pa.name} vs ${pb.name}`,
    ``,
    `| Metric | ${pa.name} | ${pb.name} |`,
    `|---|---|---|`,
    `| TVL | ${fmtUsd(pa.tvlUsd)} | ${fmtUsd(pb.tvlUsd)} |`,
    `| Borrowed | ${fmtUsd(pa.borrowedUsd)} | ${fmtUsd(pb.borrowedUsd)} |`,
    `| 30d revenue | ${fmtUsd(pa.revenue30dUsd)} | ${fmtUsd(pb.revenue30dUsd)} |`,
    `| Avg supply APY | ${pa.avgSupplyApy}% | ${pb.avgSupplyApy}% |`,
    usdcA && usdcB
      ? `| USDC supply / borrow | ${usdcA.supplyApy}% / ${usdcA.borrowApr}% | ${usdcB.supplyApy}% / ${usdcB.borrowApr}% |`
      : "",
    `| Risk score | ${ra.score}/100 (${ra.grade}) | ${rb.score}/100 (${rb.grade}) |`,
    `| Chains | ${pa.chains.length} | ${pb.chains.length} |`,
    ``,
    `**Read:** ${
      ra.score >= rb.score ? pa.name : pb.name
    } screens safer on Sentinel's risk model, driven mostly by ${
      (ra.score >= rb.score ? ra : rb).factors.slice().sort((x, y) => y.score - x.score)[0].label.toLowerCase()
    }. ${
      (usdcA?.supplyApy ?? 0) > (usdcB?.supplyApy ?? 0) ? pa.name : pb.name
    } currently pays the higher stablecoin supply rate — the spread compensates for ${
      (usdcA?.supplyApy ?? 0) > (usdcB?.supplyApy ?? 0)
        ? `${pa.name}'s`
        : `${pb.name}'s`
    } higher utilization and newer market structure. Match the venue to your constraint: deepest exit liquidity vs highest carry.`,
  ]
    .filter(Boolean)
    .join("\n");
}

function thesis(slug: string): string {
  const p = protocolBySlug(slug)!;
  const t = TOKENS.find((x) => x.protocolSlug === slug);
  const r = assessProtocolRisk(p);
  const weakest = r.factors.slice().sort((a, b) => a.score - b.score)[0];
  return [
    `## Investment thesis — ${p.name}${t ? ` (${t.symbol})` : ""}`,
    ``,
    `**Setup.** ${p.description}`,
    ``,
    t
      ? `**Valuation snapshot.** Price ${fmtUsd(t.priceUsd)} · Mcap ${fmtUsd(t.marketCapUsd)} · FDV ${fmtUsd(
          t.fdvUsd,
        )} · 30d protocol revenue ${fmtUsd(p.revenue30dUsd)} (annualized ~${fmtUsd(
          p.revenue30dUsd * 12,
        )}, implying ~${(t.fdvUsd / Math.max(p.revenue30dUsd * 12, 1)).toFixed(0)}x FDV/revenue).`
      : `**Scale.** TVL ${fmtUsd(p.tvlUsd)}, 30d revenue ${fmtUsd(p.revenue30dUsd)}.`,
    ``,
    `### Bull case`,
    `- TVL ${p.tvlChange30d >= 0 ? "grew" : "held"} ${(Math.abs(p.tvlChange30d) * 100).toFixed(0)}% over 30d; category momentum (${
      NARRATIVES.find((n) => n.tokens.includes(t?.slug ?? ""))?.label ?? p.category
    }) remains supportive.`,
    `- Real revenue: ${fmtUsd(p.revenue30dUsd)}/30d with a treasury of ${fmtUsd(p.treasuryUsd)} — runway is not a concern.`,
    `- ${t?.utility.includes("Governance") ? `Token accrues ${t.utility.slice(1).join(", ").toLowerCase() || "governance value"}.` : "Strong integration graph: " + p.integrations.slice(0, 3).join(", ") + "."}`,
    ``,
    `### Bear case`,
    `- Weakest risk factor: **${weakest.label}** (${weakest.score}/100). ${weakest.explanation}`,
    t && t.fdvUsd / Math.max(t.marketCapUsd, 1) > 1.8
      ? `- Overhang: FDV is ${(t.fdvUsd / t.marketCapUsd).toFixed(1)}x market cap — future unlocks dilute holders.`
      : `- Competitive pressure in ${p.category.toLowerCase()} compresses take rates over time.`,
    p.incidents.length
      ? `- History: ${p.incidents[0].title} (${fmtUsd(p.incidents[0].lossUsd)}) — resolved, but tail risk is not zero.`
      : `- Unpriced tail risk: no major incident yet also means crisis response is untested.`,
    ``,
    `**Sentinel risk score: ${r.score}/100 (${r.grade}).** Not investment advice — research synthesis from terminal data.`,
  ].join("\n");
}

export function offlineAnswer(question: string): string {
  const q = question.toLowerCase();

  // Comparison intent
  const mentioned = findProtocols(q);
  if ((q.includes(" vs ") || q.includes("compare")) && mentioned.length >= 2) {
    return compareProtocols(mentioned[0].slug, mentioned[1].slug);
  }

  // Thesis intent
  if (/(thesis|invest|should i buy|bull case|bear case)/.test(q) && mentioned.length >= 1) {
    return thesis(mentioned[0].slug);
  }

  // Lowest-risk intent
  if (/(lowest risk|safest|least risky)/.test(q)) {
    const ranked = assessAll().slice(0, 3);
    return [
      `## Lowest-risk lending venues (Sentinel risk model)`,
      ``,
      ...ranked.map((r, i) => {
        const p = protocolBySlug(r.protocolSlug)!;
        const top = r.factors.slice().sort((a, b) => b.score - a.score)[0];
        return `${i + 1}. **${p.name}** — ${r.score}/100 (${r.grade}). Strongest factor: ${top.label.toLowerCase()} (${top.score}/100). TVL ${fmtUsd(p.tvlUsd)}.`;
      }),
      ``,
      `The model weights contract maturity (20%), sustainability (17.5%), audits (15%) and liquidity (12.5%) most heavily. Open the Risk tab on any protocol for the full factor breakdown.`,
    ].join("\n");
  }

  // Governance digest intent
  if (/(governance|proposal)/.test(q)) {
    const active = PROPOSALS.filter((p) => p.status === "active" || p.status === "queued");
    return [
      `## Governance digest — ${active.length} live items`,
      ``,
      ...active.map((g) => {
        const p = protocolBySlug(g.protocolSlug)!;
        return `- **${p.name}** · _${g.title}_ — ${g.forPct}% for / ${g.againstPct}% against (${g.status}, ${g.impact} impact). ${g.summary}`;
      }),
      ``,
      `Highest stakes: the Morpho fee-switch vote — it sets a precedent for curator-economy monetization, and delegate opposition is material (31% against).`,
    ].join("\n");
  }

  // ETH borrowing intent
  if (/eth/.test(q) && /(borrow|rate)/.test(q)) {
    return [
      `## Why ETH borrowing is rising`,
      ``,
      `Three drivers visible in terminal data:`,
      `1. **Staking carry trades.** wstETH supply on Aave (${fmtUsd(4_100_000_000)}) far exceeds its borrow demand — loopers supply wstETH and borrow ETH at ~2.6% APR to re-stake, pocketing the staking spread while ETH borrow APR stays below staking yield.`,
      `2. **Basis and funding trades.** Perp funding on venues like Hyperliquid has been positive; shorting perps against borrowed spot ETH captures funding.`,
      `3. **Cheap leverage vs stables.** ETH borrow APR (~2.4–3.1% across Aave/Spark/Morpho) is roughly half of USDC borrow (~4.8–6.4%), so ETH is the cheaper leverage leg for market-neutral structures.`,
      ``,
      `Watch: if staking yield compresses below ETH borrow APR, the loop unwinds and utilization drops quickly.`,
    ].join("\n");
  }

  // Pendle ELI5
  if (/pendle/.test(q) && /(five|eli5|simple|explain)/.test(q)) {
    return [
      `## Pendle, explained simply`,
      ``,
      `Imagine you own a fruit tree. The tree is worth something, and the fruit it grows every year is worth something too.`,
      ``,
      `Pendle takes a crypto asset that "grows fruit" (earns yield — like staked ETH) and splits it into two tokens: the **tree** (PT — principal token) and **this year's fruit** (YT — yield token).`,
      ``,
      `- If you buy just the tree (PT), you pay less than the full price today and get the whole tree back at harvest time — that's a **fixed, guaranteed return** (currently ~${LENDING_MARKETS.length ? "8–15%" : ""} on popular markets).`,
      `- If you buy just the fruit (YT), you're **betting the harvest will be bigger** than everyone expects — cheap leverage on yield going up.`,
      ``,
      `Pendle runs the market where trees and fruit trade (TVL: ${fmtUsd(protocolBySlug("pendle")!.tvlUsd)}), and takes a small fee from every trade.`,
    ].join("\n");
  }

  // Stablecoin yield intent
  if (/(stable|yield)/.test(q)) {
    const best = LENDING_MARKETS.flatMap((m) =>
      m.assets
        .filter((a) => ["USDC", "USDT", "DAI", "USDS (SSR)"].includes(a.symbol))
        .map((a) => ({ protocol: protocolBySlug(m.protocolSlug)!.name, ...a })),
    )
      .sort((a, b) => b.supplyApy - a.supplyApy)
      .slice(0, 5);
    return [
      `## Best stablecoin yields on tracked venues`,
      ``,
      `| Venue | Asset | Supply APY | Utilization |`,
      `|---|---|---|---|`,
      ...best.map((b) => `| ${b.protocol} | ${b.symbol} | ${b.supplyApy}% | ${(b.utilization * 100).toFixed(0)}% |`),
      ``,
      `Higher APY tracks higher utilization and newer market structure — Morpho's curated vaults out-yield Aave because curators run tighter LLTV markets. For size, mind exit liquidity: ${
        STABLECOINS[0].symbol
      } depth is deepest on Aave.`,
    ].join("\n");
  }

  // Narratives intent
  if (/(narrative|trend|momentum)/.test(q)) {
    return [
      `## Narrative momentum board`,
      ``,
      ...NARRATIVES.slice()
        .sort((a, b) => b.momentum - a.momentum)
        .map((n) => `- **${n.label}** (${(n.momentum * 100).toFixed(0)}/100): ${n.summary}`),
    ].join("\n");
  }

  // Single-protocol overview
  if (mentioned.length === 1) {
    const p = mentioned[0];
    const r = assessProtocolRisk(p);
    return [
      `## ${p.name} — snapshot`,
      ``,
      p.description,
      ``,
      `- TVL ${fmtUsd(p.tvlUsd)} (${p.tvlChange30d >= 0 ? "+" : ""}${(p.tvlChange30d * 100).toFixed(0)}% 30d) · Borrowed ${fmtUsd(p.borrowedUsd)} · 30d revenue ${fmtUsd(p.revenue30dUsd)}`,
      `- Risk score **${r.score}/100 (${r.grade})** — weakest factor: ${r.factors.slice().sort((a, b) => a.score - b.score)[0].label.toLowerCase()}`,
      `- Chains: ${p.chains.join(", ")} · Audits: ${p.audits.map((a) => a.firm).join(", ")}`,
      ``,
      `Ask for a full thesis ("investment thesis for ${p.name}") or a head-to-head ("compare ${p.name} vs Aave").`,
    ].join("\n");
  }

  // Default: capabilities
  return [
    `I'm Sentinel's research analyst. I answer from live terminal data: ${PROTOCOLS.length} protocols, ${TOKENS.length} tokens, lending markets, governance, dev activity and risk scores.`,
    ``,
    `Try:`,
    `- "Compare Aave vs Morpho"`,
    `- "Which lending protocol has the lowest risk?"`,
    `- "Generate an investment thesis for Hyperliquid"`,
    `- "Summarize today's governance proposals"`,
    ``,
    `_Note: no AI provider key is configured, so I'm running in deterministic offline mode. Add ANTHROPIC_API_KEY for full natural-language reasoning._`,
  ].join("\n");
}
