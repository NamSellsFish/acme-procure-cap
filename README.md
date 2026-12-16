# acme-procure-cap

SAP Cloud Application Programming Model (CAP) TypeScript and SAPUI5 TypeScript monorepo prepared as the prerequisite workspace for the GH-600 Module 4 (*Memory, State, and Evaluation*) Unified Example.

## Structure

- `db/` — CDS domain model (`schema.cds`) and CSV seed data (`db/data/`)
- `srv/` — CAP OData V4 service definition (`order-service.cds`), TypeScript handler (`order-service.ts`), and approval threshold validator (`lib/approval-validator.ts`)
- `app/orders-ui/` — SAPUI5 TypeScript workspace (`Component.ts`, `BaseController.ts`, `App.controller.ts`, views, i18n, and pending migration controllers `SupplierList.controller.ts` & `ApprovalHistory.controller.ts`)
- `test/` — `ts-jest` global setup (`setup.ts`) and CAP integration tests (`order-service.test.ts`)

## Local Verification Commands

Note on Windows PowerShell: if script execution policy blocks `npm`/`npx`, invoke `npm.cmd` and `npx.cmd`.

```bash
npm.cmd run cds-typer
npm.cmd run ts-typecheck
npm.cmd run lint
npm.cmd run lint:ui5
npx.cmd jest --ci --coverage --coverageDirectory=coverage
```

## Remaining Manual GitHub & VS Code Prerequisites

Before running the Module 4 Unified Example tutorial steps:

1. Push this repository (`main`) to GitHub (e.g., `NamSellsFish/acme-procure-cap`).
2. Verify VS Code has **GitHub Copilot** enabled and `"chat.includeApplyingInstructions": true` active (pre-configured in `.vscode/settings.json`).
3. In GitHub Repository Settings:
   - Enable **Copilot Memory** (repository or organization level).
   - Enable **Code Scanning** (CodeQL `javascript-typescript` SARIF analysis).
   - Confirm Repository Administrator permissions to later configure Branch Rulesets (`Quantitative Modernization Gate`, `Quantitative Security Scan (SARIF)`, and `CODEOWNERS` review).
4. Create **Issue `#315`** (or map the wave issue number) to anchor `docs/migrations/ts-modernization-state.json` and PR checklists.
