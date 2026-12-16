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
