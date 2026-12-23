import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import test from 'node:test'
import { createAttentionHandler, createTaskbarAttention } from '../attention.js'

function fakeBackend(overrides = {}) {
  const calls = []
  const destroyed = new Set()
  let windowHandle = 101n
  const backend = {
    calls,
    findMainWindow(pid) {
      assert.equal(pid, 4321)
      return windowHandle
    },
    isWindow(hwnd) {
      return (hwnd === 101n || hwnd === 202n) && !destroyed.has(hwnd)
    },
    flash(hwnd, active) {
      calls.push([hwnd, active])
    },
    setWindow(handle) {
      windowHandle = handle
    },
    destroy(handle) {
      destroyed.add(handle)
    },
    ...overrides,
  }
  return backend
}

test('taskbar attention arms once, stops, and re-arms', () => {
  const backend = fakeBackend()
  const attention = createTaskbarAttention({
    platform: 'win32',
    ownerPid: 4321,
    getBackend: () => backend,
  })

  assert.equal(attention.supported, true)
  assert.equal(attention.set(true), true)
  assert.equal(attention.set(true), true)
  assert.deepEqual(backend.calls, [[101n, true]])

  assert.equal(attention.set(false), false)
  assert.equal(attention.set(false), false)
  assert.deepEqual(backend.calls, [[101n, true], [101n, false]])

  assert.equal(attention.set(true), true)
  attention.dispose()
  assert.deepEqual(backend.calls, [[101n, true], [101n, false], [101n, true], [101n, false]])
})

test('taskbar attention waits for a window and replaces a destroyed one', () => {
  const backend = fakeBackend()
  backend.setWindow(null)
  const attention = createTaskbarAttention({
    platform: 'win32',
    ownerPid: 4321,
    getBackend: () => backend,
  })

  assert.equal(attention.set(true), false)
  assert.deepEqual(backend.calls, [])

  backend.setWindow(101n)
  assert.equal(attention.set(true), true)
  backend.destroy(101n)
  backend.setWindow(202n)
  assert.equal(attention.set(true), true)
  assert.equal(attention.set(false), false)
  assert.deepEqual(backend.calls, [[101n, true], [202n, true], [202n, false]])
})

test('taskbar attention is a no-op outside Windows', () => {
  let loaded = false
  const attention = createTaskbarAttention({
    platform: 'linux',
    getBackend() {
      loaded = true
      throw new Error('backend should not load')
    },
  })
  assert.equal(attention.supported, false)
  assert.equal(attention.set(true), false)
  assert.equal(loaded, false)
})

async function request(handler, input = {}) {
  const {
    method = 'POST',
    headers = {},
    body = '',
  } = input
  const req = Readable.from(body === '' ? [] : [Buffer.from(body)])
  req.method = method
  req.headers = {
    host: '127.0.0.1:58272',
    'content-type': 'application/json',
    ...headers,
  }
  let status = 0
  let responseHeaders = {}
  let text = ''
  const res = {
    writeHead(code, values) {
      status = code
      responseHeaders = values
    },
    end(chunk = '') {
      text += chunk
    },
  }
  await handler(req, res)
  return { status, headers: responseHeaders, body: text === '' ? null : JSON.parse(text) }
}

test('attention endpoint accepts same-origin JSON and forwards the state', async () => {
  const calls = []
  const handler = createAttentionHandler({
    supported: true,
    set(active) {
      calls.push(active)
      return active
    },
  })

  const response = await request(handler, { body: '{"active":true}' })
  assert.equal(response.status, 200)
  assert.deepEqual(response.body, { ok: true, active: true, supported: true, flashing: true })
  assert.deepEqual(calls, [true])

  const appOrigin = await request(handler, {
    headers: { origin: 'dsh-app://app' },
    body: '{"active":false}',
  })
  assert.equal(appOrigin.status, 200)
  assert.deepEqual(calls, [true, false])
})

test('attention endpoint rejects invalid or cross-origin requests', async () => {
  let calls = 0
  const handler = createAttentionHandler({
    supported: true,
    set() {
      calls += 1
      return true
    },
  })

  const get = await request(handler, { method: 'GET' })
  assert.equal(get.status, 405)
  assert.equal(get.headers.allow, 'POST')

  const type = await request(handler, { headers: { 'content-type': 'text/plain' }, body: '{}' })
  assert.equal(type.status, 403)

  const origin = await request(handler, {
    headers: { origin: 'https://example.invalid' },
    body: '{"active":true}',
  })
  assert.equal(origin.status, 403)

  for (const body of ['', 'null', '[]', '{}', '{"active":"true"}', 'not json']) {
    assert.equal((await request(handler, { body })).status, 400)
  }
  assert.equal((await request(handler, { body: ' '.repeat(1025) })).status, 413)
  assert.equal(calls, 0)
})

test('attention endpoint reports unsupported platforms without arming anything', async () => {
  const handler = createAttentionHandler({
    supported: false,
    set() {
      throw new Error('must not flash')
    },
  })
  const response = await request(handler, { body: '{"active":true}' })
  assert.equal(response.status, 200)
  assert.deepEqual(response.body, { ok: true, active: true, supported: false, flashing: false })
})
