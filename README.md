# DeepSeek Harness Plugins

Community plugins for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) by [@ionutcnu](https://github.com/ionutcnu).

Three small, independent plugins. Each is a standalone DSH bundle you can install alone or together.

| Plugin | npm package | What it does |
|---|---|---|
| [Inline dictation](plugins/dsh-inline-dictation/README.md) | `dsh-inline-dictation` | Click **Live** in the composer and speak: text appears in the draft while you talk, commits at pauses, and reuses the local Voice input model. |
| [Completion alerts](plugins/dsh-completion-alerts/README.md) | `dsh-completion-alerts` | Chime, in-app banner and desktop notification when an agent finishes, plus taskbar flashing for pending approvals in Windows Desktop. Settings in General → Notifications. |
| [Chat delete](plugins/dsh-chat-delete/README.md) | `dsh-chat-delete` | Permanently delete a chat session from its sidebar menu — with confirmation, work-stop, cleanup and subagent cascade. |

Unofficial community plugins. Not affiliated with or endorsed by DeepSeek. **Deletion is permanent** — read the dialog before pressing Delete.

AI coding agents: start with [AGENTS.md](AGENTS.md) for repository context and boundaries.

## What each plugin does

### Inline dictation — `dsh-inline-dictation`

Click **Live** in the composer’s microphone seat and speak. The partial transcript is revised in the draft while you talk; about half a second of silence commits a phrase and the next phrase continues after it. **Stop** ends the session. It replaces the stock Voice input microphone and reuses the official Voice input speech service (local SenseVoice by default) — no extra model or API key. If the caret moves or the draft is edited elsewhere, dictation stops and keeps the last phrase for **Insert**. Requires the official Voice input bundle with a prepared model. See the [plugin README](plugins/dsh-inline-dictation/README.md) for details.

### Completion alerts — `dsh-completion-alerts`

When an agent in a main conversation stops running, get a short chime, a clickable in-app corner banner, and/or a desktop notification with the conversation title. In the Windows Desktop app, its taskbar button also flashes while any conversation has an approval waiting and the window is unfocused or minimized; returning to the window or resolving the last approval stops it. Completion channels can be switched on or off in **Settings → General → Notifications**, which also has a **Test alert** button and the notification permission control. Subagent sessions stay quiet, preferences are stored locally, and the plugin makes no external network requests. See the [plugin README](plugins/dsh-completion-alerts/README.md).

### Chat delete — `dsh-chat-delete`

Adds **Delete session** to a chat’s **…** menu with a confirmation dialog. It stops the session’s running work first (through the official `workspace/session-stop` event), then permanently removes its live state, log directory, projection cache, workspace accounting, archive/pin records and its `origin: subagent` descendants; the sidebar updates immediately. Optional agent tools `session_list` / `session_delete` are on by default and can be turned off in the plugin’s Configure page (`exposeAgentTools`). There is **no undo or recycle bin**. A community fork of [@hualiong/dsh-session-delete](https://github.com/hualiong/dsh-session-delete) with attribution preserved. See the [plugin README](plugins/dsh-chat-delete/README.md).

## Install

Requirements: `dsh-completion-alerts` 0.2+ requires DeepSeek Harness **0.4.0-alpha.1** or newer on the 0.4 line. `dsh-chat-delete` 0.2.0 supports **0.3.0-rc.4** on the 0.3 line and **0.4.0-alpha.1**. `dsh-inline-dictation` currently requires **0.3.0-rc.4** or newer on the 0.3 line. Check each plugin’s README for its `engines.dsh` range. For source installs you also need Git. The commands below use the Desktop profile (`desktop`); use `web` or your own profile name if you run a Web profile.

### From npm

Once the packages are published:

```sh
dsh plugin --profile desktop add dsh-inline-dictation
dsh plugin --profile desktop add dsh-completion-alerts
dsh plugin --profile desktop add dsh-chat-delete
```

You can also open **Plugins → Add plugin** and enter a package name.

### From a clone of this repository

```sh
git clone https://github.com/ionutcnu/deepseek-plugins.git
cd deepseek-plugins
dsh plugin --profile desktop add ./plugins/dsh-inline-dictation
dsh plugin --profile desktop add ./plugins/dsh-completion-alerts
dsh plugin --profile desktop add ./plugins/dsh-chat-delete
```

After installing, reload the DeepSeek Harness window (or restart the app).

### Replacing the earlier local copies

If you used the earlier local prototypes, remove them before installing the matching package here — they occupy the same slots:

```sh
dsh plugin --profile desktop remove @local/live-dictation
dsh plugin --profile desktop remove @local/completion-alerts
dsh plugin --profile desktop remove @hualiong/dsh-session-delete
```

Then install `dsh-inline-dictation`, `dsh-completion-alerts` and `dsh-chat-delete` as above.

## Repository layout

```text
plugins/
  dsh-inline-dictation/    # Live dictation in the composer microphone seat
  dsh-completion-alerts/   # Completion channels + approval taskbar attention
  dsh-chat-delete/         # Permanent session delete (fork of @hualiong/dsh-session-delete)
scripts/test-all.mjs       # Runs every plugin test suite
.github/                   # Issue forms, PR template, CI
```

Each folder contains its own `package.json`, `README.md`, tests and `CHANGELOG.md`. A plugin is plain JavaScript — no build step.

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Bug reports should use the issue form and include the plugin version, DSH version, OS and reproduction steps. Security problems go through [SECURITY.md](SECURITY.md).

The project follows the [Contributor Covenant](CODE_OF_CONDUCT.md). For a first contribution, a focused bug report, a README fix or a small test is as useful as a feature PR.

## Development

Node.js 22+ (tested with Node 24) is required for the tests. No global tooling is needed for the dictation and completion-alerts suites.

```sh
git clone https://github.com/ionutcnu/deepseek-plugins.git
cd deepseek-plugins
npm install --prefix plugins/dsh-chat-delete   # its host tests import DSH runtime packages
npm test                                       # every suite, via scripts/test-all.mjs
```

Or run a single suite:

```sh
cd plugins/dsh-inline-dictation && npm test
cd plugins/dsh-completion-alerts && npm test
cd plugins/dsh-chat-delete && npm test
```

To try a plugin in a running profile, install its folder with `dsh plugin --profile desktop add ./plugins/<name>`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the details.

## License

[MIT](LICENSE). `dsh-chat-delete` is a fork of [@hualiong/dsh-session-delete](https://github.com/hualiong/dsh-session-delete) (MIT); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and the licence file in that folder.
