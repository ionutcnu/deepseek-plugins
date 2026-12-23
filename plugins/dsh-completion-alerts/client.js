/**
 * Completion alerts: a chime, an in-app banner, and an optional desktop
 * notification when an agent finishes while its conversation is not being
 * viewed. Detection uses the Client Session status table; everything is local.
 */
window.__ModuleLoader__.load({
  id: 'dsh-completion-alerts',
  factory(require) {
    'use strict'
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const NS = 'completion-alerts'
    const STORAGE_KEY = 'dsh.completion-alerts.v1'
    const HOLD_MS = 12000
    const MAX_NOTICES = 3

    // --------------------------------------------------------------- copy

    const STRINGS = {
      en: {
        'settings.title': 'Completion alerts',
        'settings.description': 'Get a chime, an in-app banner, or a Windows notification whenever an agent finishes running.',
        'settings.test': 'Test alert',
        'settings.sound': 'Completion chime',
        'settings.soundDescription': 'Play a short chime when the agent finishes running.',
        'settings.banner': 'In-app banner',
        'settings.bannerDescription': 'Show a clickable banner with the conversation name.',
        'settings.system': 'Windows notifications',
        'settings.systemDescription': 'Show a system notification with the conversation name.',
        'settings.permissionNeeded': 'Windows notifications need permission.',
        'settings.permissionAllow': 'Allow notifications',
        'settings.permissionBlocked': 'Notifications are blocked. Turn them on for DeepSeek Harness in Windows Settings.',
        'settings.unsupported': "This browser can't show desktop notifications.",
        'banner.ready': 'Agent finished',
        'banner.testTitle': 'Test alert',
        'banner.testDetail': 'This is how completion alerts look.',
        'banner.open': 'Open conversation',
        'banner.dismiss': 'Dismiss notification',
        'notification.ready': 'Agent finished',
        'notification.testTitle': 'Test alert',
        'notification.testBody': 'This is how completion alerts look.',
      },
      zh: {
        'settings.title': '完成提醒',
        'settings.description': '每当智能体结束运行时，可播放提示音、显示应用内横幅或发送 Windows 通知。',
        'settings.test': '测试提醒',
        'settings.sound': '完成提示音',
        'settings.soundDescription': '智能体结束运行时播放一段轻柔的短提示音。',
        'settings.banner': '应用内横幅',
        'settings.bannerDescription': '显示带对话名称的可点击横幅。',
        'settings.system': 'Windows 通知',
        'settings.systemDescription': '发送带对话名称的系统通知。',
        'settings.permissionNeeded': 'Windows 通知需要授权。',
        'settings.permissionAllow': '允许通知',
        'settings.permissionBlocked': '通知已被阻止。请在 Windows 设置中为 DeepSeek Harness 开启通知。',
        'settings.unsupported': '此浏览器不支持桌面通知。',
        'banner.ready': '智能体已完成',
        'banner.testTitle': '测试提醒',
        'banner.testDetail': '完成提醒看起来就是这样。',
        'banner.open': '打开对话',
        'banner.dismiss': '关闭通知',
        'notification.ready': '智能体已完成',
        'notification.testTitle': '测试提醒',
        'notification.testBody': '完成提醒看起来就是这样。',
      },
      ja: {
        'settings.title': '完了通知',
        'settings.description': 'エージェントの実行が終了するたびに、通知音、アプリ内バナー、Windows 通知でお知らせします。',
        'settings.test': '通知をテスト',
        'settings.sound': '完了通知音',
        'settings.soundDescription': 'エージェントの実行が終了したときに短くやさしい通知音を鳴らします。',
        'settings.banner': 'アプリ内バナー',
        'settings.bannerDescription': '会話名を含むクリック可能なバナーを表示します。',
        'settings.system': 'Windows 通知',
        'settings.systemDescription': '会話名を含むシステム通知を表示します。',
        'settings.permissionNeeded': 'Windows 通知には許可が必要です。',
        'settings.permissionAllow': '通知を許可',
        'settings.permissionBlocked': '通知がブロックされています。Windows の設定で DeepSeek Harness の通知を有効にしてください。',
        'settings.unsupported': 'このブラウザーはデスクトップ通知を表示できません。',
        'banner.ready': 'エージェントが終了しました',
        'banner.testTitle': 'テスト通知',
        'banner.testDetail': '完了通知はこのように表示されます。',
        'banner.open': '会話を開く',
        'banner.dismiss': '通知を閉じる',
        'notification.ready': 'エージェントが終了しました',
        'notification.testTitle': 'テスト通知',
        'notification.testBody': '完了通知はこのように表示されます。',
      },
      es: {
        'settings.title': 'Avisos de finalización',
        'settings.description': 'Recibe un aviso sonoro, un banner en la aplicación o una notificación de Windows cada vez que un agente termina su ejecución.',
        'settings.test': 'Probar aviso',
        'settings.sound': 'Sonido de finalización',
        'settings.soundDescription': 'Reproduce un tono breve y suave cuando el agente termina su ejecución.',
        'settings.banner': 'Banner en la aplicación',
        'settings.bannerDescription': 'Muestra un banner en el que se puede hacer clic con el nombre de la conversación.',
        'settings.system': 'Notificaciones de Windows',
        'settings.systemDescription': 'Muestra una notificación del sistema con el nombre de la conversación.',
        'settings.permissionNeeded': 'Las notificaciones de Windows necesitan permiso.',
        'settings.permissionAllow': 'Permitir notificaciones',
        'settings.permissionBlocked': 'Las notificaciones están bloqueadas. Actívalas para DeepSeek Harness en la Configuración de Windows.',
        'settings.unsupported': 'Este navegador no puede mostrar notificaciones de escritorio.',
        'banner.ready': 'El agente ha terminado',
        'banner.testTitle': 'Aviso de prueba',
        'banner.testDetail': 'Así se ven los avisos de finalización.',
        'banner.open': 'Abrir conversación',
        'banner.dismiss': 'Descartar notificación',
        'notification.ready': 'El agente ha terminado',
        'notification.testTitle': 'Aviso de prueba',
        'notification.testBody': 'Así se ven los avisos de finalización.',
      },
      fr: {
        'settings.title': 'Alertes de fin de réponse',
        'settings.description': 'Recevez un son, une bannière dans l’application ou une notification Windows chaque fois qu’un agent termine son exécution.',
        'settings.test': 'Tester l’alerte',
        'settings.sound': 'Son de fin de réponse',
        'settings.soundDescription': 'Joue un court son doux lorsque l’agent termine son exécution.',
        'settings.banner': 'Bannière dans l’application',
        'settings.bannerDescription': 'Affiche une bannière cliquable avec le nom de la conversation.',
        'settings.system': 'Notifications Windows',
        'settings.systemDescription': 'Affiche une notification système avec le nom de la conversation.',
        'settings.permissionNeeded': 'Les notifications Windows nécessitent une autorisation.',
        'settings.permissionAllow': 'Autoriser les notifications',
        'settings.permissionBlocked': 'Les notifications sont bloquées. Activez-les pour DeepSeek Harness dans les Paramètres Windows.',
        'settings.unsupported': 'Ce navigateur ne peut pas afficher de notifications de bureau.',
        'banner.ready': 'L’agent a terminé',
        'banner.testTitle': 'Alerte de test',
        'banner.testDetail': 'Voici à quoi ressemblent les alertes de fin de réponse.',
        'banner.open': 'Ouvrir la conversation',
        'banner.dismiss': 'Fermer la notification',
        'notification.ready': 'L’agent a terminé',
        'notification.testTitle': 'Alerte de test',
        'notification.testBody': 'Voici à quoi ressemblent les alertes de fin de réponse.',
      },
      de: {
        'settings.title': 'Abschlussbenachrichtigungen',
        'settings.description': 'Erhalte einen Ton, ein Banner in der App oder eine Windows-Benachrichtigung, sobald ein Agent seine Ausführung beendet.',
        'settings.test': 'Testbenachrichtigung',
        'settings.sound': 'Abschlusston',
        'settings.soundDescription': 'Spielt einen kurzen, sanften Ton ab, sobald der Agent seine Ausführung beendet.',
        'settings.banner': 'Banner in der App',
        'settings.bannerDescription': 'Zeigt ein anklickbares Banner mit dem Namen der Unterhaltung.',
        'settings.system': 'Windows-Benachrichtigungen',
        'settings.systemDescription': 'Zeigt eine Systembenachrichtigung mit dem Namen der Unterhaltung.',
        'settings.permissionNeeded': 'Windows-Benachrichtigungen benötigen eine Berechtigung.',
        'settings.permissionAllow': 'Benachrichtigungen erlauben',
        'settings.permissionBlocked': 'Benachrichtigungen sind blockiert. Aktiviere sie für DeepSeek Harness in den Windows-Einstellungen.',
        'settings.unsupported': 'Dieser Browser kann keine Desktop-Benachrichtigungen anzeigen.',
        'banner.ready': 'Antwort fertig',
        'banner.testTitle': 'Testbenachrichtigung',
        'banner.testDetail': 'So sehen Abschlussbenachrichtigungen aus.',
        'banner.open': 'Unterhaltung öffnen',
        'banner.dismiss': 'Benachrichtigung schließen',
        'notification.ready': 'Antwort fertig',
        'notification.testTitle': 'Testbenachrichtigung',
        'notification.testBody': 'So sehen Abschlussbenachrichtigungen aus.',
      },
      ru: {
        'settings.title': 'Уведомления о завершении',
        'settings.description': 'Получайте звуковой сигнал, баннер в приложении или уведомление Windows каждый раз, когда агент завершает работу.',
        'settings.test': 'Проверить уведомление',
        'settings.sound': 'Звук завершения',
        'settings.soundDescription': 'Воспроизводит короткий мягкий сигнал, когда агент завершает работу.',
        'settings.banner': 'Баннер в приложении',
        'settings.bannerDescription': 'Показывает кликабельный баннер с названием разговора.',
        'settings.system': 'Уведомления Windows',
        'settings.systemDescription': 'Показывает системное уведомление с названием разговора.',
        'settings.permissionNeeded': 'Для уведомлений Windows нужно разрешение.',
        'settings.permissionAllow': 'Разрешить уведомления',
        'settings.permissionBlocked': 'Уведомления заблокированы. Включите их для DeepSeek Harness в параметрах Windows.',
        'settings.unsupported': 'Этот браузер не может показывать уведомления на рабочем столе.',
        'banner.ready': 'Агент завершил работу',
        'banner.testTitle': 'Тестовое уведомление',
        'banner.testDetail': 'Так выглядят уведомления о завершении.',
        'banner.open': 'Открыть разговор',
        'banner.dismiss': 'Закрыть уведомление',
        'notification.ready': 'Агент завершил работу',
        'notification.testTitle': 'Тестовое уведомление',
        'notification.testBody': 'Так выглядят уведомления о завершении.',
      },
      pt: {
        'settings.title': 'Alertas de conclusão',
        'settings.description': 'Receba um som, um banner no aplicativo ou uma notificação do Windows sempre que um agente terminar sua execução.',
        'settings.test': 'Testar alerta',
        'settings.sound': 'Som de conclusão',
        'settings.soundDescription': 'Toca um som curto e suave quando o agente termina sua execução.',
        'settings.banner': 'Banner no aplicativo',
        'settings.bannerDescription': 'Mostra um banner clicável com o nome da conversa.',
        'settings.system': 'Notificações do Windows',
        'settings.systemDescription': 'Mostra uma notificação do sistema com o nome da conversa.',
        'settings.permissionNeeded': 'As notificações do Windows precisam de permissão.',
        'settings.permissionAllow': 'Permitir notificações',
        'settings.permissionBlocked': 'As notificações estão bloqueadas. Ative-as para o DeepSeek Harness nas Configurações do Windows.',
        'settings.unsupported': 'Este navegador não pode mostrar notificações da área de trabalho.',
        'banner.ready': 'O agente terminou',
        'banner.testTitle': 'Alerta de teste',
        'banner.testDetail': 'É assim que os alertas de conclusão aparecem.',
        'banner.open': 'Abrir conversa',
        'banner.dismiss': 'Dispensar notificação',
        'notification.ready': 'O agente terminou',
        'notification.testTitle': 'Alerta de teste',
        'notification.testBody': 'É assim que os alertas de conclusão aparecem.',
      },
    }

    // ------------------------------------------------------------ styling

    const STYLE_TEXT = `
.dsh-ca-settings { display: flex; flex-direction: column; }
.dsh-ca-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding: 16px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsh-ca-row:last-child { border-bottom: 0; }
.dsh-ca-header { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 12px 24px; padding: 16px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }
.dsh-ca-header-copy, .dsh-ca-copy { flex: 1 1 200px; min-width: 0; }
.dsh-ca-title { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 400; line-height: 20px; overflow-wrap: anywhere; }
.dsh-ca-description { margin-top: 4px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ca-note { margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ca-note-error { color: var(--dsw-alias-state-error-primary); }
.dsh-ca-note-and-action { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 6px; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dsh-ca-button { box-sizing: border-box; display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; height: 28px; padding: 0 10px; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsw-alias-border-l3, var(--dsw-alias-border-l2)); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12px; line-height: 18px; white-space: nowrap; cursor: pointer; }
@media (hover: hover) { .dsh-ca-button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); } }
.dsh-ca-button:disabled { cursor: default; opacity: 0.4; }
.dsh-ca-button:focus-visible, .dsh-ca-switch:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dsh-ca-switch { box-sizing: border-box; position: relative; flex: 0 0 auto; width: 36px; height: 20px; margin-top: 1px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3, var(--dsw-alias-border-l2)); cursor: pointer; }
.dsh-ca-switch[aria-checked='true'] { background: var(--dsw-alias-brand-primary); }
.dsh-ca-switch:disabled { cursor: default; opacity: 0.45; }
.dsh-ca-thumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-label-primary-foreground); transition: transform 120ms ease; }
.dsh-ca-switch[aria-checked='false'] .dsh-ca-thumb { background: var(--dsw-alias-switch-thumb); }
.dsh-ca-switch[aria-checked='true'] .dsh-ca-thumb { transform: translateX(16px); }
.dsh-ca-stack { position: fixed; right: 20px; bottom: 24px; z-index: 1100; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; max-width: calc(100vw - 32px); pointer-events: none; }
.dsh-ca-banner { box-sizing: border-box; position: relative; display: flex; align-items: stretch; width: min(360px, calc(100vw - 32px)); overflow: hidden; border: 1px solid color-mix(in srgb, var(--dsw-alias-toast-label) 12%, transparent); border-left: 3px solid var(--dsw-alias-toast-action); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-toast-bg); color: var(--dsw-alias-toast-label); box-shadow: var(--dsw-shadow-lv3); pointer-events: none; animation: dsh-ca-arrive 300ms cubic-bezier(0.2, 0.8, 0.2, 1); }
.dsh-ca-banner-main { display: flex; flex: 1 1 auto; align-items: flex-start; gap: 12px; min-width: 0; padding: 14px 8px 16px 14px; }
.dsh-ca-icon { position: relative; display: grid; flex: 0 0 auto; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: color-mix(in srgb, var(--dsw-alias-toast-action) 18%, transparent); color: var(--dsw-alias-toast-label); }
.dsh-ca-icon::after { position: absolute; inset: 0; border-radius: 50%; content: ''; box-shadow: 0 0 0 0 color-mix(in srgb, currentColor 45%, transparent); animation: dsh-ca-ring 1200ms ease-out 120ms 1; pointer-events: none; }
.dsh-ca-banner-copy { display: flex; flex: 1 1 auto; flex-direction: column; min-width: 0; }
.dsh-ca-banner-title { display: block; color: var(--dsw-alias-toast-label); font-size: 14px; font-weight: 600; line-height: 20px; }
.dsh-ca-banner-detail { display: -webkit-box; margin-top: 2px; overflow: hidden; color: var(--dsw-alias-toast-label); font-size: 13px; line-height: 19px; overflow-wrap: anywhere; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.dsh-ca-open { pointer-events: auto; display: inline-flex; align-self: flex-start; align-items: center; gap: 3px; margin-top: 4px; padding: 4px 0; border: 0; border-radius: var(--dsw-radius-xs); background: transparent; color: color-mix(in srgb, var(--dsw-alias-toast-action) 70%, var(--dsw-alias-toast-label)); font: inherit; font-size: 12px; font-weight: 500; line-height: 18px; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
@media (hover: hover) { .dsh-ca-open:hover { color: var(--dsw-alias-toast-label); } }
.dsh-ca-open:focus-visible, .dsh-ca-close:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-alias-toast-label); outline-offset: 2px; }
.dsh-ca-close { pointer-events: auto; display: grid; flex: 0 0 auto; place-items: center; width: 28px; height: 28px; margin: 8px 8px 0 0; padding: 0; border: 0; border-radius: var(--dsw-radius-sm); background: transparent; color: var(--dsw-alias-toast-label); opacity: 0.78; cursor: pointer; }
.dsh-ca-close:hover { background: color-mix(in srgb, var(--dsw-alias-toast-label) 14%, transparent); opacity: 1; }
.dsh-ca-progress { position: absolute; left: 0; bottom: 0; width: 100%; height: 2px; background: var(--dsw-alias-toast-action); transform-origin: left center; animation-name: dsh-ca-drain; animation-timing-function: linear; animation-fill-mode: forwards; }
@keyframes dsh-ca-arrive { from { opacity: 0; transform: translateY(14px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes dsh-ca-ring { 0% { box-shadow: 0 0 0 0 color-mix(in srgb, currentColor 45%, transparent); opacity: 1; } 100% { box-shadow: 0 0 0 9px transparent; opacity: 0; } }
@keyframes dsh-ca-drain { from { transform: scaleX(1); } to { transform: scaleX(0); } }
@media (prefers-reduced-motion: reduce) { .dsh-ca-banner { animation: none; } .dsh-ca-icon::after { animation: none; } .dsh-ca-progress { display: none; } .dsh-ca-thumb { transition: none; } }
@media (max-width: 520px) { .dsh-ca-stack { right: 12px; bottom: 16px; } }
`

    // --------------------------------------------------------- data helpers

    const DEFAULT_PREFERENCES = Object.freeze({ sound: true, inApp: true, system: true })
    const PREFERENCE_KEYS = ['sound', 'inApp', 'system']

    function createStore(initial) {
      let value = initial
      const listeners = new Set()
      return {
        getSnapshot() { return value },
        subscribe(listener) {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set(next) {
          if (Object.is(next, value)) return
          value = next
          for (const listener of [...listeners]) {
            try { listener() } catch (error) { console.error('[completion-alerts] Store listener failed:', error) }
          }
        },
      }
    }

    function parsePreferences(raw) {
      let parsed
      try { parsed = typeof raw === 'string' ? JSON.parse(raw) : raw } catch { parsed = undefined }
      const result = { ...DEFAULT_PREFERENCES }
      if (parsed !== null && typeof parsed === 'object') {
        for (const key of PREFERENCE_KEYS) {
          if (typeof parsed[key] === 'boolean') result[key] = parsed[key]
        }
      }
      return result
    }

    function createPreferencesStore(storage) {
      let raw
      try { raw = storage && typeof storage.getItem === 'function' ? storage.getItem(STORAGE_KEY) : null } catch { raw = null }
      const store = createStore(parsePreferences(raw))
      return {
        getSnapshot: store.getSnapshot,
        subscribe: store.subscribe,
        setPreference(key, enabled) {
          if (!PREFERENCE_KEYS.includes(key)) return
          const value = Boolean(enabled)
          if (store.getSnapshot()[key] === value) return
          const next = { ...store.getSnapshot(), [key]: value }
          store.set(next)
          try {
            if (storage && typeof storage.setItem === 'function') storage.setItem(STORAGE_KEY, JSON.stringify(next))
          } catch (error) {
            console.error('[completion-alerts] Could not save preferences:', error)
          }
        },
      }
    }

    function createNoticeStore() {
      const store = createStore([])
      let nextId = 1
      return {
        getSnapshot: store.getSnapshot,
        subscribe: store.subscribe,
        add(input) {
          const notice = { ...input, id: nextId }
          nextId += 1
          const previous = store.getSnapshot()
          const withoutSameSession = input.sessionId === null || input.sessionId === undefined
            ? previous
            : previous.filter(item => item.sessionId !== input.sessionId)
          store.set([...withoutSameSession, notice].slice(-MAX_NOTICES))
          return notice.id
        },
        dismiss(id) {
          const previous = store.getSnapshot()
          if (!previous.some(item => item.id === id)) return
          store.set(previous.filter(item => item.id !== id))
        },
        clear() { store.set([]) },
      }
    }

    function isMainSession(list, id) {
      const row = list.byId && list.byId[id]
      return row !== undefined && row !== null && row.origin !== 'subagent'
    }

    function hasPendingApproval(statuses) {
      for (const status of statuses.values()) {
        if (status && status.pendingInteraction && status.pendingInteraction.kind === 'approval') return true
      }
      return false
    }

    /**
     * Announce each running → idle edge on a non-subagent Session. The edge is
     * independent of the reading record: that record is updated on another
     * channel, may arrive late, and is intentionally suppressed while the
     * conversation is on screen. A turn that starts and ends is always one
     * completion, whether it ended while the user was watching or away.
     * Existing idle history, manual "Mark as unread" and subagents have no
     * qualifying running edge. If status arrives before the Session catalog
     * row, hold that completion until the row can classify the Session.
     */
    function createCompletionWatcher({ sessionStatus, sessions, onAlert }) {
      const lastRunning = new Map()
      const pendingList = new Set()
      let disposed = false

      function fire(id) {
        if (disposed) return
        const status = sessionStatus.getSnapshot().get(id)
        const list = sessions.list.getSnapshot()
        const row = list.byId && list.byId[id]
        if (!status || !row || row.origin === 'subagent') return
        try {
          onAlert({
            sessionId: id,
            title: row.displayTitle || id,
          })
        } catch (error) {
          console.error('[completion-alerts] Alert handler failed:', error)
        }
      }

      function sync() {
        if (disposed) return
        const snapshot = sessionStatus.getSnapshot()
        const list = sessions.list.getSnapshot()

        // A completion can be reported before the Session catalog row arrives.
        // Settle it once that row exists and can exclude subagent Sessions.
        for (const id of [...pendingList]) {
          const status = snapshot.get(id)
          if (status === undefined || status.running === true) {
            pendingList.delete(id)
            continue
          }
          const row = list.byId && list.byId[id]
          if (row === undefined) continue
          pendingList.delete(id)
          if (row.origin !== 'subagent') fire(id)
        }

        for (const [id, status] of snapshot) {
          const running = status.running === true ? true : status.running === false ? false : undefined
          if (running === undefined) continue
          const previous = lastRunning.get(id)
          if (previous === running) continue
          lastRunning.set(id, running)
          if (running === true) {
            pendingList.delete(id)
            continue
          }
          if (previous !== true) continue
          const row = list.byId && list.byId[id]
          if (row === undefined) pendingList.add(id)
          else if (row.origin !== 'subagent') fire(id)
        }

        for (const id of [...lastRunning.keys()]) {
          if (!snapshot.has(id)) lastRunning.delete(id)
        }
        for (const id of [...pendingList]) {
          if (!snapshot.has(id)) pendingList.delete(id)
        }
      }

      const stopStatus = sessionStatus.subscribe(sync)
      const stopList = sessions.list.subscribe(sync)
      sync()

      return {
        dispose() {
          if (disposed) return
          disposed = true
          stopStatus()
          stopList()
          lastRunning.clear()
          pendingList.clear()
        },
      }
    }

    // ----------------------------------------------------------- permissions

    function getNotificationApi() {
      if (typeof window === 'undefined') return undefined
      try { return typeof window.Notification === 'function' ? window.Notification : undefined } catch { return undefined }
    }

    function readPermission(api) {
      if (!api) return 'unsupported'
      try {
        return api.permission === 'granted' || api.permission === 'denied' || api.permission === 'default'
          ? api.permission
          : 'default'
      } catch {
        return 'unsupported'
      }
    }

    function createPermissionStore(api) {
      const store = createStore(readPermission(api))
      const refresh = () => { store.set(readPermission(api)) }
      return {
        getSnapshot: store.getSnapshot,
        subscribe: store.subscribe,
        refresh,
        async request() {
          if (!api) return 'unsupported'
          refresh()
          if (readPermission(api) !== 'default') return readPermission(api)
          try {
            if (typeof api.requestPermission === 'function') await api.requestPermission()
          } catch (error) {
            console.error('[completion-alerts] Could not request notification permission:', error)
          }
          refresh()
          return readPermission(api)
        },
      }
    }

    function createSystemNotifier(api) {
      const active = new Set()
      let disposed = false
      return {
        show({ title, body, tag, onClick }) {
          if (disposed || readPermission(api) !== 'granted') return false
          try {
            const notification = new api(title, { body, tag, silent: true, renotify: true })
            active.add(notification)
            const release = () => { active.delete(notification) }
            notification.onclose = release
            notification.onerror = release
            if (typeof onClick === 'function') {
              notification.onclick = () => {
                try { onClick() } finally {
                  try { notification.close() } catch { /* already closed */ }
                  release()
                }
              }
            }
            return true
          } catch (error) {
            console.error('[completion-alerts] Could not show a desktop notification:', error)
            return false
          }
        },
        dispose() {
          disposed = true
          for (const notification of active) {
            try { notification.close() } catch { /* already closed */ }
          }
          active.clear()
        },
      }
    }

    // ---------------------------------------------------------------- sound

    const CHIME_NOTES = Object.freeze([
      [523.25, 0, 0.55, 0.055],
      [659.25, 0.115, 0.55, 0.055],
      [783.99, 0.23, 0.75, 0.06],
    ])

    function createChimePlayer() {
      let context
      let disposed = false

      function ensure() {
        if (disposed) return undefined
        if (context !== undefined) return context
        const Ctor = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : undefined
        if (typeof Ctor !== 'function') return undefined
        try { context = new Ctor() } catch (error) {
          console.error('[completion-alerts] Could not start audio:', error)
          context = undefined
        }
        return context
      }

      function tone(audio, frequency, offset, duration, peak) {
        const start = audio.currentTime + 0.02 + offset
        const oscillator = audio.createOscillator()
        const gain = audio.createGain()
        const overtone = audio.createOscillator()
        const overtoneGain = audio.createGain()
        oscillator.type = 'sine'
        oscillator.frequency.setValueAtTime(frequency, start)
        overtone.type = 'sine'
        overtone.frequency.setValueAtTime(frequency * 2, start)
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(peak, start + 0.014)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
        overtoneGain.gain.setValueAtTime(0.0001, start)
        overtoneGain.gain.exponentialRampToValueAtTime(peak * 0.13, start + 0.012)
        overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.72)
        oscillator.connect(gain)
        gain.connect(audio.destination)
        overtone.connect(overtoneGain)
        overtoneGain.connect(audio.destination)
        oscillator.start(start)
        oscillator.stop(start + duration + 0.03)
        overtone.start(start)
        overtone.stop(start + duration * 0.72 + 0.03)
      }

      function emit(audio) {
        try {
          for (const note of CHIME_NOTES) tone(audio, note[0], note[1], note[2], note[3])
        } catch (error) {
          console.error('[completion-alerts] Could not play the chime:', error)
        }
      }

      return {
        prime() {
          const audio = ensure()
          if (audio === undefined) return Promise.resolve()
          if (audio.state === 'suspended') return audio.resume().catch(() => {})
          return Promise.resolve()
        },
        play() {
          const audio = ensure()
          if (audio === undefined) return
          if (audio.state === 'suspended') {
            void audio.resume().then(() => { emit(audio) }, () => {})
          } else {
            emit(audio)
          }
        },
        dispose() {
          disposed = true
          const audio = context
          context = undefined
          if (audio !== undefined) {
            try { void audio.close().catch(() => {}) } catch { /* already closed */ }
          }
        },
      }
    }

    // ------------------------------------------------------------ components

    function BellGlyph() {
      return h('svg', { width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true },
        h('path', {
          d: 'M10 3.1c-2.5 0-4.4 1.9-4.4 4.7v2.7c0 .8-.3 1.6-.9 2.2l-.7.7c-.4.5-.1 1.3.6 1.3h10.8c.7 0 1-0.8.6-1.3l-.7-.7c-.6-.6-.9-1.4-.9-2.2V7.8c0-2.8-1.9-4.7-4.4-4.7Z',
          fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinejoin: 'round',
        }),
        h('path', { d: 'M8.3 16.1h3.4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }))
    }

    function CloseGlyph() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M3 3l8 8M11 3l-8 8', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
    }

    function ChevronGlyph() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 12 12', fill: 'none', 'aria-hidden': true },
        h('path', { d: 'M4.2 2.5L7.8 6l-3.6 3.5', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function Toggle({ checked, disabled, label, describedBy, onChange }) {
      return h('button', {
        type: 'button', role: 'switch', 'aria-checked': checked, 'aria-label': label,
        'aria-describedby': describedBy, disabled: disabled === true, className: 'dsh-ca-switch',
        onClick: () => { onChange(!checked) },
      }, h('span', { className: 'dsh-ca-thumb' }))
    }

    function SettingSwitchRow({ id, title, description, checked, disabled, onChange }) {
      const descriptionId = 'dsh-ca-' + id + '-description'
      return h('div', { className: 'dsh-ca-row' },
        h('div', { className: 'dsh-ca-copy' },
          h('div', { className: 'dsh-ca-title' }, title),
          h('div', { className: 'dsh-ca-description', id: descriptionId }, description)),
        h(Toggle, { checked, disabled, label: title, describedBy: descriptionId, onChange }))
    }

    function CompletionSettings({
      t, usePreferences, usePermission, setPreference, previewAlert, requestPermission,
    }) {
      const preferences = usePreferences(value => value)
      const permission = usePermission(value => value)
      const systemActive = preferences.system && permission === 'granted'
      const canRequest = preferences.system && permission === 'default'
      const anyEnabled = preferences.sound || preferences.inApp
        || (preferences.system && (permission === 'granted' || permission === 'default'))
      let systemNote = null
      if (permission === 'unsupported') {
        systemNote = h('div', { className: 'dsh-ca-note', id: 'dsh-ca-system-status', role: 'note' },
          t('settings.unsupported'))
      } else if (permission === 'denied' && preferences.system) {
        systemNote = h('div', {
          className: 'dsh-ca-note dsh-ca-note-error', id: 'dsh-ca-system-status', role: 'alert',
        }, t('settings.permissionBlocked'))
      } else if (canRequest) {
        systemNote = h('div', { className: 'dsh-ca-note-and-action', id: 'dsh-ca-system-status' },
          h('span', null, t('settings.permissionNeeded')),
          h('button', {
            type: 'button', className: 'dsh-ca-button',
            onClick: () => { void requestPermission() },
          }, t('settings.permissionAllow')))
      }
      const systemDescribedBy = systemNote === null
        ? 'dsh-ca-system-description'
        : 'dsh-ca-system-description dsh-ca-system-status'
      return h(React.Fragment, null,
        h('style', null, STYLE_TEXT),
        h('div', { className: 'dsh-ca-settings', role: 'group', 'aria-label': t('settings.title') },
          h('div', { className: 'dsh-ca-header' },
            h('div', { className: 'dsh-ca-header-copy' },
              h('div', { className: 'dsh-ca-title' }, t('settings.title')),
              h('div', { className: 'dsh-ca-description' }, t('settings.description'))),
            h('button', {
              type: 'button', className: 'dsh-ca-button', disabled: !anyEnabled,
              onClick: previewAlert,
            }, t('settings.test'))),
          h(SettingSwitchRow, {
            id: 'sound', title: t('settings.sound'), description: t('settings.soundDescription'),
            checked: preferences.sound,
            onChange: (next) => { setPreference('sound', next) },
          }),
          h(SettingSwitchRow, {
            id: 'banner', title: t('settings.banner'), description: t('settings.bannerDescription'),
            checked: preferences.inApp,
            onChange: (next) => { setPreference('inApp', next) },
          }),
          h('div', { className: 'dsh-ca-row' },
            h('div', { className: 'dsh-ca-copy' },
              h('div', { className: 'dsh-ca-title' }, t('settings.system')),
              h('div', { className: 'dsh-ca-description', id: 'dsh-ca-system-description' }, t('settings.systemDescription')),
              systemNote),
            h(Toggle, {
              checked: systemActive,
              disabled: permission === 'unsupported' || permission === 'denied',
              label: t('settings.system'),
              describedBy: systemDescribedBy,
              onChange: (next) => { setPreference('system', next) },
            }))))
    }

    function NoticeCard({ notice, t, open, dismiss }) {
      const [paused, setPaused] = useState(false)
      const remainingMs = useRef(HOLD_MS)
      const startedAt = useRef(0)

      useEffect(() => {
        if (paused) return undefined
        startedAt.current = Date.now()
        const timer = window.setTimeout(() => { dismiss(notice.id) }, Math.max(0, remainingMs.current))
        return () => {
          window.clearTimeout(timer)
          const elapsed = Date.now() - startedAt.current
          remainingMs.current = Math.max(0, remainingMs.current - elapsed)
        }
      }, [paused, notice.id, dismiss])

      const interactive = typeof notice.sessionId === 'string' && notice.sessionId !== ''
      const body = [
        h('span', { className: 'dsh-ca-icon', key: 'icon' }, h(BellGlyph)),
        h('span', { className: 'dsh-ca-banner-copy', key: 'copy' },
          h('span', { className: 'dsh-ca-banner-title' }, notice.title),
          h('span', { className: 'dsh-ca-banner-detail' }, notice.detail),
          interactive
            ? h('button', {
                type: 'button', className: 'dsh-ca-open', onClick: () => { open(notice) },
              }, t('banner.open'), h(ChevronGlyph))
            : null),
      ]

      return h('div', {
        className: 'dsh-ca-banner', role: 'group', 'aria-label': notice.title,
        'data-dsh-ca-banner': notice.test ? 'test' : 'completion',
        onMouseEnter: () => { setPaused(true) },
        onMouseLeave: () => { setPaused(false) },
        onFocus: () => { setPaused(true) },
        onBlur: (event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false) },
        onKeyDown: (event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            dismiss(notice.id)
          }
        },
      },
      h('div', { className: 'dsh-ca-banner-main' }, body),
      h('button', {
        type: 'button', className: 'dsh-ca-close', 'aria-label': t('banner.dismiss'),
        title: t('banner.dismiss'), onClick: () => { dismiss(notice.id) },
      }, h(CloseGlyph)),
      h('span', {
        className: 'dsh-ca-progress', 'aria-hidden': true,
        style: { animationDuration: HOLD_MS + 'ms', animationPlayState: paused ? 'paused' : 'running' },
      }))
    }

    function CompletionOverlay({ t, useNotices, open, dismiss }) {
      const notices = useNotices(value => value)
      return h(React.Fragment, null,
        h('style', null, STYLE_TEXT),
        h('div', { className: 'dsh-ca-stack', 'aria-live': 'polite', 'aria-label': t('settings.title') },
          notices.map(notice => h(NoticeCard, { key: notice.id, notice, t, open, dismiss }))))
    }

    // --------------------------------------------------------------- plugin

    return {
      inject: ['slots', 'locale', 'sessions', 'uiSession', 'uiSession.sessionStatus', 'uiWorkspace'],
      apply(ctx) {
        const storage = (() => {
          try { return window.localStorage } catch { return undefined }
        })()
        const preferences = createPreferencesStore(storage)
        const notices = createNoticeStore()
        const notificationApi = getNotificationApi()
        const permission = createPermissionStore(notificationApi)
        const notifier = createSystemNotifier(notificationApi)
        const chime = createChimePlayer()

        const translate = key => ctx.locale.bind(NS)(key)
        const openSession = (sessionId) => {
          try { ctx.uiWorkspace.openSession(sessionId) } catch (error) {
            console.error('[completion-alerts] Could not open the conversation:', error)
          }
        }

        ctx.effect(() => ctx.locale.register(NS, STRINGS), 'completion-alerts: dictionaries')

        function emitAlert({ sessionId, title }) {
          const current = preferences.getSnapshot()
          if (current.inApp) {
            notices.add({
              sessionId, title: translate('banner.ready'),
              detail: title, test: false,
            })
          }
          if (current.sound) chime.play()
          if (current.system) {
            notifier.show({
              title: translate('notification.ready'),
              body: title,
              tag: 'dsh-completion-' + sessionId,
              onClick: () => {
                try { window.focus() } catch { /* the click still opens the conversation */ }
                openSession(sessionId)
              },
            })
          }
        }

        function showTestSystemNotification() {
          notifier.show({
            title: translate('notification.testTitle'),
            body: translate('notification.testBody'),
            tag: 'dsh-completion-test',
          })
        }

        function previewAlert() {
          const current = preferences.getSnapshot()
          if (current.inApp) {
            notices.add({
              sessionId: null, title: translate('banner.testTitle'),
              detail: translate('banner.testDetail'), test: true,
            })
          }
          if (current.sound) chime.play()
          if (current.system) {
            if (permission.getSnapshot() === 'default') {
              void permission.request().then((state) => { if (state === 'granted') showTestSystemNotification() })
            } else {
              showTestSystemNotification()
            }
          }
        }

        function setPreference(key, enabled) {
          preferences.setPreference(key, enabled)
          if (key === 'sound' && enabled) void chime.prime()
          if (key === 'system' && enabled) void permission.request()
        }

        const watcher = createCompletionWatcher({
          sessionStatus: ctx.uiSession.sessionStatus,
          sessions: ctx.sessions,
          onAlert: emitAlert,
        })

        ctx.effect(() => () => { watcher.dispose() }, 'completion-alerts: completion watcher')
        ctx.effect(() => () => { chime.dispose(); notifier.dispose() }, 'completion-alerts: output channels')

        ctx.effect(() => {
          if (typeof window === 'undefined') return undefined
          const onGesture = () => {
            const current = preferences.getSnapshot()
            if (current.sound) void chime.prime()
            if (current.system && permission.getSnapshot() === 'default') void permission.request()
          }
          window.addEventListener('pointerdown', onGesture, true)
          window.addEventListener('keydown', onGesture, true)
          return () => {
            window.removeEventListener('pointerdown', onGesture, true)
            window.removeEventListener('keydown', onGesture, true)
          }
        }, 'completion-alerts: user-gesture priming')

        ctx.effect(() => {
          let status
          let disposed = false
          const update = () => { permission.refresh() }
          try {
            const permissions = typeof navigator !== 'undefined' && navigator.permissions
            if (permissions && typeof permissions.query === 'function') {
              permissions.query({ name: 'notifications' }).then((result) => {
                if (disposed) return
                status = result
                if (result && typeof result.addEventListener === 'function') result.addEventListener('change', update)
                update()
              }).catch(() => {})
            }
          } catch { /* Permissions API is optional. */ }
          return () => {
            disposed = true
            if (status && typeof status.removeEventListener === 'function') status.removeEventListener('change', update)
          }
        }, 'completion-alerts: permission observation')

        // Electron's owned window auto-answers non-media permissions; this asks
        // once at startup so the first background completion already has access.
        // Regular browsers ask on the first user gesture instead.
        const desktopShell = typeof window !== 'undefined' && window.dshDesktop
          && window.dshDesktop.protocolVersion === 1
        if (desktopShell && preferences.getSnapshot().system && permission.getSnapshot() === 'default') {
          void permission.request()
        }

        if (desktopShell) {
          ctx.effect(() => {
            let desired
            let tail = Promise.resolve()
            const publish = (active) => {
              if (active === desired) return
              desired = active
              tail = tail.then(async () => {
                const response = await fetch('/__completion-alerts/attention', {
                  method: 'POST',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({ active }),
                  keepalive: true,
                })
                if (!response.ok) throw new Error('HTTP ' + response.status)
              }).catch((error) => {
                desired = undefined
                console.warn('[completion-alerts] Could not update taskbar attention:', error)
              })
            }
            const sync = () => {
              const pending = hasPendingApproval(ctx.uiSession.sessionStatus.getSnapshot())
              const focused = document.hasFocus() && document.visibilityState === 'visible'
              publish(pending && !focused)
            }
            const stopStatus = ctx.uiSession.sessionStatus.subscribe(sync)
            window.addEventListener('focus', sync)
            window.addEventListener('blur', sync)
            document.addEventListener('visibilitychange', sync)
            sync()
            return () => {
              stopStatus()
              window.removeEventListener('focus', sync)
              window.removeEventListener('blur', sync)
              document.removeEventListener('visibilitychange', sync)
              publish(false)
            }
          }, 'completion-alerts: approval taskbar attention')
        }

        ctx.slots.inject('settings.general.group.notifications.item', () => ctx.slots.register({
          name: 'settings.general.group.notifications.item',
          id: 'completion-alerts',
          order: 10,
          locale: NS,
          inject: () => ({
            hooks: { preferences, permission },
            setPreference,
            previewAlert,
            requestPermission: () => permission.request(),
          }),
        }, CompletionSettings))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'completion-alerts',
          order: 100,
          locale: NS,
          inject: () => ({
            hooks: { notices },
            open(notice) {
              if (!notice || typeof notice.sessionId !== 'string') return
              openSession(notice.sessionId)
              notices.dismiss(notice.id)
            },
            dismiss(id) { notices.dismiss(id) },
          }),
        }, CompletionOverlay))
      },
      __test: {
        DEFAULT_PREFERENCES,
        HOLD_MS,
        STRINGS,
        createCompletionWatcher,
        createNoticeStore,
        createPermissionStore,
        createPreferencesStore,
        hasPendingApproval,
        isMainSession,
        parsePreferences,
        readPermission,
      },
    }
  },
})
