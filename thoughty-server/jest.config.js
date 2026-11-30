// @ts-check
/**
 * Jest's settings for the unit specs in `src/` (`npm test`, `npx jest`); the real-API contract specs have their own
 * (`test/jest-e2e.json`).
 *
 * Without coverage, ts-jest compiles each file on its own, without type checking (`tsconfig.jest.json`), which takes
 * a run on four cores from 92s to 62s cold and from 100s to 52s warm. Types are checked by
 * `npx tsc --noEmit -p tsconfig.json` (`npm run lint`, and CI's build job), specs included.
 *
 * With coverage (`--coverage`, `npm run test:cov`) it compiles with the type checker, as it always did: file by file,
 * TypeScript cannot tell whether an injected constructor parameter's type is a class, so the decorator metadata of
 * each one gets a `typeof X === "function" ? X : Object` guard, which Istanbul counts as two branches (10,198
 * branches instead of 5,433, and 82% branch coverage instead of 92.7%).
 */
const collectsCoverage = process.argv.some((arg) => arg === '--coverage' || arg === '--coverage=true');

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: 'src',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': collectsCoverage ? 'ts-jest' : ['ts-jest', { tsconfig: '<rootDir>/../tsconfig.jest.json' }],
  },
  collectCoverageFrom: [
    '**/*.(t|j)s',
    '!**/*.spec.ts',
    '!**/*.test-helpers.ts',
    '!**/*.module.ts',
    '!main.ts',
    '!**/index.ts',
    '!**/dto/**',
    '!**/entities/**',
    '!database/data-source.ts',
  ],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^@modules/(.*)$': '<rootDir>/modules/$1',
    '^@common/(.*)$': '<rootDir>/common/$1',
    '^@database/(.*)$': '<rootDir>/database/$1',
  },
};
