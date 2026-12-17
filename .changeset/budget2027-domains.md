---
"proposal-module-server": minor
"proposal-module-frontend": minor
---

Add the Cardano Budget Process 2027 vote (`cardano-budget-2027`). The 2026 "pillars" concept is replaced by domains (7 domains seeded from `__scripts/budget2027-domains.json`, each with a spending cap and a share of the 2027 NCL), stored at `metaData.strategyFramework.domains` with a single-select `domains` + `domainRationale` in the 2027 validation schema. `/votes/cardano-budget-2027` shows a domain-grouped carousel list with a `category=<domainId>` flat-list fallback, proposal pages show a Selected Domain block with allocation and % requested, and `/budget-process` links 2027/2026/2025. The 2027 form adds the wallet treasury-donation flow (with manual hash fallback) and a Preferred Payment Currency (ADA/USDM/USDCx) for Intersect-administrated proposals, applying a 3% fee for ADA and 4% (3% + 1% stablecoin conversion) for stablecoins on top of the work-package sum. Existing 2026 votes are unchanged.
