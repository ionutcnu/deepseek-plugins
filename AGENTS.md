# AGENTS.md — instructions for AI agents

This file gives AI coding agents (DeepSeek Harness, Codex, Cursor, Copilot, etc.) the context they need to work in this repository.

## What this repository is

**DeepSeek Plugins** is a public, independent collection of community-built plugins for **DeepSeek Harness (DSH)**. Each plugin is a small, installable DSH bundle.

- Owner: [@ionutcnu](https://github.com/ionutcnu)
- Repository: <https://github.com/ionutcnu/deepseek-plugins>
- Not affiliated with or endorsed by DeepSeek.
- Licence: MIT for this repository; `plugins/dsh-chat-delete` is a fork of an MIT project and keeps its original `LICENSE` — see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
- The repository is designed to grow: new plugins get their own folder under `plugins/`.

Read [README.md](README.md) for install instructions and [CONTRIBUTING.md](CONTRIBUTING.md) before making changes.

## The plugins

### `plugins/dsh-inline-dictation` — package `dsh-inline-dictation`

Click **Live** in the composer microphone seat, speak, and watch text appear in the draft while you talk. A pause of about 0.5 s commits the current phrase and the next phrase continues; **Stop** ends the session. It **replaces** the built-in Voice input microphone (same composer slot). Recognition goes through the official Voice input speech service (local SenseVoice by default) — no extra model or API key. The plugin is client-only; `client.js` holds almost everything. Requires the official Voice input bundle enabled and its model prepared. Tested on DSH 0.3.0-rc.4; `engines.dsh` is `^0.3.0-rc.4`.

### `plugins/dsh-completion-alerts` — package `dsh-completion-alerts`

When an agent in a **main** conversation finishes running, this plugin can play a short chime, show a clickable in-app banner, and/or send a desktop notification with the conversation title. Each channel is toggled in **Settings → General → Notifications**, which also has **Test alert**. Subagent sessions stay quiet; old idle history does not trigger alerts. In the Windows Desktop app, the Host half uses DSH’s Koffi runtime to flash the taskbar button while any conversation waits for approval and the window is unfocused or minimized. Preferences live in `localStorage`; the approval signal goes only to the plugin’s local Host route.

### `plugins/dsh-chat-delete` — package `dsh-chat-delete`

**Permanently** deletes a chat session from its sidebar **…** menu (and right-click menu), after a confirmation dialog. It stops running work first via the official `workspace/session-stop` event, detaches the live session, deletes its log directory, projection-cache rows, workspace accounting, archive and pin records, and cascades to `origin: subagent` descendants. It then announces `api-session/removed` so clients update. Optional agent tools `session_list` and `session_delete` are enabled by default and toggled via `exposeAgentTools` (Plugins → Session Delete → Configure). The UI path always works. There is **no undo/recycle bin**.

This folder is a fork of [@hualiong/dsh-session-delete](https://github.com/hualiong/dsh-session-delete) 0.4.4 (MIT). Original copyright and licence are preserved. It has both `src/index.js` (Host: delete engine, HTTP endpoint, tools) and `src/client.js` (menu, dialog, settings page). Internal ids from upstream are kept: bundle row `session-delete`, endpoint `POST /__session-delete/delete`. Do not rename them without updating both sides and the tests.

## Working here

```sh
# from the repository root
npm install --prefix plugins/dsh-chat-delete   # only its Host tests import DSH runtime packages
npm test                                       # syntax checks + all suites

cd plugins/<name> && npm test                  # a single suite
```

- Plain ESM JavaScript, **no build step**. Node.js 22+; CI uses Node 24.
- `npm test` runs [scripts/test-all.mjs](scripts/test-all.mjs). The three plugins currently have 26 tests across five test files.
- There is no lockfile for the two client-only plugins. `plugins/dsh-chat-delete` has its own `package-lock.json`.
- A DSH plugin is a bundle: `package.json` has `dsh.bundle.patch` → `cordis.patch.yml`; client plugins also declare `dsh.client` and export `./client`. The client module uses `window.__ModuleLoader__.load({ id: <package name>, … })`.
- Keep the client module id, package name and `cordis.patch.yml` row name in sync when renaming a plugin (see the existing three for examples).
- Adding or changing behaviour: update that plugin's `README.md` and `CHANGELOG.md`, and add or adjust a test.

## Safety and boundaries for agents

- **Never test `dsh-chat-delete` against real sessions.** Its unit tests create a temporary `DSH_HOME`; use those, or a throwaway session explicitly created for the test. Deletion is permanent.
- Do not commit credentials, tokens, personal conversation content, recordings, caches or `node_modules`.
- Do not bump versions, tag releases or publish to npm unless the user/maintainer asks.
- Before adding a new plugin or feature, search npm, GitHub (`topic:dsh-plugin`) and the community indexes for existing work; prefer contributing upstream over duplicating.
- Only claim DSH compatibility you actually tested. Current baselines: DSH 0.3.0-rc.4 for inline dictation; DSH 0.4.0-alpha.1 for completion alerts (0.2+); DSH 0.3.0-rc.4 and 0.4.0-alpha.1 for chat delete 0.2.0.
- If you change a plugin installed in a DSH profile, reload it (disable + re-enable on Plugins, or reload the window). Do not install competing copies of the same feature; old local names are listed in the README.
