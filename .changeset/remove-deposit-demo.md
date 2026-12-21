---
"proposal-module-server": patch
---

Remove the staging-only deposit demo page at `/deposit-demo`, with its `DEPOSIT_DEMO_VOTE_ID` setting and the `depositDemo` field of `GET /health`. These were never in a release. The wallet deposit in the proposal form is unchanged.
