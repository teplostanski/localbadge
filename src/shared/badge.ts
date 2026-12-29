import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { makeBadge } from 'badge-maker'
import boxen from 'boxen'
import pc from 'picocolors'
import type { BadgeOptions } from '../types'

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export const resolveBadgeDirectory = (workingDirectory: string, configuredDirectory: string) => {
  const directorySegments = configuredDirectory.split(/[\\/]+/).filter(Boolean)
  if (directorySegments.includes('..')) {
    throw new Error('"outputDir" must not contain ".."')
  }
  return {
    outputDirectory: path.join(workingDirectory, ...directorySegments),
    directorySegments,
  }
}

type BadgeDirectory = ReturnType<typeof resolveBadgeDirectory>

export const writeBadge = async ({
  directory,
  fileName,
  badgeOptions,
  message,
  dryRun,
}: {
  directory: BadgeDirectory
  fileName: string
  badgeOptions: BadgeOptions
  message: string
  dryRun: boolean
}) => {
  const badgeSvg = makeBadge({
    label: badgeOptions.label,
    message,
    color: badgeOptions.color,
    labelColor: badgeOptions.labelColor,
    style: badgeOptions.style,
  })
  const outputPath = path.join(directory.outputDirectory, fileName)
  if (!dryRun) {
    await mkdir(directory.outputDirectory, { recursive: true })
    await writeFile(outputPath, badgeSvg, 'utf8')
  }
  return {
    outputPath,
    relativeBadgePath: [...directory.directorySegments, fileName].join('/'),
  }
}

export const formatBadgeSummary = ({
  heading,
  entryPath,
  outputPath,
  relativeBadgePath,
  alt,
  dryRun,
  noColor,
}: {
  heading: string
  entryPath?: string
  outputPath: string
  relativeBadgePath: string
  alt: string
  dryRun: boolean
  noColor?: boolean
}): string => {
  const colors = pc.createColors(!noColor)
  return [
    colors.bold(heading),
    ...(entryPath === undefined ? [] : [`${colors.gray('Entry:')} ${entryPath}`]),
    dryRun ? 'Dry run: badge would be written to:' : 'Badge created at:',
    colors.cyan(colors.underline(outputPath)),
    '',
    colors.gray('Markdown:'),
    `![${alt}](${relativeBadgePath})`,
    '',
    colors.gray('HTML:'),
    `<img src="${escapeHtml(relativeBadgePath)}" alt="${escapeHtml(alt)}">`,
  ].join('\n')
}

export const printBadgeSummaries = (
  title: string,
  summaries: string[],
  noColor?: boolean,
): void => {
  console.log('\n')
  console.log(
    boxen(summaries.join('\n\n'), {
      title,
      titleAlignment: 'left',
      borderStyle: 'round',
      borderColor: noColor ? undefined : 'cyan',
      padding: { left: 2, right: 2 },
    }),
  )
}
