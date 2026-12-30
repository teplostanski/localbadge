import type { BundleSizeBundler, BundleSizePlatform } from '../../types'
import { bundleWithEsbuild } from './esbuild'

type Builder = (entry: string, platform: BundleSizePlatform) => Promise<Uint8Array[]>

const builders: Record<BundleSizeBundler, Builder> = {
  esbuild: bundleWithEsbuild,
  rollup: async () => {
    throw new Error(`The rollup bundler is not implemented yet`)
  },
  rolldown: async () => {
    throw new Error(`The rolldown bundler is not implemented yet`)
  },
}

export const bundleEntry = (
  entry: string,
  bundler: BundleSizeBundler,
  platform: BundleSizePlatform,
) => {
  return builders[bundler](entry, platform)
}
