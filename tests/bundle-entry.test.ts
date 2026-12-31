import { resolve } from 'node:path'
import { expect, test } from 'vitest'
import { bundleEntry } from '../src/bundle-size/builders'

test.each(['rollup', 'rolldown'] as const)('rejects %s', async bundler => {
  const result = bundleEntry('entry.js', bundler, 'node')

  await expect(result).rejects.toThrow(`The ${bundler} bundler is not implemented yet`)
})

test('bundles entry with esbuild', async () => {
  const entryPath = resolve('tests/fixtures/bundle-size/entries/javascript.js')
  const result = await bundleEntry(entryPath, 'esbuild', 'neutral')

  expect(result.length).toBeGreaterThan(0)
  expect(result.every(output => output instanceof Uint8Array)).toBe(true)
})
