# Repository Engineering Standards (`acme-procure-cap`)

- Language: Strict TypeScript across both `srv/` (SAP CAP) and `app/orders-ui/` (SAPUI5); do NOT introduce `: any` or `as any`.
- Always run `npm run ts-typecheck` (`tsc --noEmit`) and `npm test` before marking work ready for review.
- State & Continuity: Check `docs/migrations/ts-modernization-state.json` and the active PR checklist before editing; skip modules already listed in `completedModules`.
- Memory Hygiene: Never store SAP BTP credentials, destinations, or tokens in instructions, memory, or state files. Verify any remembered file paths against the active branch before acting.
