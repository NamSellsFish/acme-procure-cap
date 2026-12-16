---
  name: 'SAP CAP TypeScript Backend'
  description: 'Conventions for CDS models, CAP TypeScript service handlers, and ts-jest tests'
  applyTo: 'db/**/*.cds,srv/**/*.ts,test/**/*.ts'
---

# SAP CAP TypeScript Standards

- Import CAP runtime APIs and types through the `@sap/cds` facade only (never import from `@sap/cds/apis/*`).
- Generate model types with `cds-typer` (`#cds-models/...`) and obey `@sap/eslint-plugin-cds` `no-cross-service-import` (never import generated types from one service into another service's implementation).
- Use `srv/lib/approval-validator.ts` for PO threshold validation (the old `srv/handlers/legacy-order-helper.ts` module has been removed).
- Run backend integration tests with `cds.test`, `ts-jest`, and `CDS_TYPESCRIPT=true`.
