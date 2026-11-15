import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test } from 'vitest'
import { resolveOptionsWithSources } from '../src/config'

const directories: string[] = []
const fixture = async () => {
  const cwd = await mkdtemp(join(tmpdir(), 'localbadge-config-'))
  directories.push(cwd)
  return cwd
}

afterEach(async () => {
  await Promise.all(directories.splice(0).map(cwd => rm(cwd, { recursive: true, force: true })))
})

test('tracks CLI, config file and default sources for individual settings', async () => {
  const cwd = await fixture()
  const config = join(cwd, 'localbadge.config.json')
  await writeFile(
    config,
    JSON.stringify({ coverage: { silentMode: true, badge: { color: 'red', label: 'custom' } } }),
  )
  const { options, entries } = await resolveOptionsWithSources({
    cwd,
    coverage: { silentMode: false, badge: { color: 'blue' } },
  })
  expect(options.coverage.badge.color).toBe('blue')
  expect(entries).toEqual(
    expect.arrayContaining([
      { setting: 'coverage.badge.color', value: 'blue', source: 'CLI' },
      { setting: 'coverage.silentMode', value: false, source: 'CLI' },
      { setting: 'coverage.badge.label', value: 'custom', source: config },
      { setting: 'coverage.badge.style', value: 'flat', source: 'default' },
    ]),
  )
})

test('reports the runtime working directory when no cwd override is supplied', async () => {
  const { options, entries } = await resolveOptionsWithSources()
  expect(options.cwd).toBe(process.cwd())
  expect(entries).toContainEqual({ setting: 'cwd', value: process.cwd(), source: 'default' })
})

test.each([
  { root: 'red', coverage: 'blue', badge: 'green', expected: 'green' },
  { root: 'red', coverage: 'blue', badge: undefined, expected: 'blue' },
  { root: 'red', coverage: undefined, badge: undefined, expected: 'red' },
])(
  'inherits arbitrary duplicate options from the closest ancestor: $expected',
  async ({ root, coverage, badge, expected }) => {
    const cwd = await fixture()
    const { options, entries } = await resolveOptionsWithSources({
      cwd,
      color: root,
      coverage: { color: coverage, badge: { color: badge } },
    })
    expect(options.coverage.badge.color).toBe(expected)
    expect(entries).toContainEqual({
      setting: 'coverage.badge.color',
      value: expected,
      source: 'CLI',
    })
  },
)

test('inherits root values before applying nested defaults, preserving false and empty strings', async () => {
  const cwd = await fixture()
  const { options } = await resolveOptionsWithSources({
    cwd,
    outputDir: 'badges',
    silentMode: true,
    label: 'root',
    coverage: { silentMode: false, badge: { label: '' } },
  })
  expect(options.coverage.cwd).toBe(cwd)
  expect(options.coverage.outputDir).toBe('badges')
  expect(options.coverage.silentMode).toBe(false)
  expect(options.coverage.badge.label).toBe('')
})

test('depth wins across sources while CLI wins at the same depth', async () => {
  const cwd = await fixture()
  const config = join(cwd, 'localbadge.config.json')
  await writeFile(
    config,
    JSON.stringify({ color: 'root', coverage: { color: 'section', badge: { color: 'deep' } } }),
  )
  const inherited = await resolveOptionsWithSources({ cwd, color: 'cli-root' })
  expect(inherited.options.coverage.badge.color).toBe('deep')
  expect(inherited.entries).toContainEqual({
    setting: 'coverage.badge.color',
    value: 'deep',
    source: config,
  })
  const overridden = await resolveOptionsWithSources({
    cwd,
    coverage: { badge: { color: 'cli-deep' } },
  })
  expect(overridden.options.coverage.badge.color).toBe('cli-deep')
})
