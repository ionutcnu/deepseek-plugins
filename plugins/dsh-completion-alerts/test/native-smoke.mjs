/**
 * Manual Windows smoke check. Run with DSH's Electron Node runtime:
 * ELECTRON_RUN_AS_NODE=1 <DeepSeek Harness.exe> test/native-smoke.mjs
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { createTaskbarAttention } from '../attention.js'

const formScript = [
  'Add-Type -AssemblyName System.Windows.Forms',
  '$form = New-Object System.Windows.Forms.Form',
  "$form.Text = 'Completion Alerts Taskbar Smoke Test'",
  '$form.Width = 360',
  '$form.Height = 160',
  "$form.WindowState = 'Minimized'",
  '$timer = New-Object System.Windows.Forms.Timer',
  '$timer.Interval = 12000',
  '$timer.Add_Tick({ $timer.Stop(); $form.Close() })',
  '$timer.Start()',
  '[System.Windows.Forms.Application]::Run($form)',
].join('; ')

const child = spawn('powershell.exe', [
  '-NoProfile',
  '-NonInteractive',
  '-STA',
  '-WindowStyle',
  'Hidden',
  '-Command',
  formScript,
], { stdio: 'ignore', windowsHide: true })

try {
  const attention = createTaskbarAttention({ ownerPid: child.pid })
  let armed = false
  for (let attempt = 0; attempt < 100 && !armed; attempt += 1) {
    armed = attention.set(true)
    if (!armed) await delay(100)
  }
  assert.equal(armed, true, 'the minimized test window should be found')
  assert.equal(attention.set(true), true, 'arming should be idempotent')
  assert.equal(attention.set(false), false, 'stopping should clear the flash')
  assert.equal(attention.set(true), true, 'a second pending state should re-arm')
  attention.dispose()
  console.log('Native smoke check passed: found minimized window, armed, stopped, and re-armed.')
} finally {
  child.kill()
}
