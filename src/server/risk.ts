import "server-only";
import type { Protocol, RiskAssessment, RiskFactor } from "@/types/domain";
import { PROTOCOLS, REPOS, TOKENS } from "@/data/seed";

/**
 * Sentinel Risk Engine.
 * Deterministic, explainable 0–100 scoring. Every factor produces a score
 * (higher = safer), a weight, and a plain-English explanation so an analyst
 * can audit the number rather than trust a black box.
 */

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));

function factorSmartContract(p: Protocol): RiskFactor {
  const age = new Date().getFullYear() - p.launched;
  const ageScore = clamp(age * 12, 0, 60);
  const incidentPenalty = p.incidents.reduce(
    (acc, i) => acc + Math.min(35, Math.log10(Math.max(i.lossUsd, 1)) * 4),
    0,
  );
  const score = clamp(40 + ageScore - incidentPenalty);
  return {
    key: "contract",
    label: "Smart contract risk",
    score,
    weight: 0.2,
    explanation: `${age} years in production${
      p.incidents.length
        ? `; ${p.incidents.length} recorded incident(s), largest loss ${Math.max(
            ...p.incidents.map((i) => i.lossUsd),
          ).toLocaleString("en-US", { style: "currency", currency: "USD", notation: "compact" })}`
        : "; no recorded exploits"
    }. Battle-testing compounds: each incident-free year reduces latent-bug likelihood.`,
  };
}

function factorAudits(p: Protocol): RiskFactor {
  const n = p.audits.length;
  const recent = p.audits.filter((a) => a.year >= new Date().getFullYear() - 2).length;
  const formal = p.audits.some((a) => /certora|formal/i.test(a.firm + a.scope));
  const score = clamp(n * 18 + recent * 10 + (formal ? 15 : 0));
  return {
    key: "audits",
    label: "Audit history",
    score,
    weight: 0.15,
    explanation: `${n} audit(s) by ${p.audits.map((a) => a.firm).join(", ") || "—"}. ${
      formal ? "Includes formal verification. " : ""
    }${recent} completed within the last two years — recency matters as code evolves.`,
  };
}

function factorOracle(p: Protocol): RiskFactor {
  const oracleFree = p.category === "Derivatives" || p.slug === "pendle";
  const isolated = ["morpho", "euler", "fluid"].includes(p.slug);
  const score = oracleFree ? 78 : isolated ? 70 : 62;
  return {
    key: "oracle",
    label: "Oracle risk",
    score,
    weight: 0.1,
    explanation: oracleFree
      ? "Limited external oracle dependency (internal marks / AMM-implied pricing) narrows the manipulation surface."
      : isolated
        ? "Oracle-agnostic isolated markets: a bad feed is contained to its own market rather than the whole protocol."
        : "Relies on external price feeds (Chainlink-class) across pooled collateral; a corrupted feed can propagate protocol-wide.",
  };
}

function factorLiquidity(p: Protocol): RiskFactor {
  const util = p.tvlUsd > 0 ? p.borrowedUsd / p.tvlUsd : 0;
  const score = clamp(90 - util * 55);
  return {
    key: "liquidity",
    label: "Liquidity & utilization",
    score,
    weight: 0.125,
    explanation: `Borrowed/TVL utilization at ${(util * 100).toFixed(0)}%. Higher utilization means thinner exit liquidity for suppliers and harder unwinds in stress.`,
  };
}

function factorConcentration(p: Protocol): RiskFactor {
  const rank = PROTOCOLS.slice()
    .sort((a, b) => b.tvlUsd - a.tvlUsd)
    .findIndex((x) => x.slug === p.slug);
  const chainDiversity = clamp(p.chains.length * 12, 0, 45);
  const score = clamp(35 + chainDiversity + (rank < 3 ? 15 : rank < 6 ? 8 : 0));
  return {
    key: "concentration",
    label: "TVL concentration",
    score,
    weight: 0.1,
    explanation: `Deployed on ${p.chains.length} chain(s); ${
      p.chains.length > 3
        ? "diversified deployment softens single-chain failure impact"
        : "concentrated deployment ties outcomes to few networks"
    }. Scale (${p.tvlUsd >= 5e9 ? "top-tier" : "mid-tier"} TVL) attracts both integrations and attackers.`,
  };
}

function factorGovernance(p: Protocol): RiskFactor {
  const token = TOKENS.find((t) => t.protocolSlug === p.slug);
  const holderConc = token?.top10HolderPct ?? 0.5;
  const score = clamp(95 - holderConc * 110);
  return {
    key: "governance",
    label: "Governance decentralization",
    score,
    weight: 0.1,
    explanation: token
      ? `Top-10 holders control ~${(holderConc * 100).toFixed(0)}% of ${token.symbol}. ${
          holderConc > 0.45
            ? "Concentrated voting power can push through contentious changes quickly."
            : "Reasonably distributed voting power raises the bar for capture."
        }`
      : "No liquid governance token — control rests with a foundation/multisig.",
  };
}

function factorBridge(p: Protocol): RiskFactor {
  const crossChain = p.chains.length > 1;
  const ownL1 = p.chains.includes("Hyperliquid L1");
  const score = ownL1 ? 52 : crossChain ? 66 : 80;
  return {
    key: "bridge",
    label: "Bridge exposure",
    score,
    weight: 0.075,
    explanation: ownL1
      ? "Assets enter via a canonical bridge to a young L1 — the bridge is a systemic single point of failure."
      : crossChain
        ? "Multi-chain deployments inherit messaging/bridge risk for cross-chain governance and liquidity."
        : "Single-chain deployment; no bridge dependency in the core protocol.",
  };
}

function factorVolatility(p: Protocol): RiskFactor {
  const token = TOKENS.find((t) => t.protocolSlug === p.slug);
  const vol = Math.abs(token?.change7d ?? 0.05);
  const score = clamp(85 - vol * 300);
  return {
    key: "volatility",
    label: "Token volatility",
    score,
    weight: 0.075,
    explanation: token
      ? `${token.symbol} moved ${(vol * 100).toFixed(1)}% over 7d. Violent token moves stress incentive programs, safety modules and governance quorums.`
      : "No native token; volatility risk is limited to collateral assets.",
  };
}

function factorMaturity(p: Protocol): RiskFactor {
  const repo = REPOS.find((r) => r.protocolSlug === p.slug);
  const velocity = repo ? repo.commits30d / Math.max(repo.commitsPrev30d, 1) : 1;
  const treasuryYears = p.revenue30dUsd > 0 ? p.treasuryUsd / (p.revenue30dUsd * 12) : 0;
  const score = clamp(
    40 + Math.min(treasuryYears * 8, 30) + (velocity > 0.7 ? 20 : 5) + (p.revenue30dUsd > 5_000_000 ? 10 : 0),
  );
  return {
    key: "maturity",
    label: "Protocol maturity & sustainability",
    score,
    weight: 0.175,
    explanation: `Treasury covers ~${treasuryYears.toFixed(1)} years at current scale; 30d revenue ${p.revenue30dUsd.toLocaleString(
      "en-US",
      { style: "currency", currency: "USD", notation: "compact" },
    )}. Developer velocity ${velocity >= 1 ? "rising" : velocity > 0.7 ? "steady" : "declining"} (${
      repo ? `${repo.commits30d} commits/30d` : "n/a"
    }).`,
  };
}

export function assessProtocolRisk(p: Protocol): RiskAssessment {
  const factors = [
    factorSmartContract(p),
    factorAudits(p),
    factorOracle(p),
    factorLiquidity(p),
    factorConcentration(p),
    factorGovernance(p),
    factorBridge(p),
    factorVolatility(p),
    factorMaturity(p),
  ];
  const score = Math.round(factors.reduce((acc, f) => acc + f.score * f.weight, 0));
  const grade = score >= 80 ? "A" : score >= 68 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  return { protocolSlug: p.slug, score, grade, factors };
}

export function assessAll(): RiskAssessment[] {
  return PROTOCOLS.map(assessProtocolRisk).sort((a, b) => b.score - a.score);
}
