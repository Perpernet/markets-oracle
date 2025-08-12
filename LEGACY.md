# Legacy (Archived) Modules

This folder documents modules that were identified as not referenced by any runtime entry points (`pages/*`, `pages/api/*`, `components/*`). They were moved under `utils/legacy/` (and `legacy/` for root-level items) to preserve history without deleting code.

How this list was produced
- A repository scan built an import graph including static `import`, side-effect `import`, `export ... from`, dynamic `import()`, and `require()` calls.
- Roots considered reachable: `pages/*`, `components/*`, and `pages/api/*`.
- Framework config files and `types/**/*.d.ts` are ignored by design.

Restoring a file
- Simply move the needed file back to its original location and update imports if necessary.
- Re-run `node scripts/find-orphans.js` to validate reachability.

Notes
- No files were deleted.
- If a module is used indirectly or via runtime strings, update the scanner or add a unit test/import to mark it reachable.


