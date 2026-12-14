---
"proposal-module-server": patch
---

The release archives now include the `deposit` folder the server imports and `__scripts/admin/ensure-deposit-intent-index.mjs`, so a release built from this code starts. The release workflows also check that every import in the archive resolves to a file in it or to an installed package, and fail the build otherwise.
