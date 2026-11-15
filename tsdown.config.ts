import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    localbadge: 'src/cli.ts',
    index: 'src/index.ts',
  },
  format: 'esm',
  fixedExtension: false,
  platform: 'node',
  target: 'node22.22',
  outDir: 'dist',
  clean: true,
  dts: { generator: 'tsgo' },

  // 🚀 Явно запрещаем бандлить эти пакеты
  deps: {
    neverBundle: ['vitest', 'vite', '@vitest/coverage-v8', '@vitest/istanbul-lib-coverage'],
  },
})
