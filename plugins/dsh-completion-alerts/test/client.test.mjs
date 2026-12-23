import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const filename = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'client.js')
let registration
const context = {
  window: {
    __ModuleLoader__: {
      load(value) {
        registration = value
      },
    },
  },
  console,
}
vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename })
assert.equal(registration.id, 'dsh-completion-alerts')

const React = {
  Fragment: 'fragment',
  createElement() {},
  useEffect() {},
  useRef(value) {
    return { current: value }
  },
  useState(value) {
    return [value, () => {}]
  },
}
const plugin = registration.factory((id) => {
  if (id === 'react') return React
  throw new Error('unexpected require: ' + id)
})

test('pending-approval detection covers every conversation and ignores other pending interactions', () => {
  const { hasPendingApproval } = plugin.__test
  assert.equal(hasPendingApproval(new Map()), false)
  assert.equal(hasPendingApproval(new Map([
    ['running', { running: true, pendingInteraction: undefined }],
    ['question', { running: true, pendingInteraction: { kind: 'question' } }],
  ])), false)
  assert.equal(hasPendingApproval(new Map([
    ['question', { running: true, pendingInteraction: { kind: 'question' } }],
    ['waiting', { running: true, pendingInteraction: { kind: 'approval', key: 'approval:1' } }],
  ])), true)
  assert.equal(hasPendingApproval(new Map([
    ['first', { pendingInteraction: undefined }],
    ['second', { pendingInteraction: { kind: 'approval' } }],
  ])), true)
  assert.equal(hasPendingApproval(new Map([
    ['empty', { pendingInteraction: null }],
    ['old', {}],
  ])), false)
})
