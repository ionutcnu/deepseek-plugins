import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')

test('manifest declares a publishable DSH bundle', () => {
  const manifest = JSON.parse(read('package.json'))
  assert.equal(manifest.name, 'dsh-completion-alerts')
  assert.equal(manifest.private, undefined)
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.engines.dsh, '^0.4.0-alpha.1')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.exports['./icon'], './icon.svg')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  for (const file of ['index.js', 'client.js', 'attention.js', 'cordis.patch.yml', 'README.md', 'LICENSE', 'icon.svg', 'locale/en.json']) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} exists`)
  }
  for (const file of ['README.md', 'LICENSE', 'client.js', 'attention.js', 'locale/en.json', 'icon.svg']) {
    const covered = manifest.files.includes(file)
      || manifest.files.some((entry) => entry.includes('*')
        && new RegExp(`^${entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(file))
    assert.ok(covered, `files includes ${file}`)
  }
})

test('bundle patch inserts the completion alerts row', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /id: completion-alerts/)
  assert.match(patch, /name: dsh-completion-alerts/)
  assert.doesNotMatch(patch, /@local\//)
})

test('Host registers the guarded approval attention route', () => {
  const host = read('index.js')
  assert.match(host, /__completion-alerts\/attention/)
  assert.match(host, /createAttentionHandler/)
  assert.match(host, /ctx\.inject\(\['webServer'\]/)
})

test('client module registers under its public id', async () => {
  let definition
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  const React = {
    createElement: () => ({}),
    Fragment: 'fragment',
    useEffect: () => {},
    useRef: (value) => ({ current: value }),
    useState: (value) => [value, () => {}],
  }
  await import(`${pathToFileURL(path.join(root, 'client.js')).href}?smoke=${Date.now()}`)
  assert.ok(definition, 'module was registered')
  assert.equal(definition.id, 'dsh-completion-alerts')
  const plugin = definition.factory((id) => {
    if (id === 'react') return React
    throw new Error(`unexpected require: ${id}`)
  })
  assert.ok(Array.isArray(plugin.inject))
  assert.ok(plugin.inject.includes('slots'))
  assert.ok(plugin.inject.includes('sessions'))
  assert.equal(typeof plugin.apply, 'function')
  assert.equal(typeof plugin.__test.createCompletionWatcher, 'function')
  assert.equal(typeof plugin.__test.createPreferencesStore, 'function')
  assert.equal(typeof plugin.__test.hasPendingApproval, 'function')
  assert.doesNotMatch(read('client.js'), /@local\/completion-alerts/)
})
