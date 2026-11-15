---
name: localbadge-coverage
description: Generate and customize repository-local Vitest coverage badges with localbadge through its CLI or TypeScript API. Use when adding a coverage SVG to a README or configuring localbadge; use localbadge-ci for release and CI integration.
---

# Local coverage badges

Read the installed localbadge package version and the project's Vitest setup.
Vitest and @vitest/coverage-v8 must have identical versions, at least 5.1.0.
Reuse the project's package manager and tests. Coverage measures lines and the
badge rounds the result down to a whole percentage.

Run `localbadge coverage --output-dir .github/badges --file-name coverage` through
the package manager. Add `![coverage](.github/badges/coverage.svg)` to the README.
No coverage service credentials or uploads are needed.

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

Explicit duplicate values inherit from their nearest ancestor. For example,
coverage.badge.color overrides coverage.color, which overrides root color.
Depth wins across sources; CLI wins at the same depth. Defaults apply last.
The root cwd controls config discovery; coverage.cwd controls tests and output.

Use `--debug-config` to inspect values and their sources. `--dry-run` still runs
tests and creates the SVG in memory, but does not create the badge directory or
write the SVG. It does not suppress side effects inside tests.

For TypeScript integration:

```ts
import { generateBadge, getCoveragePercent, resolveOptions } from 'localbadge'

const options = await resolveOptions()
await generateBadge(options)
// Alternatively, skip writing the badge:
await generateBadge(options, { dryRun: true })
// Or retrieve only the numeric line coverage:
const percentage = await getCoveragePercent(options.coverage.cwd || options.cwd)
```

Do not advertise bundle-size as implemented. It is planned.
