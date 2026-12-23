/**
 * Windows taskbar attention for pending approvals.
 *
 * The Web GUI asks this Host helper to start or stop flashing its Desktop
 * window. DSH Desktop carries Koffi for its own Win32 integrations, so the
 * bundle can use the same native bridge without patching the installed app.
 */
import { createRequire } from 'node:module'
import { join } from 'node:path'

const MAX_BODY_BYTES = 1024
const FLASHW_STOP = 0
const FLASHW_ALL = 3
const FLASHW_TIMERNOFG = 12
const WIN32_BACKEND = Symbol.for('dsh-completion-alerts/win32-backend-v1')

function loadKoffi() {
  const localRequire = createRequire(import.meta.url)
  try {
    return localRequire('koffi')
  } catch (localError) {
    const hostEntry = process.argv[1]
    if (typeof hostEntry === 'string' && hostEntry !== '') {
      try {
        return createRequire(hostEntry)('koffi')
      } catch {
        // Fall through to the installation anchor used by manual smoke checks.
      }
    }
    const installDir = process.env.DSH_INSTALL_DIR
    if (typeof installDir !== 'string' || installDir === '') throw localError
    return createRequire(join(installDir, 'package.json'))('koffi')
  }
}

function createWindowsBackend() {
  if (globalThis[WIN32_BACKEND] !== undefined) return globalThis[WIN32_BACKEND]

  const koffi = loadKoffi()
  const user32 = koffi.load('user32.dll')
  const FLASHWINFO = koffi.struct('COMPLETION_ALERTS_FLASHWINFO', {
    cbSize: 'uint32',
    hwnd: 'void *',
    dwFlags: 'uint32',
    uCount: 'uint32',
    dwTimeout: 'uint32',
  })
  koffi.struct('COMPLETION_ALERTS_RECT', {
    left: 'long',
    top: 'long',
    right: 'long',
    bottom: 'long',
  })
  const EnumWindowsProc = koffi.proto('bool __stdcall CompletionAlertsEnumWindowsProc(void *hwnd, intptr_t lParam)')
  const enumWindows = user32.func('bool __stdcall EnumWindows(CompletionAlertsEnumWindowsProc *callback, intptr_t lParam)')
  const getWindowThreadProcessId = user32.func('uint32 __stdcall GetWindowThreadProcessId(void *hWnd, _Out_ uint32 *processId)')
  const isWindowVisible = user32.func('bool __stdcall IsWindowVisible(void *hWnd)')
  const isIconic = user32.func('bool __stdcall IsIconic(void *hWnd)')
  const getWindow = user32.func('void * __stdcall GetWindow(void *hWnd, uint32 command)')
  const getWindowRect = user32.func('bool __stdcall GetWindowRect(void *hWnd, _Out_ COMPLETION_ALERTS_RECT *rect)')
  const isWindow = user32.func('bool __stdcall IsWindow(void *hWnd)')
  const flashWindowEx = user32.func('bool __stdcall FlashWindowEx(COMPLETION_ALERTS_FLASHWINFO *info)')
  const flashInfoSize = koffi.sizeof(FLASHWINFO)

  const backend = {
    findMainWindow(ownerPid) {
      const candidates = []
      const enumerated = enumWindows((hwnd) => {
        const processId = [0]
        getWindowThreadProcessId(hwnd, processId)
        if (processId[0] !== ownerPid) return true
        if (!isWindowVisible(hwnd)) return true
        if (getWindow(hwnd, 4)) return true

        const iconic = Boolean(isIconic(hwnd))
        let area = 0
        if (!iconic) {
          const rect = { left: 0, top: 0, right: 0, bottom: 0 }
          if (getWindowRect(hwnd, rect)) {
            area = Math.max(0, rect.right - rect.left) * Math.max(0, rect.bottom - rect.top)
          }
        }
        candidates.push({ hwnd, iconic, area })
        return true
      }, 0)
      if (!enumerated) throw new Error('EnumWindows failed')
      candidates.sort((left, right) => Number(right.iconic) - Number(left.iconic) || right.area - left.area)
      return candidates.length === 0 ? null : candidates[0].hwnd
    },
    isWindow(hwnd) {
      return Boolean(isWindow(hwnd))
    },
    flash(hwnd, active) {
      flashWindowEx({
        cbSize: flashInfoSize,
        hwnd,
        dwFlags: active ? (FLASHW_ALL | FLASHW_TIMERNOFG) : FLASHW_STOP,
        uCount: 0,
        dwTimeout: 0,
      })
    },
  }
  globalThis[WIN32_BACKEND] = backend
  return backend
}

/**
 * Track one Desktop window's taskbar flashing for the current pending state.
 * @param {object} [options]
 * @param {NodeJS.Platform} [options.platform]
 * @param {number} [options.ownerPid]
 * @param {() => object} [options.getBackend]
 * @param {Console} [options.logger]
 */
export function createTaskbarAttention({
  platform = process.platform,
  ownerPid = process.ppid,
  getBackend = createWindowsBackend,
  logger = console,
} = {}) {
  const supported = platform === 'win32'
  let backend = null
  let hwnd = null
  let flashing = false
  let loadFailureReported = false

  function acquireBackend() {
    if (backend !== null) return backend
    try {
      backend = getBackend()
    } catch (error) {
      if (!loadFailureReported) {
        loadFailureReported = true
        logger.warn('[completion-alerts] Taskbar attention is unavailable:', error)
      }
    }
    return backend
  }

  function apply(active) {
    if (!supported) return false
    try {
      const api = acquireBackend()
      if (api === null) return false

      if (active) {
        if (flashing && hwnd !== null && api.isWindow(hwnd)) return true
        flashing = false
        hwnd = null
        const found = api.findMainWindow(ownerPid)
        if (found === null || found === undefined || found === 0 || found === 0n) return false
        api.flash(found, true)
        hwnd = found
        flashing = true
        return true
      }

      if (hwnd !== null && api.isWindow(hwnd)) api.flash(hwnd, false)
      hwnd = null
      flashing = false
      return false
    } catch (error) {
      logger.warn('[completion-alerts] Could not update taskbar attention:', error)
      hwnd = null
      flashing = false
      return false
    }
  }

  return {
    supported,
    set: apply,
    dispose() {
      if (flashing || hwnd !== null) apply(false)
    },
  }
}

function sendJson(res, status, value, extraHeaders = {}) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(body)
}

function isJsonRequest(headers) {
  const contentType = headers?.['content-type']
  return typeof contentType === 'string' && contentType.toLowerCase().startsWith('application/json')
}

function isSameOrigin(headers) {
  const origin = headers?.origin
  if (typeof origin !== 'string' || origin === '') return true
  try {
    const url = new URL(origin)
    // The Desktop renderer uses its own app protocol, not a cross-site web origin.
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return true
    return url.host === headers.host
  } catch {
    return true
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let settled = false
    const fail = (error) => {
      if (settled) return
      settled = true
      reject(error)
    }
    req.on('data', (chunk) => {
      if (settled) return
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        fail(Object.assign(new Error('body too large'), { code: 'BODY_TOO_LARGE' }))
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (settled) return
      settled = true
      resolve(Buffer.concat(chunks).toString('utf8'))
    })
    req.on('error', fail)
    req.on('aborted', () => fail(Object.assign(new Error('request aborted'), { code: 'BODY_ABORTED' })))
  })
}

function parseAttentionRequest(raw) {
  let value
  try {
    value = JSON.parse(raw)
  } catch {
    return null
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  return typeof value.active === 'boolean' ? value.active : null
}

/**
 * Create the same-origin POST handler used by the Desktop renderer.
 * @param {{ supported: boolean, set: (active: boolean) => boolean }} attention
 */
export function createAttentionHandler(attention) {
  return async (req, res) => {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: 'method not allowed' }, { allow: 'POST' })
      return
    }
    if (!isJsonRequest(req.headers) || !isSameOrigin(req.headers)) {
      sendJson(res, 403, { error: 'forbidden' })
      return
    }

    let raw
    try {
      raw = await readBody(req)
    } catch (error) {
      if (error?.code === 'BODY_TOO_LARGE') {
        sendJson(res, 413, { error: 'body too large' })
        return
      }
      sendJson(res, 400, { error: 'bad request body' })
      return
    }

    const active = parseAttentionRequest(raw)
    if (active === null) {
      sendJson(res, 400, { error: 'active boolean required' })
      return
    }

    if (!attention.supported) {
      sendJson(res, 200, { ok: true, active, supported: false, flashing: false })
      return
    }
    sendJson(res, 200, { ok: true, active, supported: true, flashing: attention.set(active) })
  }
}
