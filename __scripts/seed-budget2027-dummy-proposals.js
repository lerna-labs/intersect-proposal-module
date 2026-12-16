/**
 * DEVELOPMENT ONLY — seeds dummy proposals into every domain of the
 * cardano-budget-2027 vote so the UI (grouped list, category filter, proposal
 * page) can be tested locally. Not referenced by any docs; do not run against
 * production.
 *
 * Re-runnable: existing dummy proposals (proposerId DUMMY_PROPOSER_ID, plus the
 * legacy "dev-dummy-proposer") on this vote are deleted first.
 *
 * Usage (repo root): node __scripts/seed-budget2027-dummy-proposals.js [countPerDomain] (default 8)
 */

import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env.development") });

import { loadEnvironmentVariables } from "../helper/envLoader.js";
loadEnvironmentVariables(path.join(__dirname, ".."));

import { connectToDatabase, disconnectFromDatabase } from "../helper/dbManager.js";
import { Vote } from "../schema/Vote.js";
import { Proposal } from "../schema/Proposal.js";
import costCategories from "../__frontend/src/lib/forms/budget2027/costCategories.json" with { type: "json" };

const SLUG = "cardano-budget-2027";
/** Valid bech32 stake address (the API rejects non-bech32 `proposer` params), so the
 * "show all proposals by this proposer" link works for the dummy data. */
const DUMMY_PROPOSER_ID = "stake1ux3g2c9dx2nhhehyrezyxpkstartcqmu9hk63qgfkccw5rqttygt7";
const LEGACY_DUMMY_PROPOSER_ID = "dev-dummy-proposer";
const COST_CATEGORIES = costCategories.map((c) => c.name);

// Default 8 per domain so the carousel (6 per page) actually scrolls/lazy-loads; override via CLI arg.
const countPerDomain = Number.parseInt(process.argv[2] ?? "8", 10) || 8;

const FIRST_NAMES = ["Ada", "Charles", "Grace", "Satoshi", "Emmy", "Alan", "Marie", "Linus"];
const LAST_NAMES = ["Dev", "Builder", "Researcher", "Contributor", "Engineer", "Analyst"];
const WORK_TITLES = [
  "Onboarding portal upgrade",
  "Wallet SDK improvements",
  "Node performance audit",
  "Developer documentation hub",
  "Community event series",
  "Open-source bounty program",
  "Governance tooling pilot",
  "Educational content pack",
];

function pick(arr, i) {
  return arr[i % arr.length];
}

const PAYMENT_CURRENCIES = ["ADA", "USDM", "USDCx"];

function dummyMetaData(domain, index) {
  const cap = Number(domain.spendingCapAda) || 1;
  // Vary the requested amount so "% requested" differs across cards: 2%–45% of the domain cap.
  const pct = 2 + ((index * 13) % 44);
  const base = Math.round((cap * pct) / 100);
  // Mix payment currencies across dummies so both fee paths (3% ADA / 4% stablecoin) are visible.
  const paymentCurrency = PAYMENT_CURRENCIES[index % PAYMENT_CURRENCIES.length];
  const feeMultiplier = paymentCurrency === "ADA" ? 1.03 : 1.04;
  const duration = 6 + (index % 3) * 6;
  const wpName = `${pick(WORK_TITLES, index)} — ${domain.title.split(" ")[0]}`;
  // Work-package rows sum to 0.6 * base; the Intersect fee is added on top of that sum.
  const coreTeamUnitPrice = Math.max(1, Math.round(base / 20));
  const contingencyUnitPrice = Math.max(1, Math.round(base / 10));
  const rowSum = 10 * coreTeamUnitPrice + contingencyUnitPrice;
  const totalBudget = Math.round(rowSum * feeMultiplier);
  return {
    trackRecord: "Dummy track record for local UI testing.",
    estimatedDuration: duration,
    strategyFramework: {
      domains: [domain._id],
      domainRationale: `Dummy rationale: this proposal aligns with the ${domain.title} domain.`,
      kpiAlignment: "Dummy KPI alignment text for local UI testing.",
    },
    proposalDetails: {
      conversionRate: "0.15",
      workPackages: [
        {
          name: wpName,
          summary: `Dummy work package summary for ${domain.title}.`,
          initiativeType: "Product",
          proposalType: "Development",
          coreObjectives: "Dummy objective 1\nDummy objective 2",
          expectedValue: "Dummy expected value description.",
          budgetBreakdown: [
            {
              costCategory: pick(COST_CATEGORIES, index),
              name: "Core team",
              description: "Dummy labor line item.",
              quantity: 10,
              unitPrice: coreTeamUnitPrice,
              total: 10 * coreTeamUnitPrice,
            },
            {
              costCategory: pick(COST_CATEGORIES, index + 3),
              name: "Contingency",
              description: "Dummy contingency line item.",
              quantity: 1,
              unitPrice: contingencyUnitPrice,
              total: contingencyUnitPrice,
            },
          ],
          milestones: [
            {
              name: "Milestone 1",
              deliverables: "Dummy deliverables for milestone 1.",
              acceptanceCriteria: "Dummy acceptance criteria.",
              duration: 4,
            },
          ],
          supportingDocuments: [],
        },
      ],
    },
    proposerDetails: {
      name: `${pick(FIRST_NAMES, index)} ${pick(LAST_NAMES, index)}`,
      email: "dev-dummy@example.com",
      links: [],
    },
    contractingParty: { legalEntityType: index % 2 === 0 ? "Company" : "Individual" },
    administrator: "Intersect",
    paymentCurrency,
    intersectAdministratorFeeConsent: true,
    supportingInfoLinks: [],
    treasuryRepayment: "No",
    treasuryRepaymentCircumstances: "",
    priorFunding: "No",
    independentAudits: "",
    totalBudget,
  };
}

async function main() {
  const conn = await connectToDatabase();
  if (!conn) throw new Error("Could not connect to MongoDB. Check MONGODB_* in .env");

  const vote = await Vote.findOne({ slug: SLUG }).lean();
  if (!vote) throw new Error(`Vote "${SLUG}" not found — run setup-budget2027.js first.`);
  const domains = vote.metaData?.strategyFramework?.domains ?? [];
  if (!domains.length)
    throw new Error(`Vote "${SLUG}" has no domains — run setup-budget2027.js first.`);

  const deleted = await Proposal.deleteMany({
    voteId: vote._id,
    proposerId: { $in: [DUMMY_PROPOSER_ID, LEGACY_DUMMY_PROPOSER_ID] },
  });
  console.log(`Deleted ${deleted.deletedCount} existing dummy proposal(s).`);

  const now = Date.now();
  let inserted = 0;
  for (const domain of domains) {
    for (let i = 0; i < countPerDomain; i++) {
      const doc = {
        proposerId: DUMMY_PROPOSER_ID,
        voteId: vote._id,
        title: `[DEV] ${domain.title} proposal ${i + 1}`,
        summary: `Dummy executive summary for local UI testing in the ${domain.title} domain (${domain.spendingCapAda} ada cap).`,
        metaData: dummyMetaData(domain, i),
        status: "live",
        submittedAt: new Date(now - (inserted + 1) * 60_000),
        version: 1,
        versions: [
          {
            _id: new mongoose.Types.ObjectId(),
            createdAt: new Date(now - (inserted + 1) * 60_000),
          },
        ],
      };
      await Proposal.create(doc);
      inserted++;
    }
    console.log(`  ${domain.title}: ${countPerDomain} dummy proposal(s)`);
  }
  console.log(
    `Inserted ${inserted} dummy proposals across ${domains.length} domains on "${SLUG}".`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => disconnectFromDatabase());
