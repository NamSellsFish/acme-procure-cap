import cds from "@sap/eslint-plugin-cds";

export default [
  {
    ignores: [
      "node_modules/**",
      "@cds-models/**",
      "coverage/**",
      "results/**",
      "dist/**",
      "gen/**",
      "artifacts/**",
      "scripts/**",
      "app/orders-ui/webapp/test/**"
    ]
  },
  cds.configs.recommended,
  {
    files: ["srv/**/*.js", "srv/**/*.mjs"],
    plugins: {
      "@sap/cds": cds
    },
    rules: {
      "@sap/cds/no-cross-service-import": "error",
      "@sap/cds/no-deep-sap-cds-import": "error"
    }
  }
];
