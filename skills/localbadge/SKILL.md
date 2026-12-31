---
name: localbadge
description: Configure and generate repository-local coverage and bundle-size badges with localbadge. Use when setting up localbadge badges; use localbadge-ci for CI integration.
---

# Local badges

Read the installed localbadge version and the project's setup. Reuse the
project's package manager and existing test command. Badge files are generated
locally and do not require hosted badge services.

## Coverage badges

Vitest and @vitest/coverage-v8 must have identical versions, at least 5.1.0.
Coverage measures lines and the badge rounds the result down to a whole
percentage.

Run `localbadge coverage` through the package manager. The default output is
`coverage-badge.svg` in the current directory. To save it elsewhere or change
the filename, use the config below. Add the generated SVG to the README. No
coverage service credentials or uploads are needed.

For persistent settings, create `localbadge.config.ts`:

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
  coverage: {
    fileName: 'coverage',
    badge: { label: 'coverage', color: 'brightgreen', style: 'flat' },
  },
})
```

Coverage settings inherit shared values where supported. For badge color,
`coverage.badge.color` overrides root `badge.color`, then the built-in default.
The root `cwd` controls config discovery and the command's working directory;
`coverage.cwd` controls the Vitest project and the base directory for the SVG.
The CLI supports `--cwd`, `--silent`, `--color`, `--debug-config`, and
`--dry-run`; output directory and filename are configured in the config file.

Use `--debug-config` to inspect values and their sources. `--dry-run` still runs
tests and creates the SVG in memory, but does not create the badge directory or
write the SVG. It does not suppress side effects inside tests.

## Bundle-size badges

The `size` command generates one badge for each named entry in
`bundleSize.entry`. It bundles and minifies each entry and its dependencies with
esbuild, then measures the combined output after gzip or Brotli compression.
The defaults are esbuild and gzip. Configure at least one entry before running
the command.

Add bundle-size settings to `localbadge.config.ts`:

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
  bundleSize: {
    entry: {
      core: './src/index.ts',
      utils: './src/utils.ts',
    },
    compression: 'gzip',
    core: {
      fileName: 'core-size',
      badge: { label: 'core' },
    },
  },
})
```

Run `localbadge size` through the project's package manager. This writes
`.github/badges/core-size.svg` and `.github/badges/utils.svg`; each badge shows
the compressed size for its entry. Entry paths and `outputDir` are relative to
`bundleSize.cwd`, which inherits the shared `cwd` setting.

The command supports `--cwd`, `--silent`, `--color`, `--debug-config`, and
`--dry-run`. Use `--dry-run` to calculate sizes and render the SVGs in memory
without writing files. JavaScript, TypeScript, JSON, text, and CSS entry points
are supported. For other source formats such as Vue, Svelte, or Astro, measure
the already-built output. Bundle-size generation is exposed through the CLI.

## Coverage TypeScript API

```ts
import { generateCoverageBadge, getCoveragePercent, resolveOptions } from 'localbadge'

const options = await resolveOptions()
await generateCoverageBadge(options)
// Alternatively, skip writing the badge:
await generateCoverageBadge(options, { dryRun: true })
// Or retrieve only the numeric line coverage:
const percentage = await getCoveragePercent(options.coverage.cwd || options.cwd)
```
