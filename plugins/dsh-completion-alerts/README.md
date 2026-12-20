# dsh-completion-alerts

Know when a DeepSeek Harness agent finishes running — whether you are watching the conversation or working elsewhere.

Part of the [DeepSeek Plugins](../../README.md) collection.

## What it does

When an agent starts and then stops running in a main conversation, you can get:

- **A short, gentle three-note chime.**
- **An in-app corner banner** with the conversation name, an **Open conversation** action, and a dismiss button. The rest of the banner is click-through.
- **A desktop notification** with the conversation name (Windows notifications use the browser/Electron Notification API and may ask for permission the first time).

Open **Settings → General → Notifications** to turn each channel on or off, request permission, or press **Test alert** to preview the enabled channels.

Alerts fire once on each running → idle edge of a main conversation’s agent — including while you are viewing it. They do not try to guess whether the run was a reply, an error, a cancellation, or an abort before a turn was recorded. Subagent sessions stay quiet, and old idle history or manual “Mark as unread” changes do not trigger an alert.

All preferences are stored locally in the browser profile (`localStorage`). The plugin makes no network requests and does not change model requests or conversation history.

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

- DeepSeek Harness desktop or web on the 0.3 line (`engines.dsh: ^0.3.0-rc.4`).
- No other plugin required. The desktop notifications depend on the OS/browser permission for DeepSeek Harness.

## Limits

- Alert detection is based on the client Session status table, so it only works while a DeepSeek Harness page is open.
- If desktop notifications are blocked, the in-app banner and chime still work.
- UI labels are translated in English, Chinese, Japanese, Spanish, French, German, Russian and Portuguese; the settings section is added through DSH’s official notifications slot.

## Development

The plugin is plain client-side JavaScript plus a no-op Host half:

- `client.js` — completion watcher, preferences, chime, banner and notification channels.
- `index.js` — Host half (empty `apply`).
- `cordis.patch.yml` — bundle layer inserting the `completion-alerts` row.
- `locale/*.json` — Plugin Manager metadata.
- `test/smoke.test.mjs` — manifest and client-registration checks.

Run `npm test` (or `node test/smoke.test.mjs`) in this folder.

## License

[MIT](LICENSE)
