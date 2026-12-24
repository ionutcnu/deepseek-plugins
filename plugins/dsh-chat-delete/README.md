# dsh-chat-delete

Permanently delete DeepSeek Harness chat sessions from the sidebar — with a confirmation dialog and full cleanup.

> Community fork of [@hualiong/dsh-session-delete](https://github.com/hualiong/dsh-session-delete) 0.4.4 (MIT), repackaged for the [DeepSeek Plugins](../../README.md) collection by [@ionutcnu](https://github.com/ionutcnu). The original copyright and MIT licence are preserved in [LICENSE](LICENSE).

## What it does

- Adds a **Delete session** item to every session row’s **…** menu (and right-click menu).
- Opens a confirmation dialog showing the session name and ID. If the session has running work, the dialog lists it and the delete first asks the Host to stop that work.
- Deletes the session end to end: live session state, its log directory, projection-cache rows, workspace accounting, archive and pin records. Connected clients are told the session is gone, so the sidebar row disappears immediately.
- **Cascades to subagent sessions** (`origin: subagent`, any depth). Ordinary forks are not subagent children and are not included.
- **Optional agent tools** — `session_list` and `session_delete` — are registered by default. `session_delete` refuses the caller’s own session and any busy session or subtree.
- Deleting the **current** session clears the main view, the same way the built-in Archive action does.

## Install

From the Plugins page, choose **Add plugin** and enter:

```text
dsh-chat-delete
```

Or with the CLI:

```sh
dsh plugin --profile desktop add dsh-chat-delete
```

From a checkout of this repository:

```sh
dsh plugin --profile desktop add ./plugins/dsh-chat-delete
```

Remove the earlier `@hualiong/dsh-session-delete` (or any other session-delete plugin) before installing this one — two copies would register the same menu row. Reload the page if the menu item does not appear straight away.

## Requirements

- DeepSeek Harness on the 0.3 line or 0.4.0-alpha.1; `engines.dsh` is `^0.3.0-rc.1 || ^0.4.0-alpha.1` (tested on 0.3.0-rc.4 and 0.4.0-alpha.1).
- Node.js 20+ for the Host half.
- Works in the Desktop app and in a Web profile.

## Using it

1. Open the **…** menu on a chat row → **Delete session** (or right-click the row).
2. Read the confirmation and press **Delete**.
3. If the chat is running work, confirm the stop-and-delete dialog; the plugin stops its turn/jobs/schedules/subagents through the official `workspace/session-stop` event first.

### Agent tools and the setting

By default the plugin also exposes two agent tools:

- `session_list` — list sessions grouped by workspace (read-only).
- `session_delete` — delete an idle session and its subagent tree; refuses the current or a busy session.

To turn those off (or back on): **Plugins → Session Delete → Configure → “Expose session tools to Agents”**. The UI delete action is always available. The setting persists as `exposeAgentTools` on the `session-delete` row.

## What is (and is not) removed

Removed: the session log directory/directories, projection-cache rows, workspace session accounting, archive/pin records, and the same data for subagent descendants.

Not removed: the workspace itself, ordinary fork sessions, attachments and other shared workspace data. Deletion is permanent — the UI does not offer an undo or recycle bin.

The delete endpoint only accepts same-origin `application/json` POST requests with a bounded body.

## Development

- `src/index.js` — Host half: deletion engine, workspace/cache cleanup, optional agent tools, HTTP endpoint at `POST /__session-delete/delete`.
- `src/client.js` — Client half: sidebar menu item, confirmation dialog and the settings page.
- `cordis.patch.yml` — bundle layer inserting the `session-delete` row.
- `locale/en.json`, `locale/zh.json` — Plugin Manager metadata.
- `test/session-delete.test.js` — deletion, cascade, storage-cleanup and HTTP-gate tests.

Run `npm test` (or `node test/session-delete.test.js`) in this folder.

## Credits and licence

MIT. Based on [@hualiong/dsh-session-delete](https://github.com/hualiong/dsh-session-delete); the original `LICENSE` is kept unchanged. See [CHANGELOG.md](CHANGELOG.md) for the changes in this fork.

![dsh-chat-delete confirmation dialog](https://github.com/user-attachments/assets/56a43ac4-c18d-4b16-ae43-e05004c8e081)
