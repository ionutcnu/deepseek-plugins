# Inline dictation

Click **Live** in the composer and speak. Words appear in the draft while you talk; a short pause commits the phrase and starts the next one.

A small, local-first [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) plugin that takes over the composer's microphone seat and uses the speech service from the official **Voice input** bundle — no extra model, no API key, no second microphone button. Part of the [DeepSeek Plugins](../../README.md) collection.

## What it gives you

- **Click, don't hold.** Press **Live** once, speak several phrases, press **Stop**.
- **Text while you speak.** The partial transcript is revised in the draft roughly twice a second.
- **Pause commits.** About half a second of silence commits the phrase and starts a new tail.
- **One microphone seat.** Replaces the stock record-then-insert microphone instead of adding another control.
- **It only edits its own tail.** Moving the caret or editing the draft elsewhere ends dictation and keeps the last phrase for **Insert**.
- **Local by default.** It reuses the Voice input speech provider you already configured (normally the local SenseVoice model). This plugin makes no network request of its own and stores no transcript.

## How it differs from existing dictation plugins

| Plugin | Interaction | Speech stack | UI |
|---|---|---|---|
| **Inline dictation** | Click **Live**, speak several phrases, pause to commit | Reuses the official Voice input service | Replaces the composer's microphone |
| [Linktp/dsh-live-dictation](https://github.com/Linktp/dsh-live-dictation) | Hold **Alt**, release to finish | Reuses the official Voice input service; re-recognises the whole phrase | Its own capsule beside the microphone |
| [dsh-voice-mode](https://github.com/qishuilalala/dsh-voice-mode) | Continuous or hold-to-talk | Its own local streaming ASR models; TTS, captions, barge-in | Replaces the microphone with a full voice UI |

Inline dictation is intentionally the small option: click-to-start, in-place in the composer, pause-based phrase commits, and only the speech service that Voice input already ships.

## Requirements

- DeepSeek Harness `^0.3.0-rc.4` (0.3 line).
- The official **Voice input** bundle enabled, with a working speech provider (Plugins → Voice input → Download and prepare for the default local model).
- Microphone permission for DeepSeek Harness.
- A chat composer that supports draft insertion.

## Install

From the Plugins page, use **Add plugin** and enter:

```text
dsh-inline-dictation
```

Or with the CLI:

```sh
dsh plugin --profile desktop add dsh-inline-dictation
```

From a checkout of this repository:

```sh
dsh plugin --profile desktop add ./plugins/dsh-inline-dictation
```

Remove the old local `@local/live-dictation` bundle before installing this one — both occupy the composer microphone seat. If the **Live** button is not there immediately, reload the page.

## Use

1. Open a chat and put the caret in the composer.
2. Click **Live** in the composer toolbar (where the Voice input microphone normally is).
3. Speak. The phrase appears in the draft while you talk; a pause commits it and starts the next phrase.
4. Click **Stop** to finish and keep the committed text. While opening or finishing, the button reads **Cancel**.
5. Edit or send the draft as usual.

If the draft changes elsewhere or the caret moves while dictating, the plugin stops and keeps the last phrase for **Insert**.

## Limits

- Dictation is anchored where it started. Moving the cursor or editing the draft elsewhere ends the session.
- Recognition latency depends on the local model and CPU; long phrases commit at a forced boundary after about 4.5 seconds of speech.
- Text may change once or twice as more audio arrives.
- No wake word, no hands-free listening, no automatic send.
- UI labels are currently English only.

See [docs/DETAIL.md](docs/DETAIL.md) for the full behaviour notes.

## Privacy

Audio goes to the speech provider configured in the official Voice input bundle. With its default local SenseVoice provider, audio stays on this machine; if you configured a cloud provider there, that provider receives the audio. This plugin sends no additional network requests, keeps no transcript, and only opens the microphone while you are dictating.

## Development

The package is plain JavaScript with no build step:

- `index.js` — Host half (no-op; the plugin is client-side).
- `client.js` — microphone capture, phrase segmentation, speech Remote calls and draft insertion.
- `cordis.patch.yml` — bundle layer inserting the `inline-dictation` row.
- `locale/en.json` — Plugin Manager metadata.
- `docs/DETAIL.md` — detailed behaviour notes and limits.

Check syntax with:

```sh
node --check index.js
node --check client.js
```

Run the smoke tests with `npm test` (or `node test/smoke.test.mjs`). They check the manifest, the bundle patch, and that the client registers the inline dictation slot.

Install a local checkout through **Add plugin** or the CLI command above. Issues and pull requests are welcome.

## License

[MIT](LICENSE)
