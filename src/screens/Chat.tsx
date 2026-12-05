import { useMemo, useState } from 'react'
import { Markdown } from '../components/ui'
import { dietRules } from '../data/diets'
import { eatingStyleName } from '../data/eatingStyle'
import { isAppChangeRequest } from '../lib/specialist'
import { go } from '../lib/router'
import type { ChatMessage } from '../types'
import { useApp } from '../state/store'

type Tab = 'specialist' | 'quick'

export function ChatScreen() {
  const [tab, setTab] = useState<Tab>('specialist')
  return (
    <div className="flex min-h-[70vh] flex-col gap-3">
      <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Chat">
        <TabButton selected={tab === 'specialist'} onClick={() => setTab('specialist')}>
          Wellbeing Specialist
        </TabButton>
        <TabButton selected={tab === 'quick'} onClick={() => setTab('quick')}>
          Quick AI
        </TabButton>
      </div>
      {tab === 'specialist' ? <SpecialistTab /> : <QuickTab />}
    </div>
  )
}

function TabButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" role="tab" aria-selected={selected} className={`min-h-12 rounded-2xl px-2 text-sm font-bold ${selected ? 'bg-action text-on-action' : 'bg-card'}`} onClick={onClick}>
      {children}
    </button>
  )
}

function SpecialistTab() {
  const app = useApp()
  const [text, setText] = useState('')
  const [askChange, setAskChange] = useState(false)
  const [sending, setSending] = useState(false)
  const ready = Boolean(app.settings.coachWebhookUrl.trim() && app.settings.coachWebhookSecret.trim())
  const diet = app.profile ? dietRules(app.profile.diet).name : 'your preset'
  const style = app.profile ? eatingStyleName(app.profile.eatingStyle) : 'Omnivore'
  const messages = useMemo(() => [...app.chat].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [app.chat])
  const waiting = specialistWaiting(messages)

  async function send() {
    const value = text.trim()
    if (!value || sending || !ready) return
    setSending(true)
    setText('')
    await app.sendSpecialist(value, askChange || isAppChangeRequest(value))
    setAskChange(false)
    setSending(false)
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Wellbeing Specialist</h1>
      <p className="text-muted">Your coach, for the {diet} preset and the {style} eating style. Replies usually take about 1–3 min. History stays on this device.</p>
      {ready ? null : (
        <div className="rounded-3xl bg-card p-4">
          <p className="font-bold">Add the coach webhook secret</p>
          <p className="mt-1 text-muted">This tab sends to the coach webhook in Settings. It does not call an AI API.</p>
          <button type="button" className="mt-3 min-h-12 rounded-2xl bg-action px-4 font-bold text-on-action" onClick={() => go('/settings')}>
            Open Settings
          </button>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2">
        {messages.length === 0 ? <p className="rounded-3xl bg-card p-4">Ask about today’s food, a symptom, or the preset. One sentence is enough.</p> : null}
        {messages.map((message) => (
          <Bubble key={message.id} message={message} onRetry={message.delivery === 'failed' ? () => void app.retrySpecialist(message.id) : undefined} />
        ))}
        {waiting ? (
          <div className="max-w-[90%] rounded-3xl bg-card px-4 py-3" role="status">
            <p className="font-bold">Sent → Wellbeing Specialist is thinking…</p>
            <p className="mt-1 text-sm text-muted">Replies usually take about 1–3 min.</p>
            <p className="mt-2 flex gap-1" aria-hidden>
              <span className="h-2 w-2 animate-pulse rounded-full bg-muted" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-muted [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-pulse rounded-full bg-muted [animation-delay:300ms]" />
            </p>
          </div>
        ) : null}
      </div>
      <form
        className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 space-y-2 bg-paper pb-2"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <label className="sr-only" htmlFor="specialist-box">Message the Wellbeing Specialist</label>
        <textarea id="specialist-box" value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="Type a question" className="w-full rounded-3xl border border-line bg-card p-3 text-lg" />
        <button
          type="button"
          aria-pressed={askChange}
          className={`min-h-12 rounded-full px-4 text-sm font-bold ${askChange ? 'bg-action text-on-action' : 'bg-card'}`}
          onClick={() => setAskChange((value) => !value)}
        >
          Ask for an app change
        </button>
        {text && isAppChangeRequest(text) ? <p className="text-sm text-muted">This looks like a change to WellBean, so it will be sent as an app change request.</p> : null}
        <div className="flex gap-2">
          <button type="submit" disabled={sending || !ready || !text.trim()} className="min-h-12 flex-1 rounded-2xl bg-action font-bold text-on-action disabled:opacity-40">
            {sending ? 'Sending' : 'Send'}
          </button>
          <button type="button" className="min-h-12 rounded-2xl bg-card px-3 text-sm font-bold" onClick={() => void app.clearChat('specialist')}>
            Clear this chat
          </button>
        </div>
      </form>
    </div>
  )
}

function QuickTab() {
  const app = useApp()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const hasKey = (app.settings.aiProvider === 'grok' && Boolean(app.settings.grokApiKey.trim())) || (app.settings.aiProvider === 'openai' && Boolean(app.settings.openaiApiKey.trim()))
  const messages = useMemo(() => [...app.quickChat].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), [app.quickChat])

  async function send() {
    const value = text.trim()
    if (!value || sending) return
    setSending(true)
    setText('')
    await app.sendQuick(value)
    setSending(false)
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <h1 className="text-3xl font-bold">Quick AI</h1>
      <p className="text-muted">A nutrition assistant with the key from Settings. Instant replies. This is not the Wellbeing Specialist.</p>
      {hasKey ? null : (
        <div className="rounded-3xl bg-card p-4">
          <p className="font-bold">Add an AI key</p>
          <p className="mt-1 text-muted">Choose Grok or an OpenAI-compatible provider in Settings.</p>
          <button type="button" className="mt-3 min-h-12 rounded-2xl bg-action px-4 font-bold text-on-action" onClick={() => go('/settings')}>
            Open Settings
          </button>
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2">
        {messages.length === 0 ? <p className="rounded-3xl bg-card p-4">Ask a short nutrition question. The answer streams as it arrives.</p> : null}
        {messages.map((message) => (
          <Bubble key={message.id} message={message} />
        ))}
      </div>
      <form
        className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 space-y-2 bg-paper pb-2"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <label className="sr-only" htmlFor="quick-box">Message Quick AI</label>
        <textarea id="quick-box" value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="Type a question" className="w-full rounded-3xl border border-line bg-card p-3 text-lg" />
        <div className="flex gap-2">
          <button type="submit" disabled={sending || !text.trim()} className="min-h-12 flex-1 rounded-2xl bg-action font-bold text-on-action disabled:opacity-40">
            {sending ? 'Sending' : 'Send'}
          </button>
          <button type="button" className="min-h-12 rounded-2xl bg-card px-3 text-sm font-bold" onClick={() => void app.clearChat('quick')}>
            Clear this chat
          </button>
        </div>
      </form>
    </div>
  )
}

function Bubble({ message, onRetry }: { message: ChatMessage; onRetry?: () => void }) {
  const mine = message.role === 'user'
  return (
    <div className={`max-w-[90%] rounded-3xl px-4 py-3 ${mine ? 'ml-auto bg-action text-on-action' : message.role === 'status' ? 'bg-paper text-sm text-muted' : 'bg-card'}`}>
      {mine || message.role === 'status' ? <p className="whitespace-pre-wrap">{message.text}</p> : <Markdown text={message.text || '…'} />}
      {mine && message.delivery === 'sent' ? <p className="mt-1 text-xs opacity-80">Sent</p> : null}
      {mine && message.delivery === 'pending' ? <p className="mt-1 text-xs opacity-80">Sending…</p> : null}
      {mine && message.delivery === 'failed' ? (
        <button type="button" className="mt-2 min-h-10 font-bold underline" onClick={onRetry}>
          Failed. Retry
        </button>
      ) : null}
    </div>
  )
}

function specialistWaiting(messages: ChatMessage[]): boolean {
  let lastUserIndex = -1
  messages.forEach((message, index) => {
    if (message.role === 'user') lastUserIndex = index
  })
  const lastUser = lastUserIndex >= 0 ? messages[lastUserIndex] : null
  if (!lastUser || lastUser.delivery !== 'sent') return false
  return !messages.slice(lastUserIndex + 1).some((message) => message.source === 'coach')
}
