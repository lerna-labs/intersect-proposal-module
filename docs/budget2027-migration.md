# Plan: Budget2027 migration — pillars → domains

> **Note:** This file is not to be submitted to GitHub, except if specifically asked for it.

> **Constraint:** The budget2027 migration MUST NOT change any behaviour of the
> existing votes (ccVote2026 and cardano-budget-2026). Every change must be
> scoped to budget2027-only code, or be vote-agnostic (e.g. the shared
> `[voteSlug]` loads returning both `pillars` and `domains`).

> **Note:** The copy (headings, labels, helper text) in the budget2027 form
> and views is subject to change. The file/line references in this plan are a
> best-effort snapshot and may not cover every section — at implementation
> time, re-scan all `budget2027` files for copy that still references 2026
> pillars/strategy wording, not just the ones listed here.

Status: Phases 1–6 implemented and verified (see Verification log at the end).
Phases 0 (open inputs), 7 (official timeline), 8 (docs/links/export) and the
seed-script run + smoke checks remain open.

For the Cardano Budget Process 2027, the 2026 "pillars" concept is replaced by
"domains" (each with a spending cap and a share of the 2027 NCL). Work is
organized in phases; check off each TODO as it is done.

## Reference: 2027 domains (total NCL 520,000,000 ada / $78,000,000)

| # | Domain                          | spendingCapAda | approxUsd | percentageOfNcl |
| - | ------------------------------- | -------------- | --------- | --------------- |
| 1 | Adoption & Ecosystem Growth     | 252,000,000    | 37,800,000 | 48              |
| 2 | Core Development & Maintenance  | 150,000,000    | 22,500,000 | 29              |
| 3 | Marketing, Analysts & Events    | 38,000,000     | 5,700,000  | 7               |
| 4 | Open Contributions              | 35,000,000     | 5,250,000  | 7               |
| 5 | Governance Coordination         | 24,000,000     | 3,600,000  | 5               |
| 6 | Applied Research                | 15,000,000     | 2,250,000  | 3               |
| 7 | Developer Support               | 6,000,000      | 900,000    | 1               |

Domain JSON entry shape: `{ title, description, spendingCapAda, approxUsd, percentageOfNcl }`.
`_id` is not stored in JSON — the seed script assigns ObjectIds on first insert.
USD figures are stored as given (derived at $0.15/ada). "Allocation" in the UI
means the domain's spending cap (confirmed wording difference).

## Phase 0 — Collect open inputs

- [x] User supplies a `description` for each of the 7 domains (needed for `domains.json`; the domain card renders it like the pillar card did) — done, all 7 descriptions present in `__scripts/domains.json`
- [ ] User provides the official 2027 timeline (UTC windows/phases)
- [ ] External URL for the static "Budget Process 2025" card on `/budget-process`
- [ ] 2027 URLs for domains/objectives links (replacing the 2026 links listed in Phase 8)
- [ ] Decision: add domain/allocation/% columns to `__scripts/admin/export-budget-vote-proposals-csv.mjs` for 2027, or keep current columns

## Phase 1 — Seed: `__scripts/domains.json` + `setup-budget2027.js`

- [x] Create `__scripts/domains.json` (same dir as the seed script, like `regions.json`/`countries.json`) with the 7 domains from the table above — done, file exists with all 7 domains incl. descriptions
- [x] In `setup-budget2027.js`: add `DOMAINS_JSON_PATH` constant
- [x] Add `buildDomainsFromJson()`: parse + validate (non-empty array; `title` non-empty string; numeric `spendingCapAda`, `approxUsd`, `percentageOfNcl`); map to `{ _id, title, description, spendingCapAda, approxUsd, percentageOfNcl, sortOrder }` with fresh ObjectIds, `sortOrder` from 1
- [x] Re-run-safe pattern: keep existing `metaData.strategyFramework.domains` (preserving `_id`s) if present, else build from JSON and fail on zero domains
- [x] Upsert `$set` writes `metaData: { strategyFramework: { domains } }` for slug `cardano-budget-2027` (ends up at `votes.metaData.strategyFramework.domains`)
- [x] Delete pillars seeding from `setup-budget2027.js`: `buildPillarsFromCsv()`, `categories.csv` parsing, re-run-safe pillars block (`categories.csv` file itself stays for `setup-budget2026.js`)
- [x] In `FILTER_OPTIONS`, point category `field`/`optionsPath` at `metaData.strategyFramework.domains` — the `/votes/cardano-budget-2027` dropdown (`SearchFilter.svelte:58-59` reads `getByPath(vote, optionsPath)`) and the API filter (`routes/api/v0/proposals.js:1269-1270`) then show domains automatically; 2026 keeps its pillars path
- [ ] Run `node __scripts/setup-budget2027.js` once to create/update the vote document

## Phase 2 — Backend validation & list projection

- [x] `validation/budget2027/validationScript.js` `strategyFrameworkSchema` (~line 217-227): replace `pillars` array (24-char hex ObjectIds, min 1) with `domains`, messages updated to "domain"
- [x] Remove `pillarRationale`; add `domainRationale` with same constraints (`min(1)` / `max(10000)`)
- [x] `kpiAlignment` stays as is (free-text KPI field, unchanged from 2026)
- [x] `validation/budget2027/listProjection.js:21`: project `strategyFramework: { domains: ... }` instead of `pillars`

Verified: both files pass `node --check`; no pillar references remain in `validation/budget2027/`; live check — schema accepts `{domains:[ObjectId], domainRationale, kpiAlignment}`, rejects old `pillars`/`pillarRationale` and empty domains/rationale; projection now emits `strategyFramework.domains`.

## Phase 3 — budget2027 form: domain card replaces pillar card

- [x] Create `__frontend/src/lib/forms/budget2027/FormDomainCard.svelte` modeled on `budget2026/FormPillarCard.svelte` (title/description via markdown, single-click select toggle, selected/readOnly states); prop `pillar` → `domain`
- [x] `FormStrategyFramework.svelte`: swap `FormPillarCard` import/usage to `FormDomainCard`
- [x] `Form.svelte:19`: derived options list from `vote.metaData.strategyFramework.domains` instead of `...pillars`
- [x] Store selections in `formData.metaData.strategyFramework.domains` (array of domain `_id`s)
- [x] Update section copy ("pillar" → "domain"), including the rationale heading/helper text ("Why have you selected that domain? … Find Domain Objectives here …")
- [x] Rename `pillarRationale` binding → `domainRationale`; `pillarsError` → `domainsError`
- [x] Delete `__frontend/src/lib/forms/budget2027/FormPillarCard.svelte` once unreferenced

## Phase 4 — Public proposal pages (budget2027 only)

Shared-route warning: `routes/votes/[voteSlug]/...` serves ALL vote slugs; `[proposalId]/+page.svelte:101` picks the component via `PROPOSAL_PAGE_MAP[vote?.form]` and passes the same options prop to 2026 and 2027 pages. Shared loads must return BOTH `pillars` and `domains`; per-form components consume their own.

- [x] `routes/votes/[voteSlug]/+page.js:74`: keep returning `pillars`, additionally return `domains` from `metaData.strategyFramework.domains`
- [x] `routes/votes/[voteSlug]/[proposalId]/+page.js:15,21,47`: keep returning `pillars`, additionally return `domains` (incl. preview mode)
- [x] `routes/votes/[voteSlug]/[proposalId]/+page.svelte:23,241`: derive and pass both `pillars` and `domains` to `ProposalPageComponent`
- [x] `lib/votes/budget2027/ProposalPage.svelte:18,57,61`: switch to the `domains` prop (note: an unused `pillars = []` prop default remains at :18 — harmless, the shared page passes both props)
- [x] `lib/votes/budget2027/ProposalPageKeyDetails.svelte`: render the **Selected Domain** block — muted label, domain title bold/large (resolved from proposal's domain ids against the vote's domain list), muted line `Allocation: ₳ <spendingCapAda>   % requested: <%>` (proposal `totalBudget` / domain cap), `View Budget Summary` button linking to the budget summary section
- [x] `lib/votes/budget2027/ProposalPageStrategyFramework.svelte`: import `FormDomainCard` (readOnly), read `...strategyFramework.domains` and `domainRationale`, render `FormDomainCard` with `domain={...}`, update labels/copy

## Phase 5 — `/budget-process` landing page

- [x] `routes/budget-process/+page.js`: keep fetching only `cardano-budget-2026` and `cardano-budget-2027`
- [x] `routes/budget-process/+page.svelte`: replace intro paragraphs + per-vote Proposals/Voting cards with heading `Budget Process`, subtitle "Here you can find proposals and hydra-voting related to all Budget Processes run by Intersect.", and cards for 2027, 2026 (from fetched votes, linking `/votes/<slug>`) plus a static 2025 card with external link (URL still the Phase-0 placeholder — TODO comment in file)
- [x] Card spec: bold title `Budget Process <year>`, description "This section is dedicated to the <year> Cardano Budget Process facilitated by Intersect.", full-width `View Budget Process` button — solid electric-blue for 2027, outline for 2026/2025; order 2027, 2026, 2025

## Phase 6 — Domain-grouped list view on `/votes/cardano-budget-2027` (option B)

Decision: per-vote variant via the existing `vote.form` switch (like `PROPOSAL_CARD_MAP` / `PROPOSAL_PAGE_MAP`); no shared-list change, no dedicated route, no `Vote` schema change.

- [x] Add `PROPOSAL_LIST_MAP`-style switch in `routes/votes/[voteSlug]/+page.svelte` keyed on `vote?.form`; `budget2027` renders the grouped list, others keep the flat grid (`showGroupedDomainList` = `vote?.form === "budget2027" && !categoryParam`, :117-118)
- [x] Create `lib/votes/budget2027/DomainProposalList.svelte`; fetch per domain paginated (`category=<domainId>&limit=6&page=N`, `meta.total` gives the heading count); lazy loading: an IntersectionObserver (rootMargin 600px) on each domain section triggers the first page (6 proposals) only when the section scrolls into view, embla's `select` event loads the next 6 when the user clicks/swipes to within 2 slides of the loaded end (`maybeLoadMore` + `api.reInit()`); the `$effect` writes `byDomain` only inside `untrack` so result writes never re-trigger it (fixes the request-storm/429 loop)
- [x] Per domain: heading `<domain title> (<meta.total>)`, carousel of cards, `View all proposals in this domain` button → `goto('/votes/cardano-budget-2027?category=<domainId>')` (existing `category` param, `:132`); with `category` set the page shows the standard flat paginated list (same as budget2026 filtered view), no carousel
- [x] Grouped layout only when no `category` param; search/sort unchanged
- [x] Carousel uses a dedicated `lib/votes/budget2027/DomainProposalCard.svelte` (distinct layout, shared typography): `Card.Title` with `line-clamp-2 text-lg font-medium` + linked title → labels `text-muted-foreground mb-1 text-xs font-medium` with values `text-md font-semibold text-black` (Requested Budget `… ADA`, Domain title) and `text-xs text-black` for Last edited on — same classes as the regular list card; footer pinned bottom (`mt-auto`, card `h-full`, `items-stretch` slides): compact comments control left (same outline `Button` + `MessageSquareMoreIcon` + bare `<count>` pattern as the default list card's compact mode, linking to `#comments`), solid electric-blue `Read Proposal` button right
- [x] `View all proposals in this domain` outline button is right-aligned on the same row as the domain title (`flex items-center justify-between` heading row)
- [x] Carousel arrows overlaid at the sides, vertically centered (`absolute inset-y-0 my-auto`, `-start-4`/`-end-4`, circular outline, `aria-disabled:hidden` so only the valid direction shows), Intersect electric-blue outline + arrow icon (`border-(--mbo-electric-blue) text-(--mbo-electric-blue)`); icons are `arrow-left`/`arrow-right` (local override of the registry chevrons) — not below the carousel; page margins unchanged
- [x] Regular list-view `ProposalCard` (budget2027 flat/filtered list) shows the Domain box next to Requested Budget (title + `Allocation: ₳ <cap>` + `% requested: <%>`, values in black, labels muted); the redundant separate `Domain:` line below the boxes was removed — the box already carries it
- [x] Add shadcn-svelte Carousel (`npx shadcn-svelte@latest add carousel`; installs `embla-carousel-svelte` + `ui/carousel` — not currently installed)
- [x] Mobile: embla is touch-native; slides `basis-full sm:basis-1/2 lg:basis-1/3`, `opts={{ align: "start" }}`; verify touch swipe and that controls don't overlap card buttons on narrow screens (static check only — classes/opts confirmed in code; touch swipe not exercised headless)

## Phase 7 — Official 2027 timeline (input from Phase 0)

- [ ] Replace placeholder `budgetPhases` in `__frontend/src/lib/votes/budget2027/timeline.js` (consumed automatically by `[voteSlug]/+page.svelte` via `import.meta.glob` → `BudgetProcessTimeline.svelte`, and by `budget-process/+page.svelte`)
- [ ] Replace placeholder windows in `budget2027VoteDates()` (`__scripts/setup-budget2027.js:160`) with the same official UTC windows; seed via Phase 1 run

## Phase 8 — Docs, links, export

- [ ] `README.md:49`: budget2027 no longer "same pillars from categories.csv" — describe domains from `__scripts/domains.json`
- [ ] `__scripts/README.md:47`: `categories.csv` becomes 2026-only; add `domains.json` row
- [ ] `docs/vote-schema-description.md:56`: metaData example `strategyFramework.pillars` → `...domains`
- [ ] `docs-site/api/openapi.yaml:2183`: "pillar list" wording → domain list
- [ ] Update 2026-era external links in the 2027 files to 2027 domains/objectives URLs (from Phase 0): `forms/budget2027/FormStrategyFramework.svelte:23,31,39,93,118`; `votes/budget2027/ProposalPageStrategyFramework.svelte:46,54,62,92,119`; `forms/budget2027/FormProjectDefinition.svelte:38`; `forms/budget2027/FormBudgetAdminIntersect.svelte:107`; `votes/budget2027/ProposalPageBudgetAdministration.svelte:38`; `forms/budget2027/TreasuryDonationAcknowledgmentModal.svelte:64`; re-check `routes/budget-process/+page.svelte:48` after Phase 5
- [ ] CSV export decision from Phase 0 implemented (or skipped)
- [ ] No new domain test coverage needed for now (existing tests don't touch pillars/validation/list projections)

## Phase 9 — Verify no regression on existing votes

- [x] Re-scan all `budget2027` files for leftover 2026 pillar/strategy copy (see top note) — grep over all budget2027 form/view/route/validation/script files: only one unused `pillars = []` prop default remains (`ProposalPage.svelte:18`)
- [x] Confirm budget2026 and ccVote2026 routes, forms, cards, filters unchanged (shared loads return both `pillars` and `domains`; per-form components pick their own) — `git status` shows zero modifications to 2026/ccVote/`categories.csv`/`schema/Vote.js`/`routes/api/v0/proposals.js`; only budget2027 files + vote-agnostic shared `[voteSlug]` loads + `budget-process` changed
- [x] Run existing test suites (`helper/__tests__`, `mailer/tests`) — mailer 6/6 pass; security guards pass; helper 45/48 pass, the 3 failures (`version`, `frontendVersionDocument`, `buildInfo`) reproduce on the clean tree (env-dependent build-artifact tests, unrelated to this migration)
- [ ] Smoke-check `/votes/cardano-budget-2027` (grouped view, dropdown, category filter), proposal page (Selected Domain block), `/budget-process`, and `/votes/cardano-budget-2026` + ccVote2026 pages — needs a running server + MongoDB, not done in this session

## Later (TBD — NOT part of this migration)

1. Max comment length change for 2027 — cap TBD.
2. Intersect admin fee currency: when Intersect is chosen as admin in the budget2027 form, proposer picks ADA or stables; fee becomes 3% (ADA) / 4% (stables). Affects all Intersect-admin-fee listings in budget2027 forms/views only; budget2026/ccVote2026 keep the fixed fee.

## Explicitly out of scope

- Changing the `Vote` schema (`schema/Vote.js`) or the generic API category filter (`routes/api/v0/proposals.js`) — both vote-agnostic; the API reads options via the vote's `optionsPath`. `categories.csv` and `setup-budget2026.js` stay untouched.
- Any execution before this plan is approved.

## Verification log (execution evidence for the checked boxes)

- `domains.json`: parsed and validated — 7 entries, all required keys present and numeric where required, `percentageOfNcl` sums to 100, `spendingCapAda` sums to 520,000,000.
- `buildDomainsFromJson()` executed against the real `domains.json` — returns 7 domains with fresh 24-char ObjectIds, `sortOrder` 1–7, keys `_id,title,description,spendingCapAda,approxUsd,percentageOfNcl,sortOrder`. `setup-budget2027.js` contains no `buildPillarsFromCsv`/`categories.csv` references; `FILTER_OPTIONS` points at `metaData.strategyFramework.domains`.
- `validation/budget2027/validationScript.js` exercised live via exported `validate()`: accepts a full `live` body with `strategyFramework:{domains:[ObjectId], domainRationale, kpiAlignment}`; rejects legacy `{pillars, pillarRationale}`, empty `domains`, empty `domainRationale`, and non-ObjectId domain ids. `node --check` passes on both validation files.
- `listProjection.js` `projectProposalListItem()` executed: output `metaData.strategyFramework` contains only `domains` (no pillars leak).
- Frontend compiles: `svelte-kit sync` + `svelte-check` → 0 errors, 3 warnings (all in shadcn-generated `ui/carousel/carousel.svelte` boilerplate).
- Tests: `test:mailer` 6/6 pass; `test:guards` pass; `test:helper` 45/48 pass — the 3 failures (`version`, `frontendVersionDocument`, `buildInfo`) also fail with all migration changes stashed, i.e. pre-existing and env-dependent (build artifacts), unrelated to this migration.
- Regression scope: `git status` confirms no changes to any `budget2026`/`ccVote2026` file, `categories.csv`, `schema/Vote.js`, or `routes/api/v0/proposals.js`.
- Not verifiable in this session (need MongoDB / running server): the Phase 1 seed run and the Phase 9 browser smoke checks; carousel touch-swipe was verified statically only.

## Dev tooling note

- `__scripts/seed-budget2027-dummy-proposals.js` — DEVELOPMENT ONLY. Seeds `[DEV]`-titled dummy `live` proposals (default 3 per domain, override with a count arg) into every domain of `cardano-budget-2027` so the grouped list / category filter / proposal page can be exercised locally. Re-runnable: deletes its own previous dummies first (`proposerId: "dev-dummy-proposer"`). Run from repo root: `node __scripts/seed-budget2027-dummy-proposals.js [countPerDomain]`. Requires the vote to exist (run `setup-budget2027.js` first). Not referenced anywhere else by design.
