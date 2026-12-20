import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (name) => fs.readFileSync(path.join(root, name), 'utf8')

test('manifest declares a publishable DSH bundle', () => {
  const manifest = JSON.parse(read('package.json'))
  assert.equal(manifest.name, 'dsh-inline-dictation')
  assert.equal(manifest.private, undefined)
  assert.equal(manifest.license, 'MIT')
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.4')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  for (const file of ['index.js', 'client.js', 'cordis.patch.yml', 'README.md', 'LICENSE', 'icon.svg']) {
    assert.ok(fs.existsSync(path.join(root, file)), `${file} exists`)
  }
  for (const file of ['README.md', 'LICENSE', 'locale/en.json', 'docs/DETAIL.md']) {
    const covered = manifest.files.includes(file)
      || manifest.files.some((entry) => (entry === 'docs' && file.startsWith('docs/'))
        || (entry.includes('*') && new RegExp(`^${entry.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`).test(file)))
    assert.ok(covered, `files includes ${file}`)
  }
})

test('bundle patch inserts only the inline dictation row', () => {
  const patch = read('cordis.patch.yml')
  assert.match(patch, /id: inline-dictation/)
  assert.match(patch, /name: dsh-inline-dictation/)
  assert.doesNotMatch(patch, /speech-to-text-sensevoice/)
})

test('client module registers the inline dictation microphone seat', async () => {
  let definition
  globalThis.window = { __ModuleLoader__: { load(value) { definition = value } } }
  const React = {
    createElement: () => ({}),
    useCallback: (fn) => fn,
    useEffect: () => {},
    useRef: (value) => ({ current: value }),
    useState: (value) => [value, () => {}],
  }
  await import(`${pathToFileURL(path.join(root, 'client.js')).href}?smoke=${Date.now()}`)
  assert.ok(definition, 'module was registered')
  assert.equal(definition.id, 'dsh-inline-dictation')
  const plugin = definition.factory((id) => {
    if (id === 'react') return React
    throw new Error(`unexpected require: ${id}`)
  })
  assert.deepEqual(plugin.inject, ['slots', 'remote'])
  let registration
  const ctx = {
    slots: {
      inject(key, callback) { assert.equal(key, 'conversation.input.activity'); callback() },
      register(options, component) { registration = { options, component }; return () => {} },
    },
  }
  plugin.apply(ctx)
  assert.ok(registration, 'slot registered')
  assert.equal(registration.options.name, 'conversation.input.activity')
  assert.equal(registration.options.id, 'inline-dictation')
  assert.equal(registration.options.priority, -10)
  assert.equal(typeof registration.component, 'function')
  assert.equal(typeof plugin.__test.normalizeText, 'function')
})

test('development-only probes are gone from the client', () => {
  const source = read('client.js')
  assert.doesNotMatch(source, /probeOnce|PROBE_KEY|@local\/live-dictation|__DSH_BOOT__/)
  assert.doesNotMatch(source, /speech-smoke/)
})
