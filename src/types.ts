import type { BUNDLE_SIZE_VALUES, CONFIG_KEYS } from './config-constants'

export type DeepRequired<T> = T extends object
  ? { [K in keyof T]-?: NonNullable<T[K]> extends object ? DeepRequired<NonNullable<T[K]>> : T[K] }
  : T

export type BadgeOptions = {
  label?: string
  color?: string
  labelColor?: string
  style?: 'flat' | 'plastic' | 'flat-square' | 'for-the-badge' | 'social'
}

export type BundleSizeBadgeOptions = Omit<BadgeOptions, 'label'>

export type SharedOptions = {
  cwd?: string
  outputDir?: string
  silentMode?: boolean
  noColor?: boolean
}

export type EntryBadgeOptions = {
  fileName?: string
  badge?: BadgeOptions
}

type Values<T> = T[keyof T]

export type BundleSizeBundler = Values<(typeof BUNDLE_SIZE_VALUES)[typeof CONFIG_KEYS.bundler]>
export type BundleSizeCompression = Values<
  (typeof BUNDLE_SIZE_VALUES)[typeof CONFIG_KEYS.compression]
>
export type BundleSizePlatform = Values<(typeof BUNDLE_SIZE_VALUES)[typeof CONFIG_KEYS.platform]>

export type BundleSizeEntryOptions = EntryBadgeOptions & {
  bundler?: BundleSizeBundler
  compression?: BundleSizeCompression
  platform?: BundleSizePlatform
}

export type ResolvedBundleSizeEntryOptions = Omit<
  BundleSizeEntryOptions,
  'fileName' | 'bundler' | 'compression' | 'platform' | 'badge'
> & {
  fileName: string
  bundler: BundleSizeBundler
  compression: BundleSizeCompression
  platform: BundleSizePlatform
  badge: DeepRequired<BadgeOptions>
}

type BundleSizeSettings = SharedOptions & {
  bundler?: BundleSizeBundler
  compression?: BundleSizeCompression
  platform?: BundleSizePlatform
  badge?: BundleSizeBadgeOptions
}

export type BundleSizeOptions<Entry extends Record<string, string>> = BundleSizeSettings & {
  entry: keyof Entry extends never
    ? never
    : Extract<keyof Entry, keyof BundleSizeSettings | 'entry'> extends never
      ? Entry
      : never
} & (string extends keyof Entry ? object : { [Key in keyof Entry]?: BundleSizeEntryOptions })

export type UserOptions<Entry extends Record<string, string> = Record<string, string>> =
  SharedOptions & {
    badge?: BadgeOptions
    coverage?: SharedOptions & {
      fileName?: string
      badge?: BadgeOptions
    }
    bundleSize?: BundleSizeOptions<Entry>
  }

export type ConfigOverrides = Omit<UserOptions, 'bundleSize'> & {
  bundleSize?: Partial<BundleSizeOptions<Record<string, string>>>
}

export type CliOverrides = {
  cwd?: string
  coverage?: Pick<SharedOptions, 'silentMode' | 'noColor'>
  bundleSize?: Pick<SharedOptions, 'silentMode' | 'noColor'>
}

export type ResolvedOptions = {
  cwd: string
  outputDir: string
  badge?: BadgeOptions
  coverage: {
    cwd: string
    outputDir: string
    silentMode: boolean
    noColor: boolean
    fileName: string
    badge: DeepRequired<BadgeOptions>
  }
  bundleSize: {
    cwd: string
    outputDir: string
    silentMode: boolean
    noColor: boolean
    entry: Record<string, string>
    bundler: BundleSizeBundler
    compression: BundleSizeCompression
    platform: BundleSizePlatform
    badge: DeepRequired<BundleSizeBadgeOptions>
    [key: string]: unknown
  }
}
