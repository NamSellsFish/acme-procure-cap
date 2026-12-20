/** @type {import('jest').Config} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  globalSetup: "./test/setup.ts",
  testPathIgnorePatterns: ["<rootDir>/.worktrees/", "/node_modules/"],
  modulePathIgnorePatterns: ["<rootDir>/.worktrees/"],
  testMatch: ["**/test/**/*.test.ts"],
  moduleNameMapper: {
    "^#cds-models/(.*)$": "<rootDir>/@cds-models/$1"
  },
  collectCoverageFrom: ["srv/**/*.ts", "!srv/**/*.d.ts"]
};
