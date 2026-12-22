---
"proposal-module-server": patch
---

Refresh `vite` from 8.1.6 to 8.1.7 and `semver` from 7.8.5 to 7.8.6 in the `__frontend` lockfile, and `semver` from 7.8.5 to 7.8.6 in the root lockfile. `vite` 8.1.7 fixes GHSA-p4f5-76q4-ffq7, which affects 8.0.0 up to but not including 8.1.7, and `semver` 7.8.6 fixes GHSA-rfgr-cjwv-66j6, which affects 7.0.0 up to but not including 7.8.6. Both moved within the ranges their parent packages declare.

In `__frontend`, `rolldown` and its platform bindings move from 1.1.5 to 1.1.8 because `vite` 8.1.7 requires `rolldown` `~1.1.7`.

In `docs-site`, refresh `fast-uri` from 3.1.8 to 3.1.9 and add `overrides` for `js-yaml` (`^4.3.2`), `yaml` (`^1.10.3`), `uuid` (`^11.1.1`) and `semver` under `postman-collection` (`^7.8.6`). `openapi-to-postmanv2` 6.3.3 pins `js-yaml` 4.3.0 and `yaml` 1.10.2 exactly, and `postman-collection` 5.3.1 pins `semver` 7.7.1 and `uuid` 8.3.2 exactly. `docs-site` now resolves `js-yaml` 4.3.3, `yaml` 1.10.3, `uuid` 11.1.1 and `semver` 7.8.6. The overrides apply to the documentation site's own install only.
