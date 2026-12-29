export const CONFIG_KEYS = {
  coverage: 'coverage',
  bundleSize: 'bundleSize',
  entry: 'entry',
  badge: 'badge',
  fileName: 'fileName',
  label: 'label',
  color: 'color',
  labelColor: 'labelColor',
  style: 'style',
  bundler: 'bundler',
  compression: 'compression',
  platform: 'platform',
} as const

export const BUNDLE_SIZE_VALUES = {
  [CONFIG_KEYS.bundler]: {
    esbuild: 'esbuild',
    rollup: 'rollup',
    rolldown: 'rolldown',
  },
  [CONFIG_KEYS.compression]: {
    gzip: 'gzip',
    brotli: 'brotli',
  },
  [CONFIG_KEYS.platform]: {
    neutral: 'neutral',
    browser: 'browser',
    node: 'node',
  },
} as const
