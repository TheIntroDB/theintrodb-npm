// SPDX-License-Identifier: MIT
// Copyright (C) 2026 TheIntroDB

// jest transpiles with SWC and type-checks are a separate `tsc --noEmit`
// (`pnpm typecheck`), so the transform only has to strip types: TypeScript 7
// no longer ships the JavaScript compiler API ts-jest needs.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/test/**/*.spec.ts'],
  collectCoverageFrom: ['<rootDir>/src/**/*.ts', '!<rootDir>/src/index.ts'],
  transform: {
    '^.+\\.[tj]sx?$': [
      '@swc/jest',
      {
        jsc: {
          parser: { syntax: 'typescript' },
          target: 'es2020',
        },
        module: { type: 'commonjs' },
      },
    ],
  },
};
