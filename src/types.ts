export type DeepRequired<T> = T extends object
  ? { [K in keyof T]-?: NonNullable<T[K]> extends object ? DeepRequired<NonNullable<T[K]>> : T[K] }
  : T

export type BadgeOptions = {
  label?: string
  color?: string
  labelColor?: string
  style?: 'flat' | 'plastic' | 'flat-square' | 'for-the-badge' | 'social'
}

export type SharedOptions = BadgeOptions & {
  cwd?: string
  outputDir?: string
  silentMode?: boolean
  noColor?: boolean
  fileName?: string
}

export type Options = SharedOptions & {
  coverage?: SharedOptions & {
    badge?: BadgeOptions
  }
}

export type ResolvedOptions = {
  cwd: string
  outputDir: string
  coverage: DeepRequired<Omit<SharedOptions, keyof BadgeOptions>> & {
    badge: DeepRequired<BadgeOptions>
  }
}
