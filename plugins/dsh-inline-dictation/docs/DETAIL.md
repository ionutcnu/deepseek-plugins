# Inline dictation

Click **Live** in the composer and speak. Your words appear in the draft while you talk, one phrase at a time; a short pause commits the phrase and starts the next one.

## What makes it different

- **It takes over the composer microphone seat.** The built-in record-then-insert microphone is replaced — there are not two microphone buttons.
- **Click, not hold.** Press **Live** once, speak several phrases, then press **Stop**.
- **Text appears as you speak.** A partial transcript is revised in place roughly twice a second.
- **Pause commits.** About half a second of silence after a phrase commits it to the draft and starts a new tail.
- **It reuses what you already have.** Speech recognition is the service exposed by the official Voice input bundle (normally the local SenseVoice model). There is no second speech stack, extra model download, API key or account to configure here.
- **It stays out of your way.** Only the tail the plugin wrote is replaced. Moving the caret or editing the draft elsewhere ends dictation and keeps the last phrase for **Insert**.

Other public dictation plugins take different approaches:

- [`Linktp/dsh-live-dictation`](https://github.com/Linktp/dsh-live-dictation) — hold **Alt**, re-recognise the whole growing phrase, and use a separate capsule beside the stock microphone.
- [`dsh-voice-mode`](https://github.com/qishuilalala/dsh-voice-mode) — a full voice suite with its own streaming ASR models, reply read-aloud, captions, barge-in and many settings.

Inline dictation is deliberately smaller: click-to-start, in-place, pause-based commits, and the speech model that Voice input already ships.

## Use

1. Prepare the Voice input model once: **Plugins → Voice input → Download and prepare** (needed by the default local provider).
2. In a chat, put the caret in the composer.
3. Click **Live** in the composer toolbar. While the microphone is opening, the same control reads **Cancel**.
4. Speak. A partial transcript appears in the draft; about half a second of silence commits the phrase and starts the next one.
5. Click **Stop** when you are done. While the last phrase is being transcribed, the button reads **Cancel** and stops immediately.
6. Edit or send the draft as usual.

If the draft changes elsewhere or the caret moves while dictating, the plugin stops and keeps the last phrase. Press **Insert** to put it at the current cursor.

## How it works

The browser captures mono 16 kHz audio and uses energy-based silence detection to split phrases. It sends only the current phrase to the Voice input speech Remote and updates its own tail of the draft with the returned text. Speech never leaves the machine unless the Voice input provider you chose is itself a cloud provider. This plugin sends no network request of its own and stores no transcript.

## Limits

- Dictation is anchored where you started it. Moving the cursor or editing the draft elsewhere while dictating ends the session; the last phrase is kept for **Insert**.
- Recognition latency depends on the local model and the machine's CPU.
- Long phrases are committed at a forced boundary after about 4.5 seconds of speech even without a pause.
- Text is revised as more audio arrives, so a word may change before it is committed.
- No wake word, no hands-free listening, no automatic send — you review and send the draft.
- UI labels are currently English only.

## Requirements

- DeepSeek Harness 0.3.0-rc.4 or newer in the 0.3 line.
- The official Voice input bundle enabled, with a working speech provider (default: local SenseVoice model).
- Microphone permission for DeepSeek Harness.
- A composer that supports draft insertion (the normal chat composer).

## License

MIT.
