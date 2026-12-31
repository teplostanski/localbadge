#!/usr/bin/env node
import { defineCommand, runMain } from 'citty'
import pc from 'picocolors'
import pkg from '../package.json' with { type: 'json' }
import { generateBundleSizeBadges } from './bundle-size/badge'
import { defaultOptions, type ResolvedSetting, resolveOptionsWithSources } from './config'
import { generateCoverageBadge } from './coverage/badge'
import type { CliOverrides, ResolvedOptions } from './types'

const debugOptions = ['sources', 'resolved', 'all'] as const
type Debug = (typeof debugOptions)[number]

const printDebugConfig = (
  mode: Debug | undefined,
  options: ResolvedOptions,
  resolvedSettings: ResolvedSetting[],
) => {
  if (mode === 'sources' || mode === 'all') {
    console.log('Config sources:')
    console.table(resolvedSettings)
  }

  if (mode === 'resolved' || mode === 'all') {
    console.log('Resolved config:')
    console.dir(options, { depth: null, colors: true })
  }
}

const coverage = defineCommand({
  meta: { name: 'coverage', description: 'coverage command', alias: 'cov' },
  args: {
    cwd: {
      type: 'string',
      description: `Project root ${pc.dim(`(Default: process.cwd())`)}`,
      valueHint: 'dir',
    },
    silent: {
      type: 'boolean',
      description: `Suppress output ${pc.dim(`(Default: ${defaultOptions.coverage.silentMode})`)}`,
    },
    color: {
      type: 'boolean',
      description: 'Enable cli output colors',
      default: true,
    },
    'debug-config': {
      type: 'enum',
      description: 'Select debug config output',
      options: [...debugOptions],
    },
    'dry-run': {
      type: 'boolean',
      description: `Run coverage and generate a badge without writing it`,
    },
  },
  run: async ({ args }) => {
    const overrides: CliOverrides = {
      cwd: args.cwd,
      coverage: {
        silentMode: args.silent,
        noColor: !args.color,
      },
    }

    try {
      const { options, resolvedSettings } = await resolveOptionsWithSources(overrides)

      const mode = args['debug-config']
      printDebugConfig(mode, options, resolvedSettings)

      await generateCoverageBadge(options, { dryRun: args['dry-run'] })
    } catch (error) {
      console.error(pc.red(`Error: ${(error as Error).message}`))
      process.exit(1)
    }
  },
})

const size = defineCommand({
  meta: { name: 'size', description: 'Inspect esbuild output for configured entries' },
  args: {
    cwd: {
      type: 'string',
      description: `Project root ${pc.dim(`(Default: process.cwd())`)}`,
      valueHint: 'dir',
    },
    silent: {
      type: 'boolean',
      description: `Suppress localbadge output ${pc.dim(`(Default: ${defaultOptions.bundleSize.silentMode})`)}`,
    },
    color: {
      type: 'boolean',
      description: 'Enable cli output colors',
      default: true,
    },
    'debug-config': {
      type: 'enum',
      description: 'Select debug config output',
      options: [...debugOptions],
    },
    'dry-run': {
      type: 'boolean',
      description: `Run esbuild without writing output files`,
    },
  },
  run: async ({ args }) => {
    const overrides: CliOverrides = {
      cwd: args.cwd,
      bundleSize: {
        silentMode: args.silent,
        noColor: !args.color,
      },
    }

    try {
      const { options, resolvedSettings } = await resolveOptionsWithSources(overrides)

      const mode = args['debug-config']
      printDebugConfig(mode, options, resolvedSettings)

      await generateBundleSizeBadges(options, { dryRun: args['dry-run'] })

      //for (const [entryName, entryPath] of Object.entries(options.bundleSize.entry)) {
      //  const entry = options.bundleSize[entryName] as ResolvedBundleSizeEntryOptions
      //  const absoluteEntryPath = resolve(options.bundleSize.cwd, entryPath)
      //  await bundleEntry(absoluteEntryPath, entry.bundler, entry.platform)
      //}
    } catch (error) {
      console.error(pc.red(`Error: ${(error as Error).message}`))
      process.exit(1)
    }
  },
})

const main = defineCommand({
  meta: {
    name: `${pkg.name}`,
    version: `${pkg.version}`,
    description: `${pkg.description}`,
  },
  subCommands: { coverage, size },
})

runMain(main)
