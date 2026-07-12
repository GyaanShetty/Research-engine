import { SAMPLE_WALLETS, PROTOCOLS, TOKENS } from "@/data/seed";
import { hashCode, mulberry32 } from "@/lib/utils";
import type { Chain, WalletProfile } from "@/types/domain";

/**
 * Wallet intelligence engine.
 * For known sample wallets returns the curated profile; for any other
 * address it synthesizes a deterministic profile from the address hash —
 * the same address always yields the same portrait. In production this is
 * the seam where an indexer (Covalent/Alchemy/Etherscan) plugs in: the
 * downstream UI consumes the same WalletProfile shape either way.
 */

const CHAINS: Chain[] = ["Ethereum", "Arbitrum", "Base", "Optimism", "Polygon", "Solana"];
const ARCHETYPES: { labels: string[]; stableBias: number; yieldBias: number }[] = [
  { labels: ["yield-farmer", "stablecoin-maxi"], stableBias: 0.7, yieldBias: 1.4 },
  { labels: ["leverage-looper", "degen"], stableBias: 0.15, yieldBias: 1.1 },
  { labels: ["long-term-holder", "governance-voter"], stableBias: 0.25, yieldBias: 0.5 },
  { labels: ["airdrop-hunter", "bridge-hopper"], stableBias: 0.4, yieldBias: 0.8 },
  { labels: ["market-maker", "arbitrageur"], stableBias: 0.55, yieldBias: 0.9 },
];

export function isValidAddress(addr: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(addr.trim());
}

export function analyzeWallet(address: string): WalletProfile {
  const known = SAMPLE_WALLETS.find((w) => w.address.toLowerCase() === address.toLowerCase());
  if (known) return known;

  const rand = mulberry32(hashCode(address.toLowerCase()));
  const archetype = ARCHETYPES[Math.floor(rand() * ARCHETYPES.length)];
  const netWorth = Math.round((10_000 + rand() * 4_000_000) / 100) * 100;

  const chainCount = 1 + Math.floor(rand() * 4);
  const chainWeights = Array.from({ length: chainCount }, () => 0.2 + rand());
  const weightSum = chainWeights.reduce((a, b) => a + b, 0);
  const chains = CHAINS.slice(0, chainCount).map((chain, i) => ({
    chain,
    shareUsd: Math.round((chainWeights[i] / weightSum) * netWorth),
  }));

  const stablePct = Math.min(0.9, Math.max(0.05, archetype.stableBias + (rand() - 0.5) * 0.2));
  const holdings = TOKENS.filter(() => rand() > 0.55).slice(0, 5);
  const riskValue = netWorth * (1 - stablePct);
  const assets = [
    { symbol: "USDC", amount: Math.round(netWorth * stablePct), valueUsd: Math.round(netWorth * stablePct) },
    ...holdings.map((t, i) => {
      const share = riskValue / Math.max(holdings.length, 1);
      const jitter = 0.6 + rand() * 0.8;
      const valueUsd = Math.round(share * jitter);
      return { symbol: t.symbol, amount: +(valueUsd / t.priceUsd).toFixed(3), valueUsd };
    }),
  ].sort((a, b) => b.valueUsd - a.valueUsd);

  const usedProtocols = PROTOCOLS.filter(() => rand() > 0.6).slice(0, 4);
  const kinds = ["Supply", "Borrow", "LP", "Staking", "Vault deposit"];
  const protocolUsage = usedProtocols.map((p) => ({
    protocolSlug: p.slug,
    positionUsd: Math.round(netWorth * (0.05 + rand() * 0.3)),
    kind: kinds[Math.floor(rand() * kinds.length)],
  }));

  const bridgeCount = Math.floor(rand() * 3);
  const bridgeEvents90d = Array.from({ length: bridgeCount }, () => {
    const from = CHAINS[Math.floor(rand() * 3)];
    let to = CHAINS[Math.floor(rand() * CHAINS.length)];
    if (to === from) to = CHAINS[(CHAINS.indexOf(from) + 1) % CHAINS.length];
    return { from, to, count: 1 + Math.floor(rand() * 8) };
  });

  const yearsAgo = 1 + rand() * 5;
  const firstSeen = new Date(Date.now() - yearsAgo * 365 * 86_400_000)
    .toISOString()
    .slice(0, 10);

  return {
    address,
    netWorthUsd: netWorth,
    chains,
    assets,
    protocolUsage,
    txCount90d: Math.floor(20 + rand() * 800),
    realizedPnl90dUsd: Math.round(netWorth * (rand() * 0.3 - 0.08)),
    avgYieldApy: +(2 + rand() * 10 * archetype.yieldBias).toFixed(1),
    stableExposurePct: stablePct,
    nftCount: Math.floor(rand() * 30),
    bridgeEvents90d,
    firstSeen,
    labels: archetype.labels,
  };
}

/** Plain-English behavioral portrait, composed from measured features. */
export function personalitySummary(w: WalletProfile): string {
  const risk =
    w.stableExposurePct > 0.55 ? "low" : w.stableExposurePct > 0.25 ? "medium" : "high";
  const activity = w.txCount90d > 400 ? "hyperactive" : w.txCount90d > 120 ? "active" : "patient";
  const primary = w.labels[0]?.replace(/-/g, " ") ?? "generalist";
  const pnl = w.realizedPnl90dUsd >= 0 ? "profitable" : "underwater";
  const chains = w.chains.length;

  return (
    `This wallet behaves like a ${primary} with ${risk} risk tolerance. ` +
    `It is ${activity} (${w.txCount90d} transactions in 90 days) across ${chains} chain${chains > 1 ? "s" : ""}, ` +
    `keeps ${(w.stableExposurePct * 100).toFixed(0)}% of its book in stablecoins, and is currently ${pnl} ` +
    `on realized 90-day PnL. Average portfolio yield of ${w.avgYieldApy}% APY suggests ` +
    `${w.avgYieldApy > 7 ? "aggressive yield-seeking — expect rotation toward whatever pays best" : "a preference for safety over maximum carry"}.` +
    (w.bridgeEvents90d.length
      ? ` Regular bridging (${w.bridgeEvents90d.reduce((a, b) => a + b.count, 0)} crossings) marks it as chain-agnostic capital.`
      : ` It rarely bridges — loyal to its home chain.`)
  );
}
