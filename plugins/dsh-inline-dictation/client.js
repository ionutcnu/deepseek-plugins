/**
 * Inline dictation: captures the microphone, segments speech at pauses, and
 * writes the recognized text into the composer draft while the user is still
 * talking.
 *
 * The browser owns audio and insertion; the Host owns the local voice model
 * through the speech Remote that the Voice input plugin mounts.
 */
window.__ModuleLoader__.load({
  id: 'dsh-inline-dictation',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useRef, useState } = React

    const RATE = 16000
    const FRAME = 4096
    /** Poll cadence; the real gap between requests adapts to the measured model speed. */
    const TICK_MS = 120
    const MIN_SPEECH_MS = 250
    /** Silence that closes a phrase. Shorter phrases mean faster recognition. */
    const PAUSE_MS = 480
    /** Hard segment cap: bounds how much audio is re-sent on every partial. */
    const MAX_SEGMENT_MS = 4500
    const MIN_PARTIAL_MS = 250
    /** New audio required before asking the model again. */
    const MIN_DELTA_MS = 220
    const MIN_COMMIT_MS = 120
    const MAX_PARTIAL_CHARS = 160

    // ---------------------------------------------------------------- helpers

    /** Encode mono float samples as the PCM16 WAV the Host provider accepts. */
    function encodeWave(samples) {
      const bytes = new Uint8Array(44 + samples.length * 2)
      const view = new DataView(bytes.buffer)
      const text = (at, value) => {
        for (let i = 0; i < value.length; i += 1) bytes[at + i] = value.charCodeAt(i)
      }
      text(0, 'RIFF')
      view.setUint32(4, bytes.length - 8, true)
      text(8, 'WAVE')
      text(12, 'fmt ')
      view.setUint32(16, 16, true)
      view.setUint16(20, 1, true)
      view.setUint16(22, 1, true)
      view.setUint32(24, RATE, true)
      view.setUint32(28, RATE * 2, true)
      view.setUint16(32, 2, true)
      view.setUint16(34, 16, true)
      text(36, 'data')
      view.setUint32(40, samples.length * 2, true)
      for (let i = 0; i < samples.length; i += 1) {
        const sample = Math.max(-1, Math.min(1, samples[i]))
        view.setInt16(44 + i * 2, Math.round(sample * (sample < 0 ? 32768 : 32767)), true)
      }
      return bytes
    }

    /** Base64 the WAV bytes for the JSON Remote carrier. */
    function base64Bytes(bytes) {
      let text = ''
      for (let i = 0; i < bytes.length; i += 8192) {
        text += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192))
      }
      return btoa(text)
    }

    /** Collapse model whitespace into one speaker-friendly line. */
    function normalizeText(value) {
      return String(value == null ? '' : value).replace(/\s+/gu, ' ').trim()
    }

    /** Streaming linear resampler for contexts that refuse a 16 kHz rate. */
    function createResampler(inRate, outRate) {
      const ratio = outRate / inRate
      let pending = new Float32Array(0)
      return (input) => {
        const merged = new Float32Array(pending.length + input.length)
        merged.set(pending, 0)
        merged.set(input, pending.length)
        const outLength = Math.floor((merged.length - 1) * ratio)
        if (outLength <= 0) {
          pending = merged
          return new Float32Array(0)
        }
        const out = new Float32Array(outLength)
        for (let i = 0; i < outLength; i += 1) {
          const position = i / ratio
          const index = Math.floor(position)
          const fraction = position - index
          const left = merged[index]
          const right = merged[Math.min(index + 1, merged.length - 1)]
          out[i] = left + (right - left) * fraction
        }
        pending = merged.slice(Math.floor(outLength / ratio))
        return out
      }
    }

    /**
     * Own the exact text range this session inserted, so later revisions
     * replace only that tail and leave the rest of the draft untouched.
     */
    function createSink(inputActions) {
      let base = null
      let tail = 0
      let lost = false
      let wrote = false
      function apply(text) {
        if (lost) return false
        let capture
        try {
          capture = inputActions.captureInsertion()
        } catch (error) {
          lost = true
          return false
        }
        if (base === null) base = capture.start
        else if (capture.start !== base + tail) {
          // Before the first word the caret may legitimately move; adopt it once.
          if (wrote) {
            lost = true
            return false
          }
          base = capture.start
        }
        let accepted = false
        try {
          accepted = inputActions.insertText(text, {
            start: base,
            end: base + tail,
            draftRev: capture.draftRev,
          })
        } catch (error) {
          lost = true
          return false
        }
        if (!accepted) {
          lost = true
          return false
        }
        tail = text.length
        if (text.length > 0) wrote = true
        return true
      }
      return {
        /** Remember where dictation started, before the first word arrives. */
        anchor() {
          if (base !== null) return true
          try {
            base = inputActions.captureInsertion().start
            return true
          } catch (error) {
            return false
          }
        },
        /** Replace the live tail with the current hypothesis. */
        preview(text) {
          return apply(text)
        },
        /** Keep the phrase as committed text and start a new tail after it. */
        commit(text) {
          const clean = normalizeText(text)
          if (clean === '' && tail === 0) return true
          const full = clean === '' ? '' : clean + ' '
          if (!apply(full)) return false
          base += full.length
          tail = 0
          return true
        },
        /** Drop an uncommitted tail, for example on cancel. */
        discard() {
          return tail === 0 ? true : apply('')
        },
      }
    }

    function describeFailure(error) {
      if (!error) return 'Live dictation failed.'
      const name = String(error.name || '')
      if (name === 'NotAllowedError' || name === 'SecurityError') return 'Microphone permission denied.'
      if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'No microphone found.'
      if (name === 'NotReadableError') return 'The microphone is busy in another application.'
      const text = String(error.message || error)
      if (/not ready|unprepared|preparation/i.test(text)) {
        return 'The voice model is not ready. Open Plugins → Voice input → Download and prepare.'
      }
      if (/invalid-audio|no audio|empty/i.test(text)) return 'No speech was recognized.'
      return text
    }

    function delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms))
    }

    // ----------------------------------------------------------------- engine

    /**
     * Capture, pause detection, serialized recognition and draft writes.
     * @param options - speech transport, insertion sink and feedback callbacks.
     * @returns controller with start, stop and dispose.
     */
    function createEngine(options) {
      const transcribe = options.transcribe
      const sink = options.sink
      const onPartial = options.onPartial || (() => {})
      const onFailure = options.onFailure || (() => {})

      let media = null
      let audio = null
      let processor = null
      let source = null
      let mute = null
      let timer = 0
      let running = false
      let busy = false
      let disposed = false
      let stopping = false
      let segment = []
      let segmentSamples = 0
      let speechSamples = 0
      let silenceSamples = 0
      let segmentId = 0
      let committedId = -1
      let noiseFloor = 0.004
      let activeRequest = null
      /** When the last request went out, and how much audio it covered. */
      let lastRequestAt = 0
      let samplesAtLastRequest = 0
      /** Measured gap between requests, kept just above the model's own latency. */
      let nextGapMs = 320

      function snapshotSamples() {
        if (segmentSamples === 0) return null
        const merged = new Float32Array(segmentSamples)
        let at = 0
        for (const chunk of segment) {
          merged.set(chunk, at)
          at += chunk.length
        }
        return merged
      }

      function takeSegment() {
        const merged = snapshotSamples()
        segment = []
        segmentSamples = 0
        speechSamples = 0
        silenceSamples = 0
        return merged
      }

      async function recognize(samples, isFinal, id) {
        if (!samples || samples.length < RATE * (MIN_COMMIT_MS / 1000)) return
        busy = true
        lastRequestAt = Date.now()
        samplesAtLastRequest = segmentSamples
        const startedAt = lastRequestAt
        const controller = new AbortController()
        activeRequest = controller
        try {
          const result = await Promise.race([
            transcribe({ audioBase64: base64Bytes(encodeWave(samples)) }, controller.signal),
            delay(8000).then(() => {
              throw new Error('The speech service did not answer within 8 seconds')
            }),
          ])
          if (disposed) return
          if (!result || result.ok !== true) {
            const reason = result && result.error ? result.error.message || result.error.reason : ''
            throw new Error(String(reason || 'Transcription failed'))
          }
          const value = result.value || {}
          // Ask the model again only when it is likely free: keep the gap just
          // above the latency it just demonstrated.
          const inferenceMs = Number(value.inferenceSeconds || 0) * 1000 || (Date.now() - startedAt)
          nextGapMs = Math.max(250, Math.min(1500, Math.round(inferenceMs + 120)))
          const text = normalizeText(value.text)
          if (isFinal) {
            if (id <= committedId) return
            committedId = id
            if (!sink.commit(text)) {
              onFailure('Draft changed — the phrase was kept; press Insert.', text)
              return
            }
            onPartial('')
          } else {
            if (id !== segmentId) return
            if (!sink.preview(text)) {
              onFailure('Draft changed — the phrase was kept; press Insert.', text)
              return
            }
            onPartial(text.length > MAX_PARTIAL_CHARS ? text.slice(-MAX_PARTIAL_CHARS) : text)
          }
        } catch (error) {
          if (controller.signal.aborted || disposed) return
          throw error
        } finally {
          if (activeRequest === controller) activeRequest = null
          busy = false
        }
      }

      async function finalize() {
        if (busy || disposed || stopping) return
        const id = segmentId
        const hadSpeech = speechSamples >= RATE * (MIN_COMMIT_MS / 1000)
        const samples = takeSegment()
        if (!hadSpeech) {
          onPartial('')
          return
        }
        segmentId += 1
        await recognize(samples, true, id)
      }

      function tick() {
        if (!running || busy || disposed || stopping) return
        if (Date.now() - lastRequestAt < nextGapMs) return
        if (segmentSamples - samplesAtLastRequest < RATE * (MIN_DELTA_MS / 1000)) return
        if (segmentSamples < RATE * (MIN_PARTIAL_MS / 1000)) return
        if (speechSamples < RATE * 0.15) return
        void recognize(snapshotSamples(), false, segmentId).catch((error) => {
          onFailure(describeFailure(error))
        })
      }

      function push(block) {
        if (!running || disposed) return
        let energy = 0
        for (let i = 0; i < block.length; i += 1) energy += block[i] * block[i]
        const rms = Math.sqrt(energy / block.length)
        const threshold = Math.max(0.012, noiseFloor * 3)
        if (rms <= threshold) noiseFloor = noiseFloor * 0.92 + rms * 0.08
        segment.push(block)
        segmentSamples += block.length
        if (rms > threshold) {
          speechSamples += block.length
          silenceSamples = 0
        } else if (speechSamples > 0) {
          silenceSamples += block.length
        }
        const settled = speechSamples >= RATE * (MIN_SPEECH_MS / 1000)
          && silenceSamples >= RATE * (PAUSE_MS / 1000)
        if (settled || segmentSamples >= RATE * (MAX_SEGMENT_MS / 1000)) {
          void finalize().catch((error) => {
            onFailure(describeFailure(error))
          })
        }
      }

      function release() {
        running = false
        if (timer) {
          clearInterval(timer)
          timer = 0
        }
        try {
          if (processor) {
            processor.onaudioprocess = null
            processor.disconnect()
          }
        } catch (error) { /* ignore teardown races */ }
        try {
          if (source) source.disconnect()
        } catch (error) { /* ignore teardown races */ }
        try {
          if (mute) mute.disconnect()
        } catch (error) { /* ignore teardown races */ }
        try {
          if (media) media.getTracks().forEach((track) => track.stop())
        } catch (error) { /* ignore teardown races */ }
        try {
          if (audio && audio.state !== 'closed') void audio.close()
        } catch (error) { /* ignore teardown races */ }
        processor = null
        source = null
        mute = null
        media = null
        audio = null
      }

      async function start() {
        if (disposed || stopping) return
        const devices = navigator.mediaDevices
        if (!devices || typeof devices.getUserMedia !== 'function') {
          throw new Error('This browser exposes no microphone')
        }
        media = await devices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          video: false,
        })
        if (disposed || stopping) {
          release()
          return
        }
        const AudioCtor = window.AudioContext || window.webkitAudioContext
        if (!AudioCtor) throw new Error('Web Audio is unavailable')
        try {
          audio = new AudioCtor({ sampleRate: RATE })
        } catch (error) {
          audio = new AudioCtor()
        }
        source = audio.createMediaStreamSource(media)
        if (typeof audio.createScriptProcessor !== 'function') {
          throw new Error('ScriptProcessor is unavailable')
        }
        processor = audio.createScriptProcessor(FRAME, 1, 1)
        mute = audio.createGain()
        mute.gain.value = 0
        source.connect(processor)
        processor.connect(mute)
        mute.connect(audio.destination)
        const resample = audio.sampleRate === RATE ? null : createResampler(audio.sampleRate, RATE)
        processor.onaudioprocess = (event) => {
          try {
            const input = event.inputBuffer.getChannelData(0)
            const block = resample ? resample(input) : Float32Array.from(input)
            if (block.length > 0) push(block)
          } catch (error) {
            onFailure(describeFailure(error))
          }
        }
        if (disposed || stopping) {
          release()
          return
        }
        running = true
        segmentId = 0
        committedId = -1
        lastRequestAt = 0
        samplesAtLastRequest = 0
        nextGapMs = 320
        timer = setInterval(tick, TICK_MS)
      }

      async function stop() {
        if (stopping) return
        stopping = true
        release()
        const deadline = Date.now() + 10000
        while (busy && Date.now() < deadline) await delay(40)
        if (busy && activeRequest) activeRequest.abort()
        const id = segmentId
        const hadSpeech = speechSamples >= RATE * (MIN_COMMIT_MS / 1000)
        const samples = takeSegment()
        if (hadSpeech && samples) {
          segmentId += 1
          try {
            await recognize(samples, true, id)
          } catch (error) {
            onFailure(describeFailure(error))
          }
        }
      }

      function dispose() {
        disposed = true
        if (activeRequest) activeRequest.abort()
        release()
        segment = []
        segmentSamples = 0
        speechSamples = 0
        silenceSamples = 0
      }

      return { start, stop, dispose, isRunning: () => running && !disposed }
    }

    // --------------------------------------------------------------------- UI

    function MicGlyph(props) {
      const size = props && props.size ? props.size : 14
      return h('svg', {
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
        h('rect', { x: 9, y: 2, width: 6, height: 11, rx: 3 }),
        h('path', { d: 'M6 11a6 6 0 0 0 12 0' }),
        h('path', { d: 'M12 17v4' }),
      )
    }

    const ROW_STYLE = {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8px',
      minHeight: '22px',
      padding: '1px 8px',
      fontSize: '12px',
      lineHeight: '18px',
      color: 'inherit',
      opacity: 0.85,
    }

    const BUTTON_STYLE = {
      display: 'inline-flex',
      alignItems: 'center',
      gap: '5px',
      padding: '3px 9px',
      border: 'none',
      borderRadius: '999px',
      background: 'color-mix(in srgb, currentColor 9%, transparent)',
      color: 'inherit',
      font: 'inherit',
      fontSize: '12px',
      cursor: 'pointer',
      opacity: 0.9,
    }

    const QUIET_STYLE = {
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
      opacity: 0.75,
      maxWidth: '52ch',
    }

    /** Keep the composer selection while a control is pressed. */
    function keepFocus(event) {
      event.preventDefault()
    }

    const FALLBACK_LIVE = {
      transcribe: () => Promise.reject(new Error('The dictation bridge is not attached.')),
      prepare: () => Promise.reject(new Error('The dictation bridge is not attached.')),
      cancelPreparation: () => Promise.reject(new Error('The dictation bridge is not attached.')),
    }

    function LiveDictation(props) {
      const inputActions = props.inputActions
      const live = props.live || FALLBACK_LIVE
      const sessionId = props.sessionId
      const [phase, setPhase] = useState('idle')
      const [status, setStatus] = useState('')
      const [partial, setPartial] = useState('')
      const [pending, setPending] = useState('')
      const engineRef = useRef(null)
      const busy = phase === 'listening' || phase === 'starting' || phase === 'stopping'
      const onActiveChange = props.onActiveChange

      // The composer toolbar hides its normal tool row while this seat expands.
      useEffect(() => {
        if (typeof onActiveChange !== 'function') return undefined
        onActiveChange(busy)
        return () => { onActiveChange(false) }
      }, [busy, onActiveChange])

      const teardown = useCallback(() => {
        const engine = engineRef.current
        engineRef.current = null
        if (engine) engine.dispose()
        setPartial('')
      }, [])

      useEffect(() => () => {
        const engine = engineRef.current
        engineRef.current = null
        if (engine) engine.dispose()
      }, [])

      useEffect(() => {
        if (phase === 'listening' || phase === 'starting' || phase === 'stopping') {
          teardown()
          setPhase('idle')
          setStatus('')
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [sessionId])

      const fail = useCallback((message, kept) => {
        const engine = engineRef.current
        engineRef.current = null
        if (engine) engine.dispose()
        setPhase('error')
        setStatus(String(message || 'Live dictation failed.'))
        setPartial('')
        if (kept) setPending(normalizeText(kept))
      }, [])

      /** Hard stop without waiting for the model; used for Cancel and errors. */
      const cancel = useCallback(() => {
        const engine = engineRef.current
        engineRef.current = null
        if (engine) engine.dispose()
        setPhase('idle')
        setStatus('')
        setPartial('')
      }, [])

      const stop = useCallback(() => {
        const engine = engineRef.current
        if (!engine) {
          cancel()
          return
        }
        setPhase('stopping')
        setStatus('Finishing the last phrase…')
        engine.stop()
          .then(() => {
            if (engineRef.current !== engine) return
            engineRef.current = null
            setPhase('idle')
            setStatus('')
            setPartial('')
          })
          .catch((error) => {
            if (engineRef.current !== engine) return
            fail(describeFailure(error))
          })
      }, [cancel, fail])

      const insertPending = useCallback(() => {
        if (!pending || !inputActions) return
        let accepted = false
        try {
          accepted = inputActions.insertText(pending + ' ', inputActions.captureInsertion())
        } catch (error) {
          accepted = false
        }
        if (!accepted) return
        setPending('')
        setStatus('')
        setPhase('idle')
      }, [pending, inputActions])

      const start = useCallback(() => {
        if (phase !== 'idle' && phase !== 'error') return
        if (!inputActions) {
          fail('The composer does not offer draft insertion in this view.')
          return
        }
        if (engineRef.current) return
        const sink = createSink(inputActions)
        sink.anchor()
        const engine = createEngine({
          transcribe: live.transcribe,
          sink,
          onPartial: (text) => setPartial(text),
          onFailure: (message, kept) => fail(message, kept),
        })
        engineRef.current = engine
        setPending('')
        setPhase('starting')
        setStatus('Starting microphone…')
        setPartial('')
        engine.start()
          .then(() => {
            if (engineRef.current !== engine) return
            if (!engine.isRunning()) {
              engineRef.current = null
              setPhase('idle')
              setStatus('')
              return
            }
            setPhase('listening')
            setStatus('')
          })
          .catch((error) => {
            if (engineRef.current !== engine) return
            fail(describeFailure(error))
          })
      }, [phase, live, inputActions, fail])

      let label = 'Live'
      let action = start
      let disabled = false
      let hint = 'Live dictation — writes into the draft while you speak'
      if (phase === 'starting') {
        label = 'Cancel'
        action = cancel
        hint = 'Stop before the microphone opens'
      } else if (phase === 'listening') {
        label = 'Stop'
        action = stop
        hint = 'Stop dictating and keep the last phrase'
      } else if (phase === 'stopping') {
        label = 'Cancel'
        action = cancel
        hint = 'Cancel the last transcription'
      } else if (phase === 'error') {
        label = 'Retry'
        action = start
        hint = 'Retry live dictation'
      }

      const statusText = phase === 'listening'
        ? (partial || 'Listening…')
        : phase === 'starting'
          ? 'Starting microphone…'
          : phase === 'stopping'
            ? 'Finishing the last phrase…'
            : phase === 'error'
              ? status
              : pending
                ? 'Kept the last phrase — press Insert.'
                : ''

      return h('div', { style: ROW_STYLE, 'data-dictation-state': phase },
        busy ? h('span', {
          'aria-hidden': true,
          style: {
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: phase === 'listening' ? '#e5484d' : 'currentColor',
            opacity: phase === 'listening' ? 1 : 0.4,
            flexShrink: 0,
          },
        }) : null,
        h('span', {
          role: 'status',
          'aria-live': 'polite',
          title: statusText,
          style: QUIET_STYLE,
        }, statusText || ''),
        pending ? h('button', {
          type: 'button',
          onMouseDown: keepFocus,
          onClick: insertPending,
          title: 'Insert the kept phrase at the cursor',
          style: BUTTON_STYLE,
        }, 'Insert') : null,
        h('button', {
          type: 'button',
          onMouseDown: keepFocus,
          onClick: action,
          disabled,
          title: hint,
          style: BUTTON_STYLE,
        }, h(MicGlyph, { size: 13 }), label),
      )
    }

    // ---------------------------------------------------------------- bridge

    /**
     * Resolve the speech namespace at call time. The Voice input plugin mounts
     * it, and Cordis exposes a child service by registry path as well as by
     * property, so try both instead of assuming one shape.
     */
    function speechService(ctx) {
      if (!ctx) return undefined
      const candidates = []
      try {
        if (typeof ctx.get === 'function') {
          const byKey = ctx.get('remote.speech')
          if (byKey) candidates.push(byKey)
        }
      } catch (error) { /* registry path unavailable */ }
      try {
        if (ctx.remote && ctx.remote.speech) candidates.push(ctx.remote.speech)
      } catch (error) { /* property unavailable */ }
      for (const candidate of candidates) {
        if (candidate && typeof candidate.transcribe === 'function') return candidate
      }
      return candidates.find(Boolean)
    }

    function createBridge(ctx) {
      const unavailable = () => Promise.reject(new Error('The speech channel is unavailable. Enable Voice input in Plugins.'))
      return {
        transcribe(request, signal) {
          const speech = speechService(ctx)
          if (!speech || typeof speech.transcribe !== 'function') return unavailable()
          return speech.transcribe(request, signal)
        },
        prepare(providerId, options) {
          const speech = speechService(ctx)
          if (!speech || typeof speech.prepare !== 'function') return unavailable()
          return Promise.resolve(speech.prepare(providerId, options)).then((result) => {
            if (!result || result.ok !== true) throw (result && result.error) || new Error('Model preparation failed')
          })
        },
        cancelPreparation(providerId) {
          const speech = speechService(ctx)
          if (!speech || typeof speech.cancelPreparation !== 'function') return unavailable()
          return Promise.resolve(speech.cancelPreparation(providerId)).then((result) => {
            if (!result || result.ok !== true) throw (result && result.error) || new Error('Preparation cancellation failed')
          })
        },
      }
    }

    return {
      inject: ['slots', 'remote'],
      apply(ctx) {
        const bridge = createBridge(ctx)
        const injected = { live: bridge }
        // A single-occupant slot: this entry replaces the Voice input plugin's
        // record-then-insert microphone, while that plugin stays active as the
        // owner of the speech channel this row drives.
        ctx.slots.inject('conversation.input.activity', () => ctx.slots.register({
          name: 'conversation.input.activity',
          id: 'inline-dictation',
          // Wins the single occupant cell against the Voice input plugin's
          // own microphone registration.
          priority: -10,
          inject: () => injected,
        }, LiveDictation))
      },
      __test: { encodeWave, base64Bytes, normalizeText, createResampler, createSink, LiveDictation },
    }
  },
})
