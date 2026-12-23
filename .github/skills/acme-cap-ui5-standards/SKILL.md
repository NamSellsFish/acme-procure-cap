---
name: acme-cap-ui5-standards
description: Architecture, TypeScript, OData V4, XSUAA, and state-continuity conventions for acme-procure-cap.
---

# ACME Procurement CAP & SAPUI5 Standards

Use these rules whenever auditing issues, pull requests, or repository status in `acme-procure-cap`.

## CAP Backend (`db/`, `srv/`, `test/`)
- Import CAP runtime APIs through `@sap/cds` only (never `@sap/cds/apis/*`).
- Use generated types from `@cap-js/cds-typer` (`#cds-models/...`).
- Enforce `validateApprovalThreshold` in `srv/lib/approval-validator.ts` (`MAX_AUTO_APPROVE_EUR = 10000`, `EUR` only); flag any reference to removed `srv/handlers/legacy-order-helper.ts`.
- Verify OData V4 authorization on `OrderService.Suppliers` keeps `@restrict: [{ grant: ['READ', 'evaluateSupplierRisk'], to: 'ProcurementViewer' }]` aligned with `xs-security.json`.

## SAPUI5 Frontend (`app/orders-ui/webapp/`)
- Require strict SAPUI5 TypeScript (`@sapui5/types`): zero `: any`, zero `as any`, zero `sap.ui.define(`, and zero `Controller.extend(`.
- Confirm UI5 changes pass `npm run lint:ui5` and keep `i18n.properties` and `i18n_de.properties` keys paired.

## State Continuity & Protected Files
- Check `docs/migrations/ts-modernization-state.json` (`waveId: "cap-ui5-ts-wave-2026"`) before flagging migration progress; `ApprovalHistory.controller.ts` is the remaining pending module.
- Flag any unexpected edits to `xs-security.json`, `mta.yaml`, `.github/**`, or `docs/migrations/**` for mandatory review by the path owners declared in `.github/CODEOWNERS` (read `.github/CODEOWNERS` directly to resolve current reviewers rather than hardcoding usernames).
