#!/usr/bin/env node
/**
 * Run syntax checks and every plugin test suite.
 * Uses inherited stdio so it also works in restricted sandboxes where piped
 * child processes are blocked.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pluginsRoot = path.join(root, 'plugins')

function walk(dir, visit) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, visit)
    else visit(full)
  }
}

function run(label, args) {
  process.stdout.write(`\n=== ${label} ===\n`)
  const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
  if (result.error) throw result.error
  return result.status === 0
}

let failed = 0
const pluginDirs = fs.readdirSync(pluginsRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(pluginsRoot, entry.name))

for (const pluginDir of pluginDirs) {
  const jsFiles = []
  walk(pluginDir, (file) => {
    if (file.endsWith('.js') || file.endsWith('.mjs')) jsFiles.push(file)
  })
  for (const file of jsFiles.sort()) {
    const rel = path.relative(root, file)
    if (!run(`syntax: ${rel}`, ['--check', file])) failed++
  }
}

const testFiles = []
for (const pluginDir of pluginDirs) {
  const testDir = path.join(pluginDir, 'test')
  if (!fs.existsSync(testDir)) continue
  walk(testDir, (file) => {
    if (file.endsWith('.test.js') || file.endsWith('.test.mjs')) testFiles.push(file)
  })
}

for (const file of testFiles.sort()) {
  if (!run(`test: ${path.relative(root, file)}`, [file])) failed++
}

if (testFiles.length === 0) {
  console.error('No test files found.')
  process.exit(1)
}

if (failed > 0) {
  console.error(`\n${failed} check(s) failed.`)
  process.exit(1)
}

console.log(`\nAll checks passed (${testFiles.length} test file(s)).`)
