import defu from 'defu'
import { loadConfig } from 'unconfig'
import type { Options, ResolvedOptions } from './types'

export const defaultOptions = {
  cwd: '',
  outputDir: '',
  coverage: {
    cwd: '',
    silentMode: false,
    noColor: false,
    outputDir: '',
    fileName: 'coverage-badge',
    badge: {
      label: 'coverage',
      color: 'green',
      labelColor: 'gray',
      style: 'flat',
    },
  },
} satisfies ResolvedOptions

export const defineConfig = (options: Options): Options => {
  return options
}

type ConfigLayer = { source: string; values: Options }

export const resolveOptionsWithSources = async (overrides: Options = {}) => {
  const files = new Map<string, Options>()
  const cwd = overrides.cwd || process.cwd()

  const { config, sources } = await loadConfig<Options>({
    cwd,
    sources: [
      {
        files: ['localbadge.config'],
        extensions: ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs', 'json'],
        rewrite: (values, filepath) => {
          const options = values as Options
          files.set(filepath, options)
          return options
        },
      },
    ],
    merge: true,
  })

  const runtimeDefaults = { ...defaultOptions, cwd: process.cwd() }
  const explicit = defu(overrides, config ?? {})
  const shape = defu(explicit, runtimeDefaults) as ResolvedOptions
  const layers: ConfigLayer[] = [
    { source: 'CLI', values: overrides },
    ...sources.map(source => ({ source, values: files.get(source) ?? {} })),
    { source: 'default', values: runtimeDefaults },
  ]
  const entries: { setting: string; value: unknown; source: string }[] = []
  const read = (values: unknown, keys: string[]): unknown => {
    let value = values
    for (const key of keys) {
      if (value === null || typeof value !== 'object') return undefined
      value = (value as Record<string, unknown>)[key]
    }
    return value
  }
  const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
  const visit = (values: object, keys: string[] = []): Record<string, unknown> => {
    const result: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(values)) {
      const path = [...keys, key]
      if (isRecord(value)) result[key] = visit(value, path)
      else {
        let selected = value
        let source = 'default'
        // Only explicit settings participate in inheritance. Defaults apply last.
        for (let depth = keys.length; depth >= 0; depth--) {
          const candidate = [...keys.slice(0, depth), key]
          const inherited = read(explicit, candidate)
          if (inherited == null || isRecord(inherited)) continue
          selected = inherited
          source = layers.find(({ values }) => read(values, candidate) != null)?.source ?? 'default'
          break
        }
        result[key] = selected
        entries.push({ setting: path.join('.'), value: selected, source })
      }
    }
    return result
  }
  const options = visit(shape) as ResolvedOptions
  return { options, entries }
}

export const resolveOptions = async (overrides: Options = {}): Promise<ResolvedOptions> => {
  return (await resolveOptionsWithSources(overrides)).options
}
