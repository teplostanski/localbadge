# localbadge

**You need a badge. Why does it need a service?**

Generate SVG badges right in your repository, locally or in GitHub Actions.
No sign-ups, external service tokens, or API rate limits.
Customize colors, labels, and styles in your project.

Your badge lives alongside your README. Displaying it requires no requests to
Codecov, Bundlephobia, or shields.io.

Currently supports **coverage** for Vitest through a CLI and a programmatic API.
**bundle-size** with a CLI and API is planned.

## Quick start

Add `localbadge` to a project using Vitest and `@vitest/coverage-v8`.
Vitest and the coverage provider must have matching versions, at least 5.1.0.

```sh
pnpm add -D localbadge
pnpm exec localbadge coverage --output-dir .github/badges --file-name coverage
```

The command runs your tests, calculates line coverage, and saves an SVG.
Add it to your README:

```md
![coverage](.github/badges/coverage.svg)
```

Run the same command in GitHub Actions. To update the badge in your README,
commit the generated SVG to your repository.

## Configuration

Create `localbadge.config.ts`:

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
  coverage: {
    fileName: 'coverage',
    badge: {
      label: 'coverage',
      color: 'brightgreen',
      labelColor: 'black',
      style: 'flat',
    },
  },
})
```

Duplicate settings inherit from the nearest ancestor. The deeper an explicit
value is defined, the higher its priority. For example:
`coverage.badge.color` > `coverage.color` > `color` > built-in default.
At the same depth, CLI arguments override configuration values.

```sh
pnpm exec localbadge coverage --debug-config
pnpm exec localbadge coverage --dry-run
pnpm exec localbadge coverage --help
```

`--debug-config` shows resolved values and their sources.
`--dry-run` calculates coverage and generates the SVG without writing the badge.

## Programmatic API

```ts
import { generateBadge, resolveOptions } from 'localbadge'

const options = await resolveOptions()
await generateBadge(options)
```

Only need the number? Use `getCoveragePercent()` from `localbadge`.

## Agent skills

The npm package includes skills for configuring coverage badges and integrating
badge generation into CI under `skills/`. Both work from the installed package
without downloading additional instructions.

See [CONTRIBUTING.md](CONTRIBUTING.md) for CI checks, trusted publishing setup,
and the dependency update schedule.
