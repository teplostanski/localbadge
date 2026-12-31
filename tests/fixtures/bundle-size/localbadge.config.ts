import { defineConfig } from '../../../src'

export default defineConfig({
  bundleSize: {
    entry: {
      javascript: './entries/javascript.js',
      typescript: './entries/typescript.ts',
      styles: './entries/styles.css',
      config: './entries/config.json',
      message: './entries/message.txt',
    },
    javascript: {
      bundler: 'esbuild',
    },
  },
})
