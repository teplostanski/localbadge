import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import { generateBundleSizeBadges } from '../src/bundle-size/badge'
import { measureEntrySize } from '../src/bundle-size/entry-size'
import { defaultOptions, defineConfig, resolveOptions } from '../src/config'
import { generateCoverageBadge } from '../src/coverage/badge'
import { getCoveragePercent } from '../src/coverage/coverage'

vi.mock('../src/bundle-size/entry-size', () => ({ measureEntrySize: vi.fn() }))
vi.mock('../src/coverage/coverage', () => ({ getCoveragePercent: vi.fn() }))
const directories: string[] = []

afterEach(async () => {
  vi.restoreAllMocks()
  vi.resetAllMocks()
  await Promise.all(directories.splice(0).map(cwd => rm(cwd, { recursive: true, force: true })))
})

const fixture = async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'localbadge-dry-run-'))
  directories.push(cwd)
  return { ...defaultOptions, cwd }
}

test('dry-run calculates coverage and reports destination without creating directories', async () => {
  const options = await fixture()
  options.coverage = { ...options.coverage, outputDir: 'badges' }
  vi.mocked(getCoveragePercent).mockResolvedValue(87.9)
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  await generateCoverageBadge(options, { dryRun: true })
  expect(getCoveragePercent).toHaveBeenCalledWith(options.cwd)
  expect(log.mock.calls.flat().join(' ')).toContain('Coverage Badge')
  expect(log.mock.calls.flat().join(' ')).toContain('Coverage: 87%')
  expect(log.mock.calls.flat().join(' ')).toContain(
    join(options.cwd, 'badges', 'coverage-badge.svg'),
  )
  expect(await readdir(options.cwd)).toEqual([])
})

test('dry-run preserves an existing badge and normal execution writes an SVG', async () => {
  const options = await fixture()
  const badge = join(options.cwd, 'coverage-badge.svg')
  await writeFile(badge, 'existing badge')
  vi.mocked(getCoveragePercent).mockResolvedValue(95)
  vi.spyOn(console, 'log').mockImplementation(() => {})
  await generateCoverageBadge(options, { dryRun: true })
  expect(await readFile(badge, 'utf8')).toBe('existing badge')
  await generateCoverageBadge(options)
  expect(await readFile(badge, 'utf8')).toContain('<svg')
})

test('dry-run propagates coverage errors without writing a badge', async () => {
  const options = await fixture()
  vi.mocked(getCoveragePercent).mockRejectedValue(new Error('coverage failed'))
  await expect(generateCoverageBadge(options, { dryRun: true })).rejects.toThrow('coverage failed')
  expect(await readdir(options.cwd)).toEqual([])
})

test.each([
  {
    nestedCwd: 'nested',
    nestedOutputDir: 'nested-badges',
    expectedCwd: 'nested',
    expectedOutputDir: 'nested-badges',
  },
  { nestedCwd: '', nestedOutputDir: '', expectedCwd: 'root', expectedOutputDir: 'root-badges' },
  {
    nestedCwd: 'nested',
    nestedOutputDir: '',
    expectedCwd: 'nested',
    expectedOutputDir: 'root-badges',
  },
  {
    nestedCwd: '',
    nestedOutputDir: 'nested-badges',
    expectedCwd: 'root',
    expectedOutputDir: 'nested-badges',
  },
])(
  'uses coverage paths before root paths: $nestedCwd / $nestedOutputDir',
  async ({ nestedCwd, nestedOutputDir, expectedCwd, expectedOutputDir }) => {
    const options = await fixture()
    const root = options.cwd
    options.cwd = join(root, 'root')
    options.outputDir = 'root-badges'
    options.coverage = {
      ...options.coverage,
      cwd: nestedCwd ? join(root, nestedCwd) : '',
      outputDir: nestedOutputDir,
    }
    vi.mocked(getCoveragePercent).mockResolvedValue(90)
    const log = vi.spyOn(console, 'log').mockImplementation(() => {})
    await generateCoverageBadge(options, { dryRun: true })
    expect(getCoveragePercent).toHaveBeenCalledWith(join(root, expectedCwd))
    expect(log.mock.calls.flat().join(' ')).toContain(
      join(root, expectedCwd, expectedOutputDir, 'coverage-badge.svg'),
    )
    await generateCoverageBadge(options)
    expect(
      await readFile(join(root, expectedCwd, expectedOutputDir, 'coverage-badge.svg'), 'utf8'),
    ).toContain('<svg')
  },
)

test('writes bundle badges with individual names and inherited styles', async () => {
  const { cwd } = await fixture()
  const options = await resolveOptions(
    defineConfig({
      cwd,
      silentMode: true,
      bundleSize: {
        entry: { main: './main.ts', 'my utils': './utils.ts' },
        badge: { color: 'green', style: 'flat-square' },
        main: { label: 'core', color: 'blue', fileName: 'core-size' },
      },
    }),
  )
  vi.mocked(measureEntrySize).mockResolvedValue(1000)
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  await generateBundleSizeBadges(options)
  expect(log).not.toHaveBeenCalled()
  expect((await readdir(cwd)).sort()).toEqual(['core-size.svg', 'my utils.svg'])
  expect(await readFile(join(cwd, 'core-size.svg'), 'utf8')).toContain('core')
  expect(await readFile(join(cwd, 'my utils.svg'), 'utf8')).toContain('my utils')
  expect(vi.mocked(measureEntrySize).mock.calls).toEqual([
    [resolve(cwd, './main.ts'), 'esbuild', 'gzip'],
    [resolve(cwd, './utils.ts'), 'esbuild', 'gzip'],
  ])
})

test('uses entry keys as HTML and Markdown alt text despite a custom label', async () => {
  const { cwd } = await fixture()
  const options = await resolveOptions(
    defineConfig({
      cwd,
      noColor: true,
      bundleSize: {
        entry: { main: './main.ts', utils: './utils.ts' },
        main: { label: 'custom label', fileName: 'custom-file' },
      },
    }),
  )
  vi.mocked(measureEntrySize).mockResolvedValue(1000)
  const log = vi.spyOn(console, 'log').mockImplementation(() => {})
  await generateBundleSizeBadges(options, { dryRun: true })
  expect(log.mock.calls.filter(([message]) => String(message).trim())).toHaveLength(1)
  const output = log.mock.calls.flat().join(' ')
  expect(output).toContain('Bundle Size Badges')
  expect(output).toContain('main: 1 kB (gzip)')
  expect(output).toContain('utils: 1 kB (gzip)')
  expect(output).toContain('![utils](utils.svg)')
  expect(output).toContain('Dry run: badge would be written to:')
  expect(await readdir(cwd)).toEqual([])
  expect(output).toContain('![main](custom-file.svg)')
  expect(output).toContain('alt="main"')
  expect(output).not.toContain('alt="custom label"')
})
