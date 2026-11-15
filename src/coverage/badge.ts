import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { makeBadge } from 'badge-maker'
import boxen from 'boxen'
import pc from 'picocolors'
import type { ResolvedOptions } from '../types'
import { getCoveragePercent } from './coverage'

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

export const generateBadge = async (
  options: ResolvedOptions,
  { dryRun = false }: { dryRun?: boolean } = {},
): Promise<void> => {
  const cwd = options.coverage.cwd || options.cwd || process.cwd()
  const pct = Math.floor(await getCoveragePercent(cwd))

  const svg = makeBadge({
    label: options.coverage.badge.label,
    message: `${pct}%`,
    color: options.coverage.badge.color,
    labelColor: options.coverage.badge.labelColor,
    style: options.coverage.badge.style,
  })

  const rawDir = options.coverage.outputDir || options.outputDir
  const dirParts = rawDir.split(/[\\/]+/).filter(Boolean)

  if (dirParts.includes('..')) {
    throw new Error('"outputDir" must not contain ".."')
  }

  const outputDir = path.join(cwd, ...dirParts)
  const fileName = `${options.coverage.fileName}.svg`

  if (!dryRun) {
    await mkdir(outputDir, { recursive: true })
    await writeFile(path.join(outputDir, fileName), svg, 'utf8')
  }

  if (options.coverage.silentMode) return

  const color = pc.createColors(!options.coverage.noColor)

  const markdownPath = [...dirParts, fileName].join('/')
  const safePath = escapeHtml(markdownPath)
  const safeLabel = escapeHtml(options.coverage.badge.label)

  const hint = `
${dryRun ? `Dry run: coverage ${pct}%. Badge would be written to:` : 'Coverage badge created at:'}
${color.cyan(color.underline(`${outputDir}/${fileName}`))}

${color.gray('Markdown:')}
${color.blue('!')}[${options.coverage.badge.label}]${color.cyan(`(${color.redBright(markdownPath)})`)}

${color.gray('HTML:')}
<${color.blue('img')} ${color.red('src')}=${color.yellow(`"${safePath}"`)} ${color.red('alt')}=${color.yellow(`"${safeLabel}"`)}>
`

  console.log(
    boxen(hint, {
      borderStyle: 'round',
      borderColor: 'cyan',
      padding: { left: 2, right: 2 },
    }),
  )
}
