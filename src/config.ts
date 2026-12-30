import defu from 'defu'
import { loadConfig } from 'unconfig'
import { BUNDLE_SIZE_VALUES, CONFIG_KEYS } from './config-constants'
import type { ConfigOverrides, ResolvedOptions, UserOptions } from './types'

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
  bundleSize: {
    entry: {},
    bundler: BUNDLE_SIZE_VALUES[CONFIG_KEYS.bundler].esbuild,
    compression: BUNDLE_SIZE_VALUES[CONFIG_KEYS.compression].gzip,
    platform: BUNDLE_SIZE_VALUES[CONFIG_KEYS.platform].neutral,
    cwd: '',
    silentMode: false,
    noColor: false,
    outputDir: '',
    badge: {
      color: 'green',
      labelColor: 'gray',
      style: 'flat',
    },
  },
} satisfies ResolvedOptions

export const defineConfig = <const Entry extends Record<string, string>>(
  options: UserOptions<Entry>,
): UserOptions<Entry> => {
  return options
}

type ConfigSourceInfo = { source: string; values: UserOptions | ConfigOverrides }
export type ResolvedSetting = { setting: string; value: unknown; source: string }

export const resolveOptionsWithSources = async (overrides: ConfigOverrides = {}) => {
  const files = new Map<string, UserOptions>()
  const cwd = overrides.cwd || process.cwd()

  const { config, sources } = await loadConfig<UserOptions>({
    cwd,
    sources: [
      {
        files: ['localbadge.config'],
        extensions: ['ts', 'mts', 'cts', 'js', 'mjs', 'cjs', 'json'],
        rewrite: (values, filepath) => {
          const options = values as UserOptions
          files.set(filepath, options)
          return options
        },
      },
    ],
    merge: true,
  })

  const runtimeDefaults = { ...defaultOptions, cwd: process.cwd() }

  const userConfig = defu(overrides, config ?? {})

  const sharedBundleBadge = userConfig.bundleSize?.badge as unknown

  if (
    sharedBundleBadge !== null &&
    typeof sharedBundleBadge === 'object' &&
    'label' in sharedBundleBadge &&
    sharedBundleBadge.label !== undefined
  ) {
    throw new Error(
      '"bundleSize.badge.label" is not allowed. Set label on each bundle size entry instead.',
    )
  }

  if (userConfig.bundleSize && Object.keys(userConfig.bundleSize.entry ?? {}).length === 0) {
    throw new Error('"bundleSize.entry" must contain at least one entry')
  }

  const sharedOptions = {
    cwd: userConfig.cwd ?? runtimeDefaults.cwd,
    outputDir: userConfig.outputDir ?? runtimeDefaults.outputDir,
    silentMode: userConfig.silentMode ?? runtimeDefaults.coverage.silentMode,
    noColor: userConfig.noColor ?? runtimeDefaults.coverage.noColor,
  }

  const inheritedBadgeOptions = {
    color: userConfig.badge?.color,
    labelColor: userConfig.badge?.labelColor,
    style: userConfig.badge?.style,
  }

  const configWithInheritedOptions = {
    ...userConfig,
    coverage: {
      ...sharedOptions,
      ...userConfig.coverage,
      badge: {
        ...inheritedBadgeOptions,
        ...userConfig.coverage?.badge,
      },
    },
    bundleSize: {
      ...sharedOptions,
      ...userConfig.bundleSize,
      badge: {
        ...inheritedBadgeOptions,
        ...userConfig.bundleSize?.badge,
      },
    },
  }

  const configWithDefaults = defu(configWithInheritedOptions, runtimeDefaults) as ResolvedOptions

  const configSources: ConfigSourceInfo[] = [
    { source: 'CLI', values: overrides },
    ...sources.map(source => ({ source, values: files.get(source) ?? {} })),
    { source: 'default', values: runtimeDefaults },
  ]

  const resolvedSettings: ResolvedSetting[] = []

  const getConfigValueAtPath = (values: unknown, pathParts: string[]): unknown => {
    let value = values
    for (const key of pathParts) {
      if (value === null || typeof value !== 'object') return undefined
      value = (value as Record<string, unknown>)[key]
    }
    return value
  }

  const getConfiguredValue = <T>(
    configPaths: string[][],
    fallback: T,
  ): { value: T; source: string } => {
    const configuredEntry = configPaths
      .map(path => ({
        path,
        value: getConfigValueAtPath(configWithDefaults, path),
      }))
      .find(({ value }) => value !== undefined && value !== null)

    const sourcePaths = configuredEntry ? [configuredEntry.path, ...configPaths] : configPaths
    const source =
      sourcePaths
        .map(path => {
          const sourceInfo = configSources.find(({ source, values }) => {
            if (source === 'default') return false
            const value = getConfigValueAtPath(values, path)
            return value !== undefined && value !== null
          })

          return sourceInfo?.source
        })
        .find((source): source is string => source !== undefined) ?? 'default'

    return {
      value: (configuredEntry?.value ?? fallback) as T,
      source,
    }
  }

  const getResolvedValue = <T>(configPaths: string[][], fallback: T): T => {
    const { value, source } = getConfiguredValue(configPaths, fallback)

    resolvedSettings.push({
      setting: configPaths[0].join('.'),
      value,
      source,
    })

    return value
  }

  const resolveRootSettings = () => {
    const {
      badge: badgeKey,
      color: colorKey,
      label: labelKey,
      labelColor: labelColorKey,
      style: styleKey,
    } = CONFIG_KEYS
    const rootBadge = configWithDefaults.badge
    const cwdPaths = [['cwd']]
    const outputDirPaths = [['outputDir']]
    const labelPaths = [[badgeKey, labelKey]]
    const colorPaths = [[badgeKey, colorKey]]
    const labelColorPaths = [[badgeKey, labelColorKey]]
    const stylePaths = [[badgeKey, styleKey]]

    return {
      cwd: getResolvedValue(cwdPaths, configWithDefaults.cwd),
      outputDir: getResolvedValue(outputDirPaths, configWithDefaults.outputDir),
      ...(rootBadge && {
        badge: {
          ...(rootBadge.label !== undefined && {
            label: getResolvedValue(labelPaths, rootBadge.label),
          }),
          ...(rootBadge.color !== undefined && {
            color: getResolvedValue(colorPaths, rootBadge.color),
          }),
          ...(rootBadge.labelColor !== undefined && {
            labelColor: getResolvedValue(labelColorPaths, rootBadge.labelColor),
          }),
          ...(rootBadge.style !== undefined && {
            style: getResolvedValue(stylePaths, rootBadge.style),
          }),
        },
      }),
    }
  }

  const resolveCoverageSettings = (
    settings: ResolvedOptions[typeof CONFIG_KEYS.coverage],
  ): ResolvedOptions[typeof CONFIG_KEYS.coverage] => {
    const {
      coverage: coverageKey,
      badge: badgeKey,
      color: colorKey,
      label: labelKey,
      labelColor: labelColorKey,
      style: styleKey,
      fileName: fileNameKey,
    } = CONFIG_KEYS

    const cwdPaths = [[coverageKey, 'cwd'], ['cwd']]
    const outputDirPaths = [[coverageKey, 'outputDir'], ['outputDir']]
    const silentModePaths = [[coverageKey, 'silentMode'], ['silentMode']]
    const noColorPaths = [[coverageKey, 'noColor'], ['noColor']]
    const fileNamePaths = [[coverageKey, fileNameKey]]
    const labelPaths = [[coverageKey, badgeKey, labelKey]]
    const colorPaths = [
      [coverageKey, badgeKey, colorKey],
      [badgeKey, colorKey],
    ]
    const labelColorPaths = [
      [coverageKey, badgeKey, labelColorKey],
      [badgeKey, labelColorKey],
    ]
    const stylePaths = [
      [coverageKey, badgeKey, styleKey],
      [badgeKey, styleKey],
    ]

    return {
      cwd: getResolvedValue(cwdPaths, settings.cwd),
      outputDir: getResolvedValue(outputDirPaths, settings.outputDir),
      silentMode: getResolvedValue(silentModePaths, settings.silentMode),
      noColor: getResolvedValue(noColorPaths, settings.noColor),
      fileName: getResolvedValue(fileNamePaths, settings.fileName),
      badge: {
        label: getResolvedValue(labelPaths, settings.badge.label),
        color: getResolvedValue(colorPaths, settings.badge.color),
        labelColor: getResolvedValue(labelColorPaths, settings.badge.labelColor),
        style: getResolvedValue(stylePaths, settings.badge.style),
      },
    }
  }

  const resolveBundleSizeSettings = (
    settings: ResolvedOptions[typeof CONFIG_KEYS.bundleSize],
  ): ResolvedOptions[typeof CONFIG_KEYS.bundleSize] => {
    const {
      bundleSize: bundleSizeKey,
      badge: badgeKey,
      color: colorKey,
      label: labelKey,
      labelColor: labelColorKey,
      style: styleKey,
      bundler: bundlerKey,
      platform: platformKey,
      compression: compressionKey,
      fileName: fileNameKey,
      entry: entryKey,
    } = CONFIG_KEYS

    const cwdPaths = [[bundleSizeKey, 'cwd'], ['cwd']]
    const outputDirPaths = [[bundleSizeKey, 'outputDir'], ['outputDir']]
    const silentModePaths = [[bundleSizeKey, 'silentMode'], ['silentMode']]
    const noColorPaths = [[bundleSizeKey, 'noColor'], ['noColor']]
    const bundlerPaths = [[bundleSizeKey, bundlerKey]]
    const compressionPaths = [[bundleSizeKey, compressionKey]]
    const platformPaths = [[bundleSizeKey, platformKey]]
    const colorPaths = [
      [bundleSizeKey, badgeKey, colorKey],
      [badgeKey, colorKey],
    ]
    const labelColorPaths = [
      [bundleSizeKey, badgeKey, labelColorKey],
      [badgeKey, labelColorKey],
    ]
    const stylePaths = [
      [bundleSizeKey, badgeKey, styleKey],
      [badgeKey, styleKey],
    ]
    const entryPointPaths = (entryName: string) => [[bundleSizeKey, entryKey, entryName]]

    const entryPoints = Object.fromEntries(
      Object.entries(settings[entryKey]).map(([entryName, entryPath]) => [
        entryName,
        getResolvedValue(entryPointPaths(entryName), entryPath),
      ]),
    )

    const resolved: ResolvedOptions[typeof CONFIG_KEYS.bundleSize] = {
      ...settings,
      [entryKey]: entryPoints,
    }

    const sharedSettings: { paths: string[][]; value: unknown }[] = [
      { paths: cwdPaths, value: settings.cwd },
      { paths: outputDirPaths, value: settings.outputDir },
      { paths: silentModePaths, value: settings.silentMode },
      { paths: noColorPaths, value: settings.noColor },
      { paths: bundlerPaths, value: settings[bundlerKey] },
      { paths: compressionPaths, value: settings[compressionKey] },
      { paths: platformPaths, value: settings[platformKey] },
      { paths: colorPaths, value: settings[badgeKey][colorKey] },
      { paths: labelColorPaths, value: settings[badgeKey][labelColorKey] },
      { paths: stylePaths, value: settings[badgeKey][styleKey] },
    ]

    for (const { paths, value } of sharedSettings) {
      const { source } = getConfiguredValue(paths, value)

      resolvedSettings.push({
        setting: paths[0].join('.'),
        value,
        source,
      })
    }

    const entryColorPaths = (entryName: string) => [
      [bundleSizeKey, entryName, badgeKey, colorKey],
      ...colorPaths,
    ]
    const entryLabelColorPaths = (entryName: string) => [
      [bundleSizeKey, entryName, badgeKey, labelColorKey],
      ...labelColorPaths,
    ]
    const entryStylePaths = (entryName: string) => [
      [bundleSizeKey, entryName, badgeKey, styleKey],
      ...stylePaths,
    ]
    const entryBundlerPaths = (entryName: string) => [
      [bundleSizeKey, entryName, bundlerKey],
      ...bundlerPaths,
    ]
    const entryCompressionPaths = (entryName: string) => [
      [bundleSizeKey, entryName, compressionKey],
      ...compressionPaths,
    ]
    const entryPlatformPaths = (entryName: string) => [
      [bundleSizeKey, entryName, platformKey],
      ...platformPaths,
    ]
    const entryFileNamePaths = (entryName: string) => [[bundleSizeKey, entryName, fileNameKey]]
    const entryLabelPaths = (entryName: string) => [[bundleSizeKey, entryName, badgeKey, labelKey]]

    for (const entryName of Object.keys(entryPoints)) {
      const defaults = defaultOptions[bundleSizeKey]

      if (entryName in defaults) {
        throw new Error(`The bundle size measurement name "${entryName}" is reserved`)
      }

      resolved[entryName] = {
        fileName: getResolvedValue(entryFileNamePaths(entryName), entryName),
        bundler: getResolvedValue(entryBundlerPaths(entryName), defaults[bundlerKey]),
        compression: getResolvedValue(entryCompressionPaths(entryName), defaults[compressionKey]),
        platform: getResolvedValue(entryPlatformPaths(entryName), defaults[platformKey]),
        badge: {
          color: getResolvedValue(entryColorPaths(entryName), defaults[badgeKey][colorKey]),
          label: getResolvedValue(entryLabelPaths(entryName), entryName),
          labelColor: getResolvedValue(
            entryLabelColorPaths(entryName),
            defaults[badgeKey][labelColorKey],
          ),
          style: getResolvedValue(entryStylePaths(entryName), defaults[badgeKey][styleKey]),
        },
      }
    }

    return resolved
  }

  const options = {
    ...resolveRootSettings(),
    coverage: resolveCoverageSettings(configWithDefaults.coverage),
    bundleSize: resolveBundleSizeSettings(configWithDefaults.bundleSize),
  } as ResolvedOptions

  return { options, resolvedSettings }
}

export const resolveOptions = async (overrides: ConfigOverrides = {}): Promise<ResolvedOptions> => {
  return (await resolveOptionsWithSources(overrides)).options
}
