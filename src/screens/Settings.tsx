import { useState } from 'react'
import { HIDDEN_LABELS, REMINDER_LABELS, type AiProvider } from '../types'
import { Disclaimer, GhostButton, PrimaryButton, Sheet } from '../components/ui'
import { go } from '../lib/router'
import { createBrowserWipeEnv, eraseDeviceData } from '../lib/wipe'
import { grokKeyWarning, listGrokModels, testGrokKey, trimApiKey } from '../lib/xai'
import { useApp } from '../state/store'

export function SettingsScreen() {
  const app = useApp()
  const settings = app.settings
  const [status, setStatus] = useState('')
  const [confirmReplace, setConfirmReplace] = useState<string | null>(null)
  const [wipeOpen, setWipeOpen] = useState(false)
  const [erasing, setErasing] = useState(false)
  const [testingKey, setTestingKey] = useState(false)
  const [keyResult, setKeyResult] = useState('')
  const [models, setModels] = useState<string[]>([])
  const specialistReady = Boolean(settings.coachWebhookSecret.trim())

  function download(mode: 'data' | 'full') {
    const blob = new Blob([app.exportData(mode)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = mode === 'full' ? 'wellbean-full.json' : 'wellbean-data.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  async function onFile(file: File) {
    const text = await file.text()
    setConfirmReplace(text)
  }

  function closeWipe() {
    if (erasing) return
    setWipeOpen(false)
  }

  function eraseAll() {
    if (erasing) return
    setErasing(true)
    void eraseDeviceData(createBrowserWipeEnv())
  }

  async function connectPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      setStatus('This browser cannot subscribe to push yet.')
      return
    }
    const key = settings.vapidPublicKey.trim()
    if (!key) {
      setStatus('Paste the push key under Advanced first.')
      return
    }
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      setStatus('Notifications are blocked in the browser.')
      return
    }
    const reg = await navigator.serviceWorker.ready
    const existing = await reg.pushManager.getSubscription()
    const sub = existing ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }))
    const json = sub.toJSON()
    if (!json.endpoint || !json.keys?.p256dh || !json.keys.auth) {
      setStatus('The browser did not return a full subscription.')
      return
    }
    await app.savePushSubscription({ endpoint: json.endpoint, expirationTime: json.expirationTime ?? null, keys: { p256dh: json.keys.p256dh, auth: json.keys.auth } })
    setStatus(settings.coachWebhookUrl ? 'Subscription sent.' : 'Subscription saved on this device. It will send when a connection address is set.')
  }

  return (
    <div className="space-y-5">
      <button type="button" className="min-h-12 font-bold text-carb" onClick={() => go('/profile')}>Back</button>
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Settings</h1>
      {status ? <p className="rounded-2xl bg-card px-4 py-3">{status}</p> : null}

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Profile & goals</h2>
        <button type="button" className="min-h-12 w-full rounded-2xl bg-card px-4 text-left font-bold" onClick={() => go('/profile')}>
          Open profile
        </button>
        <div className="grid grid-cols-3 gap-2">
          {(['system', 'light', 'dark'] as const).map((theme) => (
            <button key={theme} type="button" className={`min-h-12 rounded-2xl font-bold capitalize ${settings.theme === theme ? 'bg-action text-on-action' : 'bg-card'}`} onClick={() => void app.updateSettings({ theme })}>
              {theme}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Wellbeing Specialist</h2>
        <p className="flex items-center gap-2 text-sm">
          <span className={`inline-block h-3 w-3 rounded-full ${specialistReady ? 'bg-action' : 'bg-line'}`} aria-hidden />
          {specialistReady ? 'Connected' : 'Not set'}
        </p>
        <p className="text-sm text-muted">Messages go to your specialist. Replies come back in this app.</p>
        <Secret label="Connection secret" value={settings.coachWebhookSecret} onChange={(coachWebhookSecret) => void app.updateSettings({ coachWebhookSecret })} />
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Grok AI</h2>
        <p className="text-sm text-muted">Powers Quick AI, smart logging, and daily lessons.</p>
        <Secret
          label="API key"
          value={settings.grokApiKey}
          onChange={(grokApiKey) => {
            const next = trimApiKey(grokApiKey)
            void app.updateSettings(next && settings.aiProvider === 'none' ? { grokApiKey: next, aiProvider: 'grok' } : { grokApiKey: next })
          }}
        />
        {grokKeyWarning(settings.grokApiKey) ? <p className="text-sm text-over">{grokKeyWarning(settings.grokApiKey)}</p> : null}
        <button
          type="button"
          className="min-h-12 rounded-2xl bg-card px-4 font-bold"
          onClick={() => {
            setTestingKey(true)
            setKeyResult('')
            void testGrokKey(settings.grokApiKey, settings.grokModel).then(async (result) => {
              setKeyResult(result.ok ? `OK (${result.model})` : result.message)
              if (result.ok) setModels(await listGrokModels(settings.grokApiKey))
              setTestingKey(false)
            })
          }}
        >
          {testingKey ? 'Testing…' : 'Test key'}
        </button>
        {keyResult ? <p className="text-sm">{keyResult}</p> : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Reminders</h2>
        <p className="text-sm text-muted">A few reminders, quiet overnight.</p>
        <GhostButton
          onClick={() =>
            void Notification.requestPermission().then((result) => {
              void app.updateSettings({ notificationsEnabled: result === 'granted' })
              setStatus(result === 'granted' ? 'Reminders on.' : 'Notifications were not allowed.')
            })
          }
        >
          {settings.notificationsEnabled ? 'Reminders allowed' : 'Allow notifications'}
        </GhostButton>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Quiet from" value={settings.quietStart} onChange={(quietStart) => void app.updateSettings({ quietStart })} type="time" />
          <Field label="Until" value={settings.quietEnd} onChange={(quietEnd) => void app.updateSettings({ quietEnd })} type="time" />
        </div>
        {REMINDER_LABELS.map((reminder) => (
          <div key={reminder.id} className="flex items-center gap-2">
            <label className="flex min-h-12 flex-1 items-center gap-2">
              <input
                type="checkbox"
                checked={settings.reminders[reminder.id].enabled}
                onChange={(event) =>
                  void app.updateSettings({ reminders: { ...settings.reminders, [reminder.id]: { ...settings.reminders[reminder.id], enabled: event.target.checked } } })
                }
              />
              {reminder.label}
            </label>
            <input
              type="time"
              className="min-h-12 rounded-xl border border-line bg-card px-2"
              aria-label={`${reminder.label} time`}
              value={settings.reminders[reminder.id].time}
              onChange={(event) =>
                void app.updateSettings({ reminders: { ...settings.reminders, [reminder.id]: { ...settings.reminders[reminder.id], time: event.target.value } } })
              }
            />
          </div>
        ))}
      </section>

      <details className="space-y-4 rounded-3xl bg-card p-4">
        <summary className="min-h-12 cursor-pointer text-xl font-bold">Advanced</summary>
        <div className="space-y-4 pt-2">
          <Field label="Connection address" value={settings.coachWebhookUrl} onChange={(coachWebhookUrl) => void app.updateSettings({ coachWebhookUrl })} />
          <div className="grid grid-cols-2 gap-2">
            {(['hmac', 'bearer'] as const).map((mode) => (
              <button key={mode} type="button" className={`min-h-12 rounded-2xl font-bold ${settings.webhookAuth === mode ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => void app.updateSettings({ webhookAuth: mode })}>
                {mode === 'hmac' ? 'Signed header' : 'Bearer token'}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted">Signed header sends X-Hub-Signature-256. Bearer sends Authorization. If the browser blocks the request, WellBean retries and puts the signature in the body.</p>
          <Field label="Updates address" value={settings.coachFeedUrl} onChange={(coachFeedUrl) => void app.updateSettings({ coachFeedUrl })} />
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={settings.ignoreCoachAdjustments} onChange={(event) => void app.updateSettings({ ignoreCoachAdjustments: event.target.checked })} />
            Ignore specialist number changes
          </label>
          <GhostButton onClick={() => void app.refreshCoach().then(setStatus)}>Check for updates</GhostButton>
          <div className="rounded-2xl bg-paper p-3">
            <h3 className="font-bold">Reply channel</h3>
            {app.replyChannel ? (
              <>
                <p className="mt-2 break-all text-sm">Topic: {app.replyChannel.topic}</p>
                <p className="mt-1 break-all text-sm">Key: {app.replyChannel.key_b64}</p>
                <p className="mt-1 text-sm text-muted">The key is also sent with your connection when the channel is created or reset. It stays on this device.</p>
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">A topic and encryption key are created the first time you message the Wellbeing Specialist.</p>
            )}
            <GhostButton className="mt-3" onClick={() => void app.resetReplyChannel()}>Reset reply channel</GhostButton>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {([
              ['none', 'Off'],
              ['grok', 'Grok'],
              ['openai', 'OpenAI-compatible'],
              ['webhook', 'Lesson address'],
            ] as [AiProvider, string][]).map(([id, label]) => (
              <button key={id} type="button" className={`min-h-12 rounded-2xl px-2 text-sm font-bold ${settings.aiProvider === id ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => void app.updateSettings({ aiProvider: id })}>
                {label}
              </button>
            ))}
          </div>
          <label className="block text-sm font-bold text-muted">
            Grok model
            <select className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-paper px-3 text-lg text-ink" value={settings.grokModel} onChange={(event) => void app.updateSettings({ grokModel: event.target.value })}>
              {[settings.grokModel, ...models.filter((id) => id !== settings.grokModel)].filter(Boolean).map((id) => (
                <option key={id} value={id}>{id}</option>
              ))}
            </select>
          </label>
          <Field label="OpenAI-compatible address" value={settings.openaiBaseUrl} onChange={(openaiBaseUrl) => void app.updateSettings({ openaiBaseUrl })} />
          <Secret label="OpenAI-compatible key" value={settings.openaiApiKey} onChange={(openaiApiKey) => void app.updateSettings({ openaiApiKey: trimApiKey(openaiApiKey) })} />
          <Field label="OpenAI-compatible model" value={settings.openaiModel} onChange={(openaiModel) => void app.updateSettings({ openaiModel })} />
          <Field label="Lesson address" value={settings.lessonWebhookUrl} onChange={(lessonWebhookUrl) => void app.updateSettings({ lessonWebhookUrl })} />
          <label className="block text-sm font-bold text-muted">
            USDA key
            <input className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-paper px-3 text-lg text-ink" value={settings.usdaKey} autoComplete="off" aria-label="USDA API key" onChange={(event) => void app.updateSettings({ usdaKey: event.target.value })} />
          </label>
          <p className="text-sm text-muted">Used when a food is not in the offline table. DEMO_KEY works, with a tight rate limit.</p>
          <Field label="Push key" value={settings.vapidPublicKey} onChange={(vapidPublicKey) => void app.updateSettings({ vapidPublicKey })} />
          <GhostButton onClick={() => void connectPush()}>Connect push</GhostButton>
          <div className="space-y-2">
            <h3 className="text-lg font-bold">Show on this device</h3>
            <p className="text-sm text-muted">Hidden items stay in your backup. They leave the screens and their reminders.</p>
            {HIDDEN_LABELS.map((item) => (
              <label key={item.key} className="flex min-h-12 items-center gap-3">
                <input type="checkbox" checked={!settings.hidden[item.key]} onChange={(event) => void app.updateSettings({ hidden: { ...settings.hidden, [item.key]: !event.target.checked } })} />
                {item.label}
              </label>
            ))}
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold">Specialist voice</h3>
            <textarea className="min-h-40 w-full rounded-2xl border border-line bg-paper p-3" aria-label="Specialist prompt" value={settings.specialistPrompt} onChange={(event) => void app.updateSettings({ specialistPrompt: event.target.value })} />
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-bold">Backup</h3>
        <div className="flex flex-wrap gap-2">
          <GhostButton onClick={() => download('data')}>Download logs</GhostButton>
          <GhostButton onClick={() => download('full')}>Full backup</GhostButton>
        </div>
        <p className="text-sm text-muted">A full backup includes API keys and the connection secret. Logs-only does not.</p>
        <label className="block font-bold">
          Import JSON
          <input type="file" accept="application/json" className="mt-2 block w-full" onChange={(event) => { const file = event.target.files?.[0]; if (file) void onFile(file) }} />
        </label>
        {confirmReplace ? (
          <div className="rounded-2xl bg-card p-3">
            <p>This replaces everything on this device.</p>
            <div className="mt-2 flex gap-2">
              <PrimaryButton
                onClick={() =>
                  void app.importData(confirmReplace).then(() => {
                    setConfirmReplace(null)
                    setStatus('Backup restored.')
                  }).catch((error: unknown) => setStatus(error instanceof Error ? error.message : 'Could not read that file.'))
                }
              >
                Replace
              </PrimaryButton>
              <GhostButton onClick={() => setConfirmReplace(null)}>Cancel</GhostButton>
            </div>
          </div>
        ) : null}
          </div>
          <div className="space-y-3">
            <h3 className="text-lg font-bold">Learned foods</h3>
        <p className="text-sm text-muted">Foods Grok looked up are saved on this device. Edit or delete them here. The next log uses the saved version offline.</p>
        {app.learnedFoods.length === 0 ? <p className="rounded-2xl bg-card px-3 py-3 text-muted">None yet.</p> : null}
        {app.learnedFoods.map((food) => (
          <div key={food.id} className="space-y-2 rounded-2xl bg-card p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold">{food.name} {food.nutritionSource === 'ai' ? <span className="text-xs text-muted">AI</span> : null}</div>
              <button type="button" className="min-h-10 font-bold text-over" onClick={() => void app.deleteLearnedFood(food.id)}>Delete</button>
            </div>
            <label className="block text-sm font-bold text-muted">
              Calories per 100 g
              <input inputMode="decimal" className="mt-1 min-h-12 w-full rounded-xl border border-line bg-paper px-3 text-lg text-ink" value={food.per100.kcal} onChange={(event) => void app.saveLearnedFood({ ...food, per100: { ...food.per100, kcal: Number(event.target.value) || 0 }, updatedAt: new Date().toISOString() })} />
            </label>
          </div>
        ))}
          </div>
        </div>
      </details>
      <Disclaimer />

      <section className="space-y-3 rounded-3xl border border-[#9d341f] p-4">
        <h2 className="text-xl font-bold text-[#9d341f]">Danger zone</h2>
        <p className="text-sm text-muted">Erase everything WellBean stored on this device and start from onboarding.</p>
        <button type="button" className="min-h-14 w-full rounded-2xl bg-[#9d341f] px-4 text-lg font-bold text-white" onClick={() => setWipeOpen(true)}>
          Delete all data
        </button>
      </section>

      <Sheet
        open={wipeOpen}
        title="Delete all data"
        onClose={closeWipe}
        footer={
          erasing ? (
            <div role="status" className="flex min-h-14 items-center justify-center gap-3 text-lg font-bold">
              <span className="inline-block h-6 w-6 animate-spin rounded-full border-4 border-line border-t-[#9d341f]" aria-hidden />
              Erasing…
            </div>
          ) : (
            <>
              <button type="button" className="min-h-14 w-full rounded-2xl bg-[#9d341f] px-4 text-lg font-bold text-white" onClick={eraseAll}>
                Yes, delete everything
              </button>
              <button type="button" className="min-h-14 w-full rounded-2xl border border-line bg-card px-4 text-lg font-bold text-ink" onClick={closeWipe}>
                Cancel
              </button>
            </>
          )
        }
      >
        <p className="text-lg leading-relaxed">This erases the following, on this device only:</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-lg">
          <li>Profile</li>
          <li>Meals</li>
          <li>Activity</li>
          <li>Weigh-ins</li>
          <li>Measurements</li>
          <li>Lessons</li>
          <li>Chat history</li>
          <li>API keys</li>
          <li>Connection secret and settings</li>
        </ul>
        <button type="button" className="mt-4 min-h-12 font-bold text-carb underline" onClick={() => download('full')}>
          Export my data first
        </button>
      </Sheet>
    </div>
  )
}

function Field({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; type?: string }) {
  return (
    <label className="block text-sm font-bold text-muted">
      {label}
      <input type={type} value={value} autoComplete="off" className="mt-1 min-h-12 w-full rounded-2xl border border-line bg-card px-3 text-lg text-ink" onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

function Secret({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <Field label={label} value={value} onChange={onChange} type="password" />
}

function urlBase64ToUint8Array(base64String: string): BufferSource {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i)
  return output
}
