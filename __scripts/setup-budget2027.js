/**
 * Create or update the Cardano Budget 2027 vote (slug: cardano-budget-2027) with
 * placeholder 2027 UTC windows (mirrors the 2026 schedule, to be replaced with the
 * official 2027 windows once published), deposit options, and domain metadata from
 * budget2027-domains.json.
 *
 * Fill ADMINS with Bech32 stake addresses before running.
 *
 * Usage (repo root): node __scripts/setup-budget2027.js
 */

import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import dotenv from "dotenv";
import mongoose from "mongoose";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "..", ".env.development") });

import { loadEnvironmentVariables } from "../helper/envLoader.js";
loadEnvironmentVariables(path.join(__dirname, ".."));

import { connectToDatabase, disconnectFromDatabase } from "../helper/dbManager.js";
import { isDuplicateKeyError } from "../helper/mongoErrors.js";
import { Vote } from "../schema/Vote.js";

const DOMAINS_JSON_PATH = path.join(__dirname, "budget2027-domains.json");

const SLUG = "cardano-budget-2027";
const TITLE = "Cardano Budget Process 2027";

/** Bech32 stake addresses with vote admin rights. Fill before running. */
const ADMINS = [];

const DEPOSIT_OPTIONS = {
  treasuryDonation: 1_000_000_000,
  depositAddress: "",
  depositAmount: 0,
  walletPathEnabled: true,
  acknowledgement: {
    version: "2027.2",
    text: "Submitting a proposal to the Cardano Budget Process 2027 requires a non-refundable treasury donation of ₳ {treasuryDonation}. The donation is verified on-chain when the proposal goes live: the transaction must carry this vote's message identifier as the last line of its metadata message and have at least 10 confirmations, and the same transaction hash cannot be used for another proposal.",
    checkboxLabel:
      "I understand that a proposal can only go live with a ₳ {treasuryDonation} treasury donation that carries the message identifier in its transaction metadata, and that the donation is non-refundable.",
  },
};

const SORT_OPTIONS = [
  { value: "submittedAt", label: "Submission Date", field: "submittedAt" },
  { value: "title", label: "Proposal Title", field: "title" },
  { value: "totalBudget", label: "Total Budget", field: "metaData.totalBudget" },
  { value: "commentCount", label: "Comment Count", field: "commentCount" },
  { value: "updatedAt", label: "Last Updated", field: "updatedAt" },
];

const FILTER_OPTIONS = [
  {
    param: "status",
    label: "Status",
    field: "status",
    allowedValues: ["live", "withdrawn", "draft"],
    multiple: true,
  },
  {
    param: "category",
    label: "Domains",
    field: "metaData.strategyFramework.domains",
    allowedValues: [],
    multiple: true,
    optionsPath: "metaData.strategyFramework.domains",
  },
];

const SEARCH_OPTIONS = [
  { field: "title", matchType: "like", caseSensitive: false },
  { field: "summary", matchType: "like", caseSensitive: false },
  { field: "proposerId", matchType: "like", caseSensitive: false },
  { field: "metaData.proposerDetails.name", matchType: "like", caseSensitive: false },
  { field: "_id", matchType: "objectId" },
];

/**
 * Read budget2027-domains.json and return the domains array
 * { _id, title, description, spendingCapAda, approxUsd, percentageOfNcl, sortOrder }.
 * Array order defines sortOrder (starting at 1).
 */
function buildDomainsFromJson() {
  let data;
  try {
    data = JSON.parse(readFileSync(DOMAINS_JSON_PATH, "utf8"));
  } catch (e) {
    throw new Error(
      `Could not read/parse budget2027-domains.json at ${DOMAINS_JSON_PATH}: ${e.message}`,
      { cause: e },
    );
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error("budget2027-domains.json must be a non-empty JSON array.");
  }
  return data.map((entry, i) => {
    const title = typeof entry?.title === "string" ? entry.title.trim() : "";
    if (!title) {
      throw new Error(`budget2027-domains.json entry #${i + 1} is missing a non-empty "title".`);
    }
    for (const key of ["spendingCapAda", "approxUsd", "percentageOfNcl"]) {
      if (typeof entry?.[key] !== "number" || !Number.isFinite(entry[key])) {
        throw new Error(`budget2027-domains.json entry "${title}" has invalid numeric "${key}".`);
      }
    }
    return {
      _id: new mongoose.Types.ObjectId().toString(),
      title,
      description: typeof entry.description === "string" ? entry.description : "",
      spendingCapAda: entry.spendingCapAda,
      approxUsd: entry.approxUsd,
      percentageOfNcl: entry.percentageOfNcl,
      sortOrder: i + 1,
    };
  });
}

/**
 * Placeholder Cardano Budget Process 2027 windows (UTC) — same calendar offsets as
 * 2026, shifted to 2027. Replace with the official 2027 windows once published.
 * Proposal Submission: Apr 16 12:00 – May 8 12:00
 * Feedback: Apr 16 12:00 – May 22 12:00
 * Review: May 8 12:00 – May 22 12:00
 * Hydra voting: May 26 12:00 – Jun 12 12:00
 */
function budget2027VoteDates() {
  return {
    submissionStartDate: new Date(Date.UTC(2026, 11, 15, 0, 0, 0)),
    submissionEndDate: new Date(Date.UTC(2027, 0, 5, 23, 59, 59)),
    feedbackStartDate: new Date(Date.UTC(2027, 3, 16, 12, 0, 0)),
    feedbackEndDate: new Date(Date.UTC(2027, 4, 22, 12, 0, 0)),
    reviewStartDate: new Date(Date.UTC(2027, 4, 8, 12, 0, 0)),
    reviewEndDate: new Date(Date.UTC(2027, 4, 22, 12, 0, 0)),
    votingStartDate: new Date(Date.UTC(2027, 4, 26, 12, 0, 0)),
    votingEndDate: new Date(Date.UTC(2027, 5, 12, 12, 0, 0)),
  };
}

function assertChronology(d) {
  const pairs = [
    ["submissionStartDate", "submissionEndDate"],
    ["feedbackStartDate", "feedbackEndDate"],
    ["reviewStartDate", "reviewEndDate"],
    ["votingStartDate", "votingEndDate"],
  ];
  for (const [a, b] of pairs) {
    if (d[a].getTime() >= d[b].getTime()) {
      throw new Error(`${a} must be before ${b}`);
    }
  }
}

async function main() {
  let exitCode = 0;
  try {
    console.log("Connecting to database...");
    const conn = await connectToDatabase();
    if (!conn) {
      throw new Error("Could not connect to MongoDB. Check MONGODB_* in .env");
    }

    const dates = budget2027VoteDates();
    assertChronology(dates);

    const existing = await Vote.findOne({ slug: SLUG }).lean();

    /** Keep existing domain ids on re-run so proposal category refs stay valid; seed from JSON on first insert. */
    let domains;
    if (existing?.metaData?.strategyFramework?.domains?.length) {
      domains = existing.metaData.strategyFramework.domains;
      console.log(`Keeping ${domains.length} existing domain(s) on vote (re-run safe).`);
    } else {
      console.log("Building domains from budget2027-domains.json...");
      domains = buildDomainsFromJson();
      console.log(`Built ${domains.length} domains.`);
    }

    const $set = {
      title: TITLE,
      description: "Cardano Budget Process 2027 facilitated by Intersect.",
      slug: SLUG,
      admins: ADMINS,
      ...dates,
      validationScript: "budget2027/validationScript.js",
      excludeScript: "budget2027/excludeScript.js",
      listProjectionScript: "budget2027/listProjection.js",
      form: "budget2027",
      commentsEnabled: true,
      depositOptions: DEPOSIT_OPTIONS,
      sortOptions: SORT_OPTIONS,
      filterOptions: FILTER_OPTIONS,
      searchOptions: SEARCH_OPTIONS,
      metaData: { strategyFramework: { domains } },
    };

    const vote = await Vote.findOneAndUpdate(
      { slug: SLUG },
      { $set },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true },
    );

    const action = existing ? "updated" : "created";
    console.log(`\n✅ Vote ${action}: ${vote._id}`);
    console.log(`   slug: ${vote.slug}`);
    console.log(
      `   submission: ${dates.submissionStartDate.toISOString()} → ${dates.submissionEndDate.toISOString()}`,
    );
    console.log(
      `   feedback:   ${dates.feedbackStartDate.toISOString()} → ${dates.feedbackEndDate.toISOString()}`,
    );
    console.log(
      `   review:     ${dates.reviewStartDate.toISOString()} → ${dates.reviewEndDate.toISOString()}`,
    );
    console.log(
      `   voting:     ${dates.votingStartDate.toISOString()} → ${dates.votingEndDate.toISOString()}`,
    );
  } catch (e) {
    if (isDuplicateKeyError(e)) {
      console.error(
        `Duplicate Vote.slug conflict while upserting "${SLUG}". Resolve existing duplicates, then retry.`,
      );
    }
    console.error(e);
    exitCode = 1;
  } finally {
    await disconnectFromDatabase();
    process.exit(exitCode);
  }
}

main();
