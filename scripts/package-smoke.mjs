import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtemp, readFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const directory = await mkdtemp(join(tmpdir(), 'localbadge-package-'))
try {
  const output = execFileSync(
    'npm',
    ['pack', '--ignore-scripts', '--json', '--pack-destination', directory],
    {
      cwd: root,
      encoding: 'utf8',
    },
  )
  const metadata = JSON.parse(output)
  const packed = Array.isArray(metadata) ? metadata[0] : Object.values(metadata)[0]
  const files = new Set(packed.files.map(file => file.path))
  for (const required of [
    'LICENSE',
    'README.md',
    'dist/index.js',
    'dist/index.d.ts',
    'dist/localbadge.js',
    'skills/localbadge-coverage/SKILL.md',
    'skills/localbadge-ci/SKILL.md',
  ]) {
    assert.ok(files.has(required), `Missing package file: ${required}`)
  }
  execFileSync('tar', ['-xzf', join(directory, packed.filename), '-C', directory])
  const installed = join(directory, 'package')
  // Reuse installed dependencies while loading the actual packed package.
  await symlink(join(root, 'node_modules'), join(installed, 'node_modules'), 'dir')
  const api = await import(pathToFileURL(join(installed, 'dist/index.js')).href)
  for (const name of [
    'defineConfig',
    'resolveOptions',
    'generateCoverageBadge',
    'getCoveragePercent',
  ]) {
    assert.equal(typeof api[name], 'function', `Missing API export: ${name}`)
  }
  const cli = join(installed, 'dist/localbadge.js')
  assert.ok((await readFile(cli, 'utf8')).startsWith('#!/usr/bin/env node'))
  const help = execFileSync(process.execPath, [cli, 'coverage', '--help'], { encoding: 'utf8' })
  assert.ok(help.includes('--dry-run') && help.includes('--debug-config'))
  console.log('Packed CLI, API, license and skills verified.')
} finally {
  await rm(directory, { recursive: true, force: true })
}
