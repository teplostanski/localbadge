#!/usr/bin/env node
import { defineCommand, runMain } from 'citty'
import pc from 'picocolors'
import pkg from '../package.json' with { type: 'json' }
import { defaultOptions, resolveOptionsWithSources } from './config'
import { generateBadge } from './coverage/badge'
import type { Options } from './types'

const coverage = defineCommand({
  meta: { name: 'coverage', description: 'coverage command' },
  args: {
    'output-dir': {
      type: 'string',
      description: `Output directory ${pc.dim(`(Default: cwd)`)}`,
      valueHint: 'dir',
    },
    'file-name': {
      type: 'string',
      description: `Output file name without extension ${pc.dim(`(Default: ${defaultOptions.coverage.fileName})`)}`,
      valueHint: 'name',
    },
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
    label: {
      type: 'string',
      description: `Badge label ${pc.dim(`(Default: ${defaultOptions.coverage.badge.label})`)}`,
      valueHint: 'text',
    },
    color: {
      type: 'string',
      description: `Badge color ${pc.dim(`(Default: ${defaultOptions.coverage.badge.color})`)}`,
    },
    'label-color': {
      type: 'string',
      description: `Badge label color ${pc.dim(`(Default: ${defaultOptions.coverage.badge.labelColor})`)}`,
      valueHint: 'color',
    },
    style: {
      type: 'enum',
      description: `Badge style ${pc.dim(`(Default: ${defaultOptions.coverage.badge.style})`)}`,
      options: ['flat', 'plastic', 'flat-square', 'for-the-badge', 'social'],
      valueHint: 'style',
    },
    mode: {
      type: 'enum',
      description: `Badge style mode ${pc.dim(`(Default: shields-io)`)}`,
      options: ['shields-io'],
    },
    'debug-config': {
      type: 'boolean',
      description: `Print resolved settings and their sources`,
    },
    'dry-run': {
      type: 'boolean',
      description: `Run coverage and generate a badge without writing it`,
    },
  },
  run: async ({ args }) => {
    const overrides: Options = {
      cwd: args.cwd,
      coverage: {
        silentMode: args.silent,
        noColor: args['no-color'],
        outputDir: args['output-dir'],
        fileName: args['file-name'],
        badge: {
          label: args.label,
          color: args.color,
          labelColor: args['label-color'],
          style: args.style,
        },
      },
    }

    try {
      const { options, entries } = await resolveOptionsWithSources(overrides)
      if (args['debug-config']) console.table(entries)
      await generateBadge(options, { dryRun: args['dry-run'] })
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
  subCommands: { coverage },
})

runMain(main)
