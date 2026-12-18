import { api } from "#stores/sessionManager.js";

/**
 * A `request` function for the deposit components, built on the API client: it goes to the
 * module's own origin with the session cookie and resolves `{ ok, status, data }` for every HTTP
 * status, with the refusal's `code` and `message` in `data`.
 *
 * @param {typeof fetch} fetchFn
 * @returns {(path: string, init?: { method?: string, body?: object }) => Promise<{ ok: boolean, status: number, data: any }>}
 */
export function createDepositRequest(fetchFn) {
  return async (path, { method = "GET", body } = {}) => {
    let networkError;
    const recording = async (...args) => {
      try {
        return await fetchFn(...args);
      } catch (err) {
        networkError = err;
        throw err;
      }
    };
    try {
      const response = await api.fetch(recording, path, {
        method,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
      return { ok: true, status: response.status, data: await response.json().catch(() => null) };
    } catch (err) {
      if (networkError !== undefined) throw networkError;
      return {
        ok: false,
        status: err.status,
        data: { code: err.body?.code, message: err.body?.message },
      };
    }
  };
}

/**
 * Maps the component's phases to a vote's deposit routes, relative to the API base.
 *
 * @param {string} voteId
 * @returns {(phase: "state" | "prepare" | "witness" | "cancel", ctx?: { intentId?: string }) => string}
 */
export function depositUrlFor(voteId) {
  const base = `/votes/${voteId}/deposit`;
  return (phase, { intentId } = {}) => {
    if (phase === "state") return base;
    if (phase === "prepare") return `${base}/intents`;
    if (phase === "witness") return `${base}/intents/${intentId}/witness`;
    return `${base}/intents/${intentId}`;
  };
}

/** Groups the digits of a whole number in threes with commas. */
function groupDigits(whole) {
  return whole.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Lovelace as ada, exact, with thousands separators and no trailing zeros: 1000000000 is
 * "1,000" and 1500000 is "1.5". Mirrors `formatAda` in deposit/voteDeposit.js.
 *
 * @param {number|bigint} lovelace
 * @returns {string}
 */
export function formatLovelaceAsAda(lovelace) {
  const n = BigInt(lovelace ?? 0);
  const whole = n / 1_000_000n;
  const frac = n % 1_000_000n;
  const fracText = frac === 0n ? "" : `.${frac.toString().padStart(6, "0").replace(/0+$/, "")}`;
  return `${groupDigits(whole)}${fracText}`;
}

/**
 * The vote's acknowledgement configuration, when complete (mirrors `acknowledgementConfigOf`
 * in deposit/voteDeposit.js): `version`, `text` and `checkboxLabel` all non-empty.
 *
 * @param {object|null|undefined} vote
 * @returns {{ version: string, text: string, checkboxLabel: string }|null}
 */
export function acknowledgementOf(vote) {
  const ack = vote?.depositOptions?.acknowledgement;
  const version = typeof ack?.version === "string" ? ack.version.trim() : "";
  const text = typeof ack?.text === "string" ? ack.text : "";
  const checkboxLabel = typeof ack?.checkboxLabel === "string" ? ack.checkboxLabel : "";
  if (!version || !text.trim() || !checkboxLabel.trim()) return null;
  return { version, text, checkboxLabel };
}

/**
 * Fills the `{treasuryDonation}`, `{depositAmount}` and `{depositAddress}` placeholders (in ada)
 * of a configured acknowledgement template from the vote's deposit options. `{feeCap}` needs the
 * live protocol parameters and is left as-is on the client.
 *
 * @param {string} template
 * @param {object|null|undefined} vote
 * @returns {string}
 */
export function fillAcknowledgementPlaceholders(template, vote) {
  const options = vote?.depositOptions ?? {};
  const map = {
    treasuryDonation: formatLovelaceAsAda(options.treasuryDonation ?? 0),
    depositAmount: formatLovelaceAsAda(options.depositAmount ?? 0),
    depositAddress: String(options.depositAddress ?? ""),
  };
  return String(template).replace(
    /\{(treasuryDonation|depositAmount|depositAddress|feeCap)\}/g,
    (match, key) => (key === "feeCap" ? match : map[key]),
  );
}
