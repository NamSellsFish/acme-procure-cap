# acme-procure-cap

Shared SAP Cloud Application Programming Model (CAP) TypeScript and SAPUI5 TypeScript monorepo prepared for GH-600 exercises (Modules 2, 4, and 5).

## Structure

- `db/` — CDS domain model (`schema.cds`) and CSV seed data (`db/data/`)
- `srv/` — CAP OData V4 service definition (`order-service.cds`), TypeScript handler (`order-service.ts` with optional `./risk-service` handler discovery), and approval threshold validator (`lib/approval-validator.ts`)
- `app/orders-ui/` — SAPUI5 TypeScript workspace (`Component.ts`, `BaseController.ts`, `App.controller.ts`, `SupplierList.controller.ts`, `ApprovalHistory.controller.ts`, XML views, and i18n bundles)
- `test/` — `ts-jest` global setup (`setup.ts`) and CAP integration tests (`order-service.test.ts`)
- `docs/migrations/` — Resumable state checkpoint for Module 4 (`ts-modernization-state.json`)
- `xs-security.json` & `mta.yaml` — Protected SAP BTP XSUAA security and Multi-Target Application descriptors
- `.devcontainer/devcontainer.json` — Containerized Node.js 20 LTS runtime with GitHub CLI and Copilot/CDS extensions

## Installed Local Prerequisites

### Module 4 (*Memory, State, and Evaluation*)
- `@sap/cds`, `@sap/cds-dk`, `@cap-js/cds-types`, `@cap-js/cds-typer`, `@sap/eslint-plugin-cds`, `cds-plugin-ui5`, `ts-jest`
- `@sapui5/types`, `@ui5/cli`, `@ui5/linter`, `ui5-tooling-transpile`

### Module 5 (*Multi-Agent systems and orchestration*)
- `@github/copilot-sdk` — programmatic `CopilotClient` and `customAgents` orchestration
- `@github/copilot` — local Copilot CLI binary (`npx.cmd copilot`)
- `tsx` — runs TypeScript orchestration scripts directly (`npx.cmd tsx scripts/orchestrate-supplier-risk.ts`)
- `xs-security.json`, `mta.yaml`, and updated `.github/CODEOWNERS` — protected BTP descriptors
- `.devcontainer/devcontainer.json` — containerized Node.js 20 LTS dev environment
- `.gitignore` ignores `artifacts/task-locks.json` and `.worktrees/` while keeping `artifacts/orchestration-*.json` trackable for CI audit checks

## Local Verification Commands

Note on Windows PowerShell: if script execution policy blocks `npm`/`npx`, invoke `npm.cmd` and `npx.cmd`.

```bash
npm.cmd run cds-typer
npm.cmd run ts-typecheck
npm.cmd run lint
npm.cmd run lint:ui5
npx.cmd jest --ci --coverage --coverageDirectory=coverage
npx.cmd tsx --version
npx.cmd copilot --version
```

## Remaining Manual Checklist Before Module 5 Tutorial

1. Authenticate the Copilot CLI runtime (`npx.cmd copilot` / login), or run the orchestration script inside the Dev Container (`.devcontainer/devcontainer.json`) or an authenticated GitHub Actions runner.
2. Commit and push the updated prerequisite baseline on `main` to `origin` (`https://github.com/NamSellsFish/acme-procure-cap.git`).
3. Open **Issue `#512`** (or note your issue number) on GitHub for the Supplier Risk Score Card & `evaluateSupplierRisk()` feature.
4. Once `.github/workflows/multi-agent-isolation-gate.yml` is pushed during the tutorial, add `Multi-Agent Isolation & Correlated Audit Gate` and `CODEOWNERS` review to your `main` Branch Ruleset (and optionally enable GitHub Merge Queue).
