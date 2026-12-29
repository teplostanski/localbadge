import {
  formatBadgeSummary,
  printBadgeSummaries,
  resolveBadgeDirectory,
  writeBadge,
} from '../shared/badge'
import type { ResolvedOptions } from '../types'
import { getCoveragePercent } from './coverage'

export const generateCoverageBadge = async (
  options: ResolvedOptions,
  { dryRun = false }: { dryRun?: boolean } = {},
): Promise<void> => {
  const coverageOptions = options.coverage
  const workingDirectory = coverageOptions.cwd || options.cwd || process.cwd()
  const directory = resolveBadgeDirectory(
    workingDirectory,
    coverageOptions.outputDir || options.outputDir,
  )
  const coveragePercent = Math.floor(await getCoveragePercent(workingDirectory))
  const badgePaths = await writeBadge({
    directory,
    fileName: `${coverageOptions.fileName}.svg`,
    badgeOptions: coverageOptions.badge,
    message: `${coveragePercent}%`,
    dryRun,
  })

  if (coverageOptions.silentMode) return

  const summary = formatBadgeSummary({
    ...badgePaths,
    heading: `Coverage: ${coveragePercent}%`,
    alt: coverageOptions.badge.label,
    dryRun,
    noColor: coverageOptions.noColor,
  })
  printBadgeSummaries('Coverage Badge', [summary], coverageOptions.noColor)
}
