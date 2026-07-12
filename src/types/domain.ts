/** Core domain types shared across Sentinel modules. */

export type Chain =
  | "Ethereum"
  | "Arbitrum"
  | "Optimism"
  | "Base"
  | "Polygon"
  | "Solana"
  | "Avalanche"
  | "BNB Chain"
  | "Hyperliquid L1";

export type ProtocolCategory =
  | "Lending"
  | "CDP"
  | "Yield"
  | "Derivatives"
  | "Credit"
  | "DEX";

export interface Audit {
  firm: string;
  year: number;
  scope: string;
}

export interface SecurityIncident {
  date: string;
  title: string;
  lossUsd: number;
  resolved: boolean;
  summary: string;
}

export interface Protocol {
  slug: string;
  name: string;
  category: ProtocolCategory;
  description: string;
  website: string;
  token?: string; // token slug
  chains: Chain[];
  launched: number; // year
  tvlUsd: number;
  borrowedUsd: number;
  collateralUsd: number;
  avgSupplyApy: number; // pts
  avgBorrowApr: number; // pts
  revenue30dUsd: number;
  fees30dUsd: number;
  treasuryUsd: number;
  audits: Audit[];
  incidents: SecurityIncident[];
  integrations: string[];
  githubOrg: string;
  governance: { forum: string; platform: "Snapshot" | "Tally" | "Governor" | "Onchain" };
  tvlChange30d: number; // fraction
}

export interface LendingMarketAsset {
  symbol: string;
  supplyApy: number; // pts
  borrowApr: number; // pts
  ltv: number; // fraction
  liquidationThreshold: number; // fraction
  utilization: number; // fraction
  suppliedUsd: number;
  borrowedUsd: number;
}

export interface LendingMarket {
  protocolSlug: string;
  assets: LendingMarketAsset[];
}

export interface UnlockEvent {
  date: string;
  label: string;
  amountPct: number; // % of total supply
}

export interface Token {
  slug: string;
  symbol: string;
  name: string;
  protocolSlug?: string;
  priceUsd: number;
  change24h: number; // fraction
  change7d: number;
  marketCapUsd: number;
  fdvUsd: number;
  circulatingSupply: number;
  totalSupply: number;
  maxSupply: number | null;
  volume24hUsd: number;
  liquidityUsd: number;
  top10HolderPct: number; // fraction of supply
  emissionsPerYearPct: number; // inflation pts
  unlocks: UnlockEvent[];
  utility: string[];
  narrative: string;
  coingeckoId: string;
}

export interface StablecoinInfo {
  symbol: string;
  name: string;
  issuer: string;
  mechanism: "Fiat-backed" | "Crypto-backed" | "Algorithmic" | "Yield-bearing";
  supplyUsd: number;
  price: number;
  pegDeviationBps: number;
  chains: Chain[];
}

export interface GovernanceProposal {
  id: string;
  protocolSlug: string;
  title: string;
  platform: "Snapshot" | "Tally" | "Governor";
  status: "active" | "passed" | "failed" | "queued" | "executed";
  endsAt: string;
  forPct: number;
  againstPct: number;
  quorumPct: number;
  topVoters: { name: string; weightPct: number; vote: "for" | "against" | "abstain" }[];
  summary: string;
  impact: "low" | "medium" | "high";
}

export interface Paper {
  id: string;
  title: string;
  authors: string[];
  venue: "arXiv" | "SSRN" | "ACM" | "IEEE" | "ResearchGate";
  year: number;
  url: string;
  topics: string[];
  abstract: string;
  citations: number;
  related: string[]; // paper ids
}

export interface RepoActivity {
  org: string;
  repo: string;
  protocolSlug: string;
  stars: number;
  commits30d: number;
  commitsPrev30d: number;
  contributors30d: number;
  openIssues: number;
  closedIssues30d: number;
  lastRelease: { tag: string; date: string };
  language: string;
}

export interface WalletProfile {
  address: string;
  netWorthUsd: number;
  chains: { chain: Chain; shareUsd: number }[];
  assets: { symbol: string; amount: number; valueUsd: number }[];
  protocolUsage: { protocolSlug: string; positionUsd: number; kind: string }[];
  txCount90d: number;
  realizedPnl90dUsd: number;
  avgYieldApy: number;
  stableExposurePct: number;
  nftCount: number;
  bridgeEvents90d: { from: Chain; to: Chain; count: number }[];
  firstSeen: string;
  labels: string[];
}

export interface GlobalMetrics {
  totalTvlUsd: number;
  stablecoinSupplyUsd: number;
  totalBorrowedUsd: number;
  liquidations24hUsd: number;
  dexVolume24hUsd: number;
  bridgeVolume24hUsd: number;
  gasGwei: number;
  fearGreed: number; // 0..100
  btcDominancePct: number;
  ethDominancePct: number;
}

export interface Narrative {
  id: string;
  label: string;
  momentum: number; // -1..1
  summary: string;
  tokens: string[]; // token slugs
}

export interface RiskFactor {
  key: string;
  label: string;
  score: number; // 0..100, higher = safer
  weight: number; // 0..1, weights sum to 1
  explanation: string;
}

export interface RiskAssessment {
  protocolSlug: string;
  score: number; // 0..100
  grade: "A" | "B" | "C" | "D" | "F";
  factors: RiskFactor[];
}

export interface SeriesPoint {
  t: number;
  v: number;
}
