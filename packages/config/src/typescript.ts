/**
 * Shared TypeScript configuration presets
 */

export interface TypeScriptConfig {
  extends?: string;
  compilerOptions?: Record<string, any>;
  include?: string[];
  exclude?: string[];
}

/**
 * Base TypeScript configuration shared across all projects
 */
export const baseTsConfig: TypeScriptConfig = {
  compilerOptions: {
    target: 'ES2020',
    module: 'commonjs',
    lib: ['ES2020'],
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    forceConsistentCasingInFileNames: true,
    resolveJsonModule: true,
    moduleResolution: 'node',
    allowSyntheticDefaultImports: true,
    declaration: true,
    declarationMap: true,
    sourceMap: true,
    noUnusedLocals: true,
    noUnusedParameters: true,
    noImplicitReturns: true,
    noFallthroughCasesInSwitch: true,
    strictNullChecks: true,
    strictFunctionTypes: true,
    strictBindCallApply: true,
    strictPropertyInitialization: true,
    noImplicitThis: true,
    alwaysStrict: true,
  },
};

/**
 * TypeScript configuration for Node.js applications
 */
export const nodeAppTsConfig: TypeScriptConfig = {
  compilerOptions: {
    ...baseTsConfig.compilerOptions,
    outDir: './dist',
    rootDir: './src',
    types: ['node'],
    paths: {
      '@/*': ['./src/*'],
    },
  },
  include: ['src/**/*'],
  exclude: ['node_modules', 'dist', '**/*.test.ts', '**/*.spec.ts'],
};

/**
 * TypeScript configuration for React web applications
 */
export const reactAppTsConfig: TypeScriptConfig = {
  compilerOptions: {
    ...baseTsConfig.compilerOptions,
    target: 'ES2020',
    module: 'ESNext',
    lib: ['ES2020', 'DOM', 'DOM.Iterable'],
    jsx: 'react-jsx',
    moduleResolution: 'bundler',
    allowImportingTsExtensions: true,
    isolatedModules: true,
    noEmit: true,
    types: ['node', 'vite/client'],
    paths: {
      '@/*': ['./src/*'],
    },
  },
  include: ['src/**/*', 'src/**/*.tsx'],
  exclude: ['node_modules', 'dist', 'build', '**/*.test.ts', '**/*.spec.ts'],
};

/**
 * TypeScript configuration for shared packages
 */
export const packageTsConfig: TypeScriptConfig = {
  compilerOptions: {
    ...baseTsConfig.compilerOptions,
    outDir: './dist',
    rootDir: './src',
    composite: true,
    incremental: true,
    types: ['node'],
  },
  include: ['src/**/*'],
  exclude: ['node_modules', 'dist', '**/*.test.ts', '**/*.spec.ts'],
};

/**
 * TypeScript configuration for library packages (for publishing)
 */
export const libraryTsConfig: TypeScriptConfig = {
  compilerOptions: {
    ...baseTsConfig.compilerOptions,
    outDir: './dist',
    rootDir: './src',
    declaration: true,
    declarationMap: true,
    composite: true,
    incremental: true,
    types: ['node'],
    moduleResolution: 'node',
  },
  include: ['src/**/*'],
  exclude: ['node_modules', 'dist', '**/*.test.ts', '**/*.spec.ts', '**/*.stories.ts'],
};

/**
 * TypeScript configuration for test files
 */
export const testTsConfig: TypeScriptConfig = {
  compilerOptions: {
    ...baseTsConfig.compilerOptions,
    types: ['node', 'jest', '@testing-library/jest-dom'],
    noEmit: true,
  },
  include: ['**/*.test.ts', '**/*.spec.ts'],
  exclude: ['node_modules', 'dist'],
};
