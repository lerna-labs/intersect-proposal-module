---
"proposal-module-server": minor
---

Add `DEPOSIT_DEMO_VOTE_ID`, the id of the vote the frontend's deposit demo page uses, and serve it as `depositDemo` in `GET /health`, with the network id of the instance's configuration. The page at `/deposit-demo` renders the wallet deposit component against that vote's deposit routes for testing with a real wallet, and answers 404 while the setting is unset. A mainnet instance ignores the setting and answers `depositDemo: null`, so a production instance never serves the page.
