import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import { defaultOptions } from '../src/config'
import { generateBadge } from '../src/coverage/badge'
import { getCoveragePercent } from '../src/coverage/coverage'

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
  await generateBadge(options, { dryRun: true })
  expect(getCoveragePercent).toHaveBeenCalledWith(options.cwd)
  expect(log.mock.calls.flat().join(' ')).toContain('87%')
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
  await generateBadge(options, { dryRun: true })
  expect(await readFile(badge, 'utf8')).toBe('existing badge')
  await generateBadge(options)
  expect(await readFile(badge, 'utf8')).toContain('<svg')
})

test('dry-run propagates coverage errors without writing a badge', async () => {
  const options = await fixture()
  vi.mocked(getCoveragePercent).mockRejectedValue(new Error('coverage failed'))
  await expect(generateBadge(options, { dryRun: true })).rejects.toThrow('coverage failed')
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
    await generateBadge(options, { dryRun: true })
    expect(getCoveragePercent).toHaveBeenCalledWith(join(root, expectedCwd))
    expect(log.mock.calls.flat().join(' ')).toContain(
      join(root, expectedCwd, expectedOutputDir, 'coverage-badge.svg'),
    )
    await generateBadge(options)
    expect(
      await readFile(join(root, expectedCwd, expectedOutputDir, 'coverage-badge.svg'), 'utf8'),
    ).toContain('<svg')
  },
)
