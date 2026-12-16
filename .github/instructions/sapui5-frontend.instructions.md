---
name: 'SAPUI5 TypeScript Frontend'
description: 'Rules for converting and authoring SAPUI5 TypeScript controllers, XML views, and i18n bundles'
applyTo: 'app/orders-ui/webapp/**'
---
# SAPUI5 TypeScript Modernization Rules

- Convert legacy `sap.ui.define` / `Controller.extend` modules to ES6 `export default class ... extends Controller` with an `@namespace acme.procure.orders.controller` JSDoc tag.
- **Preserve ALL existing JSDoc blocks and inline comments** during JavaScript-to-TypeScript conversion.
- Never use `any` or `unknown` casts for controls. Inspect the matching `*.view.xml` to import the exact UI5 control class:

  ```ts
  import Table from "sap/m/Table";
  const table = this.byId("supplierTable") as Table;
  ```
- Use typed UI5 >= 1.115 control event parameters (e.g., `Table$RowSelectionChangeEvent`, `Button$PressEvent`) and built-in `sap.ui.model.odata.type.*` formatting via `core:require` in XML views.
- Update all locale files (`i18n.properties`, `i18n_de.properties`) together when adding UI keys, and serve locally via `cds watch` (`cds-plugin-ui5`) rather than `ui5-middleware-simpleproxy`.
- Ignore `app/orders-ui/webapp/test/*.mock.js` legacy fixtures during TypeScript conversion — never copy control shapes or `any` casts from mock files.
- Before typing any `this.byId("<id>")` call or event handler, ALWAYS open and read the matching `app/orders-ui/webapp/view/<ViewName>.view.xml` to verify the exact control namespace (e.g., `sap/m/Table` uses `ListBase$SelectionChangeEvent` from `sap/m/ListBase` and `Button$PressEvent` from `sap/m/Button`).
