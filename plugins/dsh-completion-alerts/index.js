/** Host half of completion alerts: serves the Windows taskbar attention route. */
import { createAttentionHandler, createTaskbarAttention } from './attention.js'

export function apply(ctx) {
  const attention = createTaskbarAttention()
  ctx.effect(() => () => attention.dispose(), 'completion-alerts: taskbar attention')
  ctx.inject(['webServer'], (web) => {
    web.effect(() => web.webServer.register({
      kind: 'exact',
      path: '/__completion-alerts/attention',
      handler: createAttentionHandler(attention),
    }), 'completion-alerts: taskbar attention route')
  })
}
