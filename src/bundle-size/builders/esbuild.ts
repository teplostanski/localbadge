import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import type { BundleSizePlatform } from '../../types'

export const bundleWithEsbuild = async (
  entry: string,
  platform: BundleSizePlatform,
): Promise<Uint8Array[]> => {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    packages: 'bundle',
    platform,
    format: 'esm',
    write: false,
    outdir: join(tmpdir(), 'localbadge-bundle'),
    minify: true,
  })

  return result.outputFiles.map(({ contents }) => contents)
}
