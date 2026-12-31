# localbadge

**Generate dynamic project badges locally.**

Bundlephobia rate-limits requests, Codecov asks for repository access, and even a simple badge can mean adding Shields.io to the mix. That can leave your README showing `rate limited by upstream service`, while reporting coverage means connecting another service and running your tests separately in CI.

`localbadge` generates badges right in your project. Choose which metrics to display and customize their labels, colors, and style. No accounts or chain of online services required.

## Contents

- [Installation](#installation)
- [Shared configuration](#shared-configuration)
- [Coverage](#coverage)
  - [Command](#command)
  - [Configuration](#configuration)
  - [Programmatic API](#programmatic-api)
- [Bundle size](#bundle-size)
  - [Command](#command-1)
  - [Configuration](#configuration-1)
  - [Programmatic API](#programmatic-api-1)

## Installation

Add localbadge to your devDependencies:

```sh
npm add -D localbadge
```

## Shared configuration

Create `localbadge.config.ts` in your project root:

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
})
```

In addition to TypeScript, configuration files with the `.mts`, `.cts`, `.js`, `.mjs`, `.cjs`, and `.json` extensions are supported.

Top-level settings apply to all badges. Badge appearance is configured separately for each command. All options are optional.

| Option       | Default         | Description                                                                                                              |
| ------------ | --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `cwd`        | `process.cwd()` | Working directory for commands. The config is loaded from the current directory or the directory passed with `--cwd`.    |
| `outputDir`  | `''`            | Directory for SVG files, relative to the working directory. An empty string saves files in the working directory itself. |
| `silentMode` | `false`         | Suppresses localbadge's final output.                                                                                    |
| `noColor`    | `false`         | Disables color in localbadge's output.                                                                                   |

## Coverage

Generates a badge showing line coverage. Tests are run with Vitest.

You need `vitest` and `@vitest/coverage-v8` at the same version, 5.1.0 or later. Install them if they are not already in your project:

```sh
npm add -D vitest @vitest/coverage-v8
```

### Command

Add a script to the `scripts` section of `package.json`:

```json
{
  "scripts": {
    "badge:coverage": "localbadge coverage"
  }
}
```

Or run it directly with `npx`:

```sh
npx localbadge coverage
```

> [!NOTE]
> Without a config file, the command saves `coverage-badge.svg` in the current directory.

| Flag                    | Description                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <dir>`           | Sets the command's working directory.                                                                                                    |
| `--silent`              | Suppresses localbadge's final output. It does not hide the `--debug-config` table.                                                       |
| `--color`               | Enables colored output. It defaults to `true`; use `--no-color` to disable colors.                                                       |
| `--dry-run`             | Generates the badge without writing files to disk.                                                                                       |
| `--debug-config <mode>` | Prints config details. `sources` shows a table of settings, values, and sources; `resolved` shows the resolved config; `all` shows both. |
| `--help`                | Shows command help.                                                                                                                      |

CLI options take precedence over the corresponding config values.

### Configuration

Options under `coverage` take precedence over shared options.

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
  coverage: {
    fileName: 'coverage',
    badge: {
      label: 'coverage',
      color: 'brightgreen',
      labelColor: 'gray',
      style: 'flat-square',
    },
  },
})
```

This config saves `.github/badges/coverage.svg`. Add it to your README like this:

```md
![coverage](.github/badges/coverage.svg)
```

| Option             | Default                                             | Description                                                            |
| ------------------ | --------------------------------------------------- | ---------------------------------------------------------------------- |
| `cwd`              | Shared `cwd`                                        | Vitest project directory and base directory for saving the badge.      |
| `outputDir`        | Shared `outputDir`                                  | Directory for the SVG, relative to the working `cwd`.                  |
| `fileName`         | `'coverage-badge'`                                  | File name without the `.svg` extension.                                |
| `silentMode`       | Shared `silentMode`, otherwise `false`              | Suppresses localbadge's final output.                                  |
| `noColor`          | Shared `noColor`, otherwise `false`                 | Disables color in localbadge's output.                                 |
| `badge.label`      | `'coverage'`                                        | Badge label.                                                           |
| `badge.color`      | Root `badge.color`, if set; otherwise `'green'`     | Color of the percentage section.                                       |
| `badge.labelColor` | Root `badge.labelColor`, if set; otherwise `'gray'` | Color of the label section.                                            |
| `badge.style`      | Root `badge.style`, if set; otherwise `'flat'`      | Style: `flat`, `plastic`, `flat-square`, `for-the-badge`, or `social`. |

### Programmatic API

`resolveOptions` loads the config, applies the supplied options, inheritance, and defaults. `generateCoverageBadge` takes the resolved result:

```ts
import { generateCoverageBadge, resolveOptions } from 'localbadge'

const options = await resolveOptions({
  coverage: {
    fileName: 'coverage',
    badge: { color: 'brightgreen' },
  },
})

await generateCoverageBadge(options)
```

To do a dry run, pass a second argument. Tests still run, but the badge file is not written:

```ts
await generateCoverageBadge(options, { dryRun: true })
```

If you only need the coverage percentage, use `getCoveragePercent`. It runs Vitest and returns the number without rounding. You can pass a `cwd` argument; it defaults to the process working directory:

```ts
import { getCoveragePercent } from 'localbadge'

const percent = await getCoveragePercent()
const packagePercent = await getCoveragePercent('./packages/core')
```

## Bundle size

Generates a separate badge for each entry point in `bundleSize.entry`. Each badge shows the size of the minified bundle, including the code of its dependencies, after compression.

### Entry point and import formats

Entry points can use JavaScript (`.js`, `.mjs`, `.cjs`, `.jsx`), TypeScript (`.ts`, `.mts`, `.cts`, `.tsx`), JSON (`.json`), text (`.txt`), and CSS (`.css`, `.module.css`). These formats are also supported in imports. Other file extensions are supported for size calculation when the import explicitly specifies the `text` or `bytes` type:

```ts
import text from './message.data' with { type: 'text' }
import bytes from './payload.bin' with { type: 'bytes' }
```

For `.scss`, `.sass`, `.vue`, `.svelte`, and `.astro`, use the already-built file as the entry point.

### Command

```sh
npx localbadge size
```

> [!IMPORTANT]
> Configure at least one entry point before running the command.

| Flag                    | Description                                                                                                                              |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `--cwd <dir>`           | Sets the command's working directory.                                                                                                    |
| `--silent`              | Suppresses localbadge's final output. It does not hide the `--debug-config` table.                                                       |
| `--color`               | Enables colored output. It defaults to `true`; use `--no-color` to disable colors.                                                       |
| `--dry-run`             | Generates badges without writing files to disk.                                                                                          |
| `--debug-config <mode>` | Prints config details. `sources` shows a table of settings, values, and sources; `resolved` shows the resolved config; `all` shows both. |
| `--help`                | Shows command help.                                                                                                                      |

CLI options take precedence over the corresponding config values.

### Configuration

```ts
import { defineConfig } from 'localbadge'

export default defineConfig({
  outputDir: '.github/badges',
  bundleSize: {
    bundler: 'esbuild',
    compression: 'brotli',
    entry: {
      main: './src/index.ts',
      utils: './src/utils.ts',
    },
    badge: {
      color: 'green',
      style: 'flat-square',
    },
    main: {
      badge: {
        label: 'core',
        color: 'blue',
      },
      fileName: 'core-size',
    },
  },
})
```

This creates two files: `.github/badges/core-size.svg` with the label `core`, and `.github/badges/utils.svg` with the label `utils`. Both use `flat-square`; `main` is blue and `utils` is green.

| Option                     | Default                                                                                              | Description                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `entry`                    | No entry points                                                                                      | Object mapping entry names to paths. If `bundleSize` is configured, it must contain at least one entry. |
| `bundler`                  | `'esbuild'`                                                                                          | Bundler used to calculate the size. Currently, only `'esbuild'` is implemented.                         |
| `compression`              | `'gzip'`                                                                                             | Compression format: `'gzip'` or `'brotli'`.                                                             |
| `cwd`                      | Shared `cwd`                                                                                         | Command working directory. Relative `entry` and `outputDir` paths are resolved from here.               |
| `outputDir`                | Shared `outputDir`                                                                                   | Directory for SVG files, relative to `cwd`.                                                             |
| `silentMode`               | Shared `silentMode`, otherwise `false`                                                               | Suppresses localbadge's final output.                                                                   |
| `noColor`                  | Shared `noColor`, otherwise `false`                                                                  | Disables color in localbadge's output.                                                                  |
| `badge`                    | Built-in defaults                                                                                    | Shared badge settings for the command: `color`, `labelColor`, and `style`.                              |
| `<entry>.fileName`         | Entry key                                                                                            | File name without the `.svg` extension.                                                                 |
| `<entry>.badge.label`      | Entry key                                                                                            | Label for this badge.                                                                                   |
| `<entry>.badge.color`      | `bundleSize.badge.color`, if set; otherwise root `badge.color`, if set; otherwise `'green'`          | Color of the value section.                                                                             |
| `<entry>.badge.labelColor` | `bundleSize.badge.labelColor`, if set; otherwise root `badge.labelColor`, if set; otherwise `'gray'` | Color of the label section.                                                                             |
| `<entry>.badge.style`      | `bundleSize.badge.style`, if set; otherwise root `badge.style`, if set; otherwise `'flat'`           | Style for this badge.                                                                                   |

For per-entry settings, replace `<entry>` with a key from `entry`, such as `main`.

<!--### Programmatic API-->

## Agent skills

The npm package includes skills for configuring coverage badges and integrating badge generation into CI under `skills/`. Both work from the installed package without downloading additional instructions.

See [CONTRIBUTING.md](CONTRIBUTING.md) for CI checks, trusted publishing setup, and the dependency update schedule.
