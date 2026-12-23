# dsh-completion-alerts

Know when a DeepSeek Harness agent finishes running or needs your approval — whether you are watching the conversation or working elsewhere.

Part of the [DeepSeek Plugins](../../README.md) collection.

## What it does

When an agent starts and then stops running in a main conversation, you can get:

- **A short, gentle three-note chime.**
- **An in-app corner banner** with the conversation name, an **Open conversation** action, and a dismiss button. The rest of the banner is click-through.
- **A desktop notification** with the conversation name (Windows notifications use the browser/Electron Notification API and may ask for permission the first time).

Open **Settings → General → Notifications** to turn each channel on or off, request permission, or press **Test alert** to preview the enabled channels.

### Approval taskbar attention

In the Windows Desktop app, when an approval is waiting in any conversation and the app window is not in the foreground (including minimized to the taskbar), its taskbar button flashes. The flash stops when you return to the window or when the last pending approval is answered or withdrawn. If an approval is still waiting when you switch away again, it flashes again.

This attention channel is independent of the three completion-alert preferences. It applies only to approvals — not questions or completed runs — and only to the Windows Desktop window, not a browser tab.

Alerts fire once on each running → idle edge of a main conversation’s agent — including while you are viewing it. They do not try to guess whether the run was a reply, an error, a cancellation, or an abort before a turn was recorded. Subagent sessions stay quiet, and old idle history or manual “Mark as unread” changes do not trigger an alert.

All preferences are stored locally in the browser profile (`localStorage`). Everything runs locally: the approval watcher talks only to the plugin’s own Host route, the plugin makes no external network requests, and it does not change model requests or conversation history.

## Install

From the Plugins page, choose **Add plugin** and enter:

```text
dsh-completion-alerts
```

Or with the CLI:

```sh
dsh plugin --profile desktop add dsh-completion-alerts
```

From a checkout of this repository:

```sh
dsh plugin --profile desktop add ./plugins/dsh-completion-alerts
```

Remove the old local `@local/completion-alerts` bundle before installing this one — they register the same slots and would duplicate each other. Reload the app if the settings section does not show up right away.

## Requirements

- DeepSeek Harness `0.4.0-alpha.1` or newer on the 0.4 line (`engines.dsh: ^0.4.0-alpha.1`).
- Windows Desktop app for approval taskbar flashing. Other platforms and browser profiles keep the completion alerts without that channel.
- No other plugin required. Desktop notifications depend on the OS/browser permission for DeepSeek Harness.

## Limits

- Alert detection is based on the client Session status table, so it only works while a DeepSeek Harness page is open.
- If desktop notifications are blocked, the in-app banner and chime still work.
- Taskbar flashing is available only in the Windows Desktop app; a browser tab does not get native taskbar flashing.
- UI labels are translated in English, Chinese, Japanese, Spanish, French, German, Russian and Portuguese; the settings section is added through DSH’s official notifications slot.

## Development

The plugin is plain JavaScript with a Client half and a small Windows-only Host half:

- `client.js` — completion watcher, preferences, chime, banner, notification channels and the approval watcher.
- `index.js` — Host half registering the protected `POST /__completion-alerts/attention` route.
- `attention.js` — Windows taskbar attention using the Koffi runtime shipped with DSH Desktop.
- `cordis.patch.yml` — bundle layer inserting the `completion-alerts` row.
- `locale/*.json` — Plugin Manager metadata.
- `test/smoke.test.mjs` — manifest and client-registration checks.
- `test/attention.test.mjs` and `test/client.test.mjs` — route, approval detection and flash-state checks.
- `test/native-smoke.mjs` — manual Windows check against a disposable minimized window.

Run `npm test` in this folder. On Windows, the optional native smoke check can be run with DSH’s Electron Node runtime:

```sh
ELECTRON_RUN_AS_NODE=1 "<path to DeepSeek Harness.exe>" test/native-smoke.mjs
```

## License

[MIT](LICENSE)
