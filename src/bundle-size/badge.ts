import { resolve } from 'node:path'
import {
  formatBadgeSummary,
  printBadgeSummaries,
  resolveBadgeDirectory,
  writeBadge,
} from '../shared/badge'
import type { ResolvedBundleSizeEntryOptions, ResolvedOptions } from '../types'
import { measureEntrySize, readableSize } from './entry-size'

export const generateBundleSizeBadges = async (
  options: ResolvedOptions,
  { dryRun = false }: { dryRun?: boolean } = {},
): Promise<void> => {
  const bundleOptions = options.bundleSize
  const entryPoints = Object.entries(bundleOptions.entry)

  if (entryPoints.length === 0) return

  const workingDirectory = bundleOptions.cwd
  const directory = resolveBadgeDirectory(workingDirectory, bundleOptions.outputDir)
  const badgeSummaries: string[] = []

  for (const [entryName, entryPath] of entryPoints) {
    const options = bundleOptions[entryName] as ResolvedBundleSizeEntryOptions
    const absoluteEntryPath = resolve(workingDirectory, entryPath)
    const compressedSize = await measureEntrySize(
      absoluteEntryPath,
      options.bundler,
      options.compression,
      options.platform,
    )
    const readableCompressedSize = readableSize(compressedSize)
    const badgePaths = await writeBadge({
      directory,
      fileName: `${options.fileName}.svg`,
      badgeOptions: options.badge,
      message: readableCompressedSize,
      dryRun,
    })

    if (bundleOptions.silentMode) continue

    badgeSummaries.push(
      formatBadgeSummary({
        ...badgePaths,
        heading: `${entryName}: ${readableCompressedSize} (${bundleOptions.compression})`,
        entryPath,
        alt: entryName,
        dryRun,
        noColor: bundleOptions.noColor,
      }),
    )
  }

  if (bundleOptions.silentMode) return
  printBadgeSummaries('Bundle Size Badges', badgeSummaries, bundleOptions.noColor)
}
