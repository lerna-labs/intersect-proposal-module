/**
 * Cardano Budget 2027 timeline (UTC), built from the vote's own windows so the page shows the
 * dates the vote stores and the backend enforces. Each environment sets those windows on the
 * vote document; no dates live here.
 *
 * The vote has no fields for the audit, so "Voting Audit" starts 3 days after voting ends and
 * lasts 4 days, the spacing of the 2026 schedule, and "Audited Voting Results" starts when the
 * audit ends and has no end. Voting links are omitted until the 2027 ballot exists.
 * Phases are ordered for display; overlaps resolve by first match.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const AUDIT_STARTS_AFTER_VOTING_MS = 3 * DAY_MS;
const AUDIT_LENGTH_MS = 4 * DAY_MS;

/** @param {unknown} value */
function toDate(value) {
  if (value == null || value === "") return null;
  const d = new Date(/** @type {string | number | Date} */ (value));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * @param {Record<string, unknown> | null | undefined} vote
 * @returns {{ title: string, start: string, end?: string }[] | null} null when a window is missing
 */
export function phasesFromVote(vote) {
  if (!vote) return null;
  const submissionStart = toDate(vote.submissionStartDate);
  const submissionEnd = toDate(vote.submissionEndDate);
  const reviewStart = toDate(vote.reviewStartDate);
  const reviewEnd = toDate(vote.reviewEndDate);
  const votingStart = toDate(vote.votingStartDate);
  const votingEnd = toDate(vote.votingEndDate);
  if (
    !submissionStart ||
    !submissionEnd ||
    !reviewStart ||
    !reviewEnd ||
    !votingStart ||
    !votingEnd
  ) {
    return null;
  }

  const auditStart = new Date(votingEnd.getTime() + AUDIT_STARTS_AFTER_VOTING_MS);
  const auditEnd = new Date(auditStart.getTime() + AUDIT_LENGTH_MS);
  const resultsStart = new Date(auditEnd.getTime() + 1);

  return [
    { title: "Submission", start: submissionStart.toISOString(), end: submissionEnd.toISOString() },
    {
      title: "Final Feedback and Review",
      start: reviewStart.toISOString(),
      end: reviewEnd.toISOString(),
    },
    { title: "Hydra Voting", start: votingStart.toISOString(), end: votingEnd.toISOString() },
    { title: "Voting Audit", start: auditStart.toISOString(), end: auditEnd.toISOString() },
    { title: "Audited Voting Results", start: resultsStart.toISOString() },
  ];
}
