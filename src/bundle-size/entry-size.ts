import { promisify } from 'node:util'
import { brotliCompress, gzip } from 'node:zlib'
import type { BundleSizeBundler, BundleSizeCompression, BundleSizePlatform } from '../types'
import { bundleEntry } from './builders'

const gzipAsync = promisify(gzip)
const brotliAsync = promisify(brotliCompress)

const units = ['B', 'kB', 'MB', 'GB', 'TB']

export const readableSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1000)), units.length - 1)
  const value = bytes / 1000 ** exponent
  return `${exponent === 0 ? value : value.toFixed(2)} ${units[exponent]}`
}

export const measureEntrySize = async (
  entry: string,
  bundler: BundleSizeBundler,
  compression: BundleSizeCompression,
  platform: BundleSizePlatform,
): Promise<number> => {
  const outputs = await bundleEntry(entry, bundler, platform)

  const compressedOutputs = await Promise.all(
    outputs.map(output => (compression === 'gzip' ? gzipAsync(output) : brotliAsync(output))),
  )

  return compressedOutputs.reduce((total, output) => total + output.byteLength, 0)
}
