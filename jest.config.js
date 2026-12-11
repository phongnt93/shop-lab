module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/libs', '<rootDir>/services', '<rootDir>/workers'],
  testMatch: ['**/*.spec.ts'],
  moduleNameMapper: {
    '^@shop/common$': '<rootDir>/libs/common/src/index.ts',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.json' }],
  },
  collectCoverageFrom: [
    'libs/common/src/**/*.ts',
    'services/**/src/**/*.ts',
    'workers/**/src/**/*.ts',
    '!**/main.ts',
  ],
};
