#!/usr/bin/env node
import { resolve } from 'node:path'
import { defineCommand, runMain } from 'citty'
import pc from 'picocolors'
import pkg from '../package.json' with { type: 'json' }
import { measureEntrySize } from './bundle-size/entry-size'
import { defaultOptions, resolveOptionsWithSources } from './config'
import { generateCoverageBadge } from './coverage/badge'
import type { CliOverrides, ResolvedBundleSizeEntryOptions } from './types'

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
    'no-color': {
      type: 'boolean',
      description: `Disable cli output colors ${pc.dim(`(Default: ${defaultOptions.coverage.noColor})`)}`,
    },
    'debug-config': {
      type: 'enum',
      description: 'Select debug config output',
      options: ['sources', 'resolved', 'all'],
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
        noColor: args['no-color'],
      },
    }

    try {
      const { options, resolvedSettings } = await resolveOptionsWithSources(overrides)
            const mode = args['debug-config']

      if (mode === 'sources' || mode === 'all') {
        console.log('Config sources:')
        console.table(resolvedSettings)
      }

      if (mode === 'resolved' || mode === 'all') {
        console.log('Resolved config:')
        console.dir(options, { depth: null, colors: true })
      }
      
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
    'no-color': {
      type: 'boolean',
      description: `Disable cli output colors ${pc.dim(`(Default: ${defaultOptions.bundleSize.noColor})`)}`,
    },
    'debug-config': {
      type: 'enum',
      description: 'Select debug config output',
      options: ['sources', 'resolved', 'all'],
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
        noColor: args['no-color'],
      },
    }

    try {
      const { options, resolvedSettings } = await resolveOptionsWithSources(overrides)
      const mode = args['debug-config']

      if (mode === 'sources' || mode === 'all') {
        console.log('Config sources:')
        console.table(resolvedSettings)
      }

      if (mode === 'resolved' || mode === 'all') {
        console.log('Resolved config:')
        console.dir(options, { depth: null, colors: true })
      }

      const workingDirectory = options.bundleSize.cwd || options.cwd || process.cwd()
      for (const [name, entry] of Object.entries(options.bundleSize.entry)) {
        console.log(`Entry ${name}: ${entry}`)
        const entryOptions = options.bundleSize[name] as ResolvedBundleSizeEntryOptions

        await measureEntrySize(
          resolve(workingDirectory, entry),
          entryOptions.bundler,
          entryOptions.compression,
        )
      }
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
