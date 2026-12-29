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
  const { options, resolvedSettings } = await resolveOptionsWithSources({
    cwd,
    coverage: { silentMode: false, badge: { color: 'blue' } },
  })
  expect(options.coverage.badge.color).toBe('blue')
  expect(resolvedSettings).toEqual(
    expect.arrayContaining([
      { setting: 'coverage.badge.color', value: 'blue', source: 'CLI' },
      { setting: 'coverage.silentMode', value: false, source: 'CLI' },
      { setting: 'coverage.badge.label', value: 'custom', source: config },
      { setting: 'coverage.badge.style', value: 'flat', source: 'default' },
    ]),
  )
})

test('reports the runtime working directory when no cwd override is supplied', async () => {
  const { options, resolvedSettings } = await resolveOptionsWithSources()
  expect(options.cwd).toBe(process.cwd())
  expect(resolvedSettings).toContainEqual({ setting: 'cwd', value: process.cwd(), source: 'default' })
})

test.each([
  { badge: 'blue', expected: 'blue' },
  { badge: undefined, expected: 'green' },
])(
  'inherits arbitrary duplicate options from the closest ancestor: $expected',
  async ({ badge, expected }) => {
    const cwd = await fixture()
    const { options, resolvedSettings } = await resolveOptionsWithSources({
      cwd,
      coverage: { badge: { color: badge } },
    })
    expect(options.coverage.badge.color).toBe(expected)
    expect(resolvedSettings).toContainEqual({
      setting: 'coverage.badge.color',
      value: expected,
      source: badge === undefined ? 'default' : 'CLI',
    })
  },
)

test('inherits root values before applying nested defaults, preserving false and empty strings', async () => {
  const cwd = await fixture()
  const { options } = await resolveOptionsWithSources({
    cwd,
    outputDir: 'badges',
    silentMode: true,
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
    JSON.stringify({
      coverage: { color: 'section', badge: { color: 'deep' } },
    }),
  )
  const inherited = await resolveOptionsWithSources({ cwd })
  expect(inherited.options.coverage.badge.color).toBe('deep')
  expect(inherited.resolvedSettings).toContainEqual({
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

test('resolves per-entry badges without inheriting over entry paths', async () => {
  const cwd = await fixture()
  const config = join(cwd, 'localbadge.config.json')
  await writeFile(
    config,
    JSON.stringify({
      main: 'root-value',
      bundleSize: {
        entry: { main: './src/index.ts', utils: './src/utils.ts' },
        badge: { color: 'green', style: 'flat-square' },
        main: { color: 'blue', fileName: 'core-size', label: '' },
      },
    }),
  )
  const { options, resolvedSettings } = await resolveOptionsWithSources({
    cwd,
  })
  expect(options.bundleSize.entry.main).toBe('./src/index.ts')
  expect(options.bundleSize.main).toEqual({
    label: '',
    color: 'blue',
    labelColor: 'gray',
    style: 'flat-square',
    fileName: 'core-size',
  })
  expect(options.bundleSize.utils).toEqual({
    label: 'utils',
    fileName: 'utils',
    color: 'green',
    labelColor: 'gray',
    style: 'flat-square',
  })
  expect(resolvedSettings).toContainEqual({
    setting: 'bundleSize.main.color',
    value: 'blue',
    source: config,
  })
  expect(resolvedSettings).toContainEqual({
    setting: 'bundleSize.utils.color',
    value: 'green',
    source: config,
  })
})

test('rejects empty bundle entries loaded from JSON', async () => {
  const cwd = await fixture()
  await writeFile(
    join(cwd, 'localbadge.config.json'),
    JSON.stringify({ bundleSize: { entry: {} } }),
  )
  await expect(resolveOptionsWithSources({ cwd })).rejects.toThrow(
    'must contain at least one entry',
  )
})

test('ignores legacy shared labels while preserving badge labels', async () => {
  const cwd = await fixture()
  const config = join(cwd, 'localbadge.config.json')
  await writeFile(
    config,
    JSON.stringify({
      label: 'root',
      coverage: { label: 'section' },
      bundleSize: {
        label: 'section',
        entry: { main: './main.ts', utils: './utils.ts' },
      },
    }),
  )
  const defaults = await resolveOptionsWithSources({ cwd })
  expect(defaults.options.coverage.badge.label).toBe('coverage')
  expect(defaults.options.bundleSize.main).toHaveProperty('label', 'main')
  const configured = await resolveOptionsWithSources({
    cwd,
    coverage: { badge: { label: 'tests' } },
    bundleSize: { entry: { main: './main.ts' }, badge: { label: 'bundle' } },
  })
  expect(configured.options.coverage.badge.label).toBe('tests')
  expect(configured.options.bundleSize.main).toHaveProperty('label', 'bundle')
})

test('keeps command appearance independent', async () => {
  const cwd = await fixture()
  const { options } = await resolveOptionsWithSources({
    cwd,
    coverage: { badge: { color: 'purple', labelColor: 'black', style: 'plastic' } },
    bundleSize: { entry: { main: './main.ts' }, badge: { color: 'blue' } },
  })
  expect(options.coverage.badge.color).toBe('purple')
  expect(options.bundleSize.main).toMatchObject({
    color: 'blue',
    labelColor: 'gray',
    style: 'flat',
  })
})

test('ignores direct coverage appearance in JSON configuration', async () => {
  const cwd = await fixture()
  await writeFile(
    join(cwd, 'localbadge.config.json'),
    JSON.stringify({
      coverage: { color: 'red', labelColor: 'white', style: 'social' },
    }),
  )
  const { options } = await resolveOptionsWithSources({ cwd })
  expect(options.coverage.badge).toEqual({
    label: 'coverage',
    color: 'green',
    labelColor: 'gray',
    style: 'flat',
  })
})
