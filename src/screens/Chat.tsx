import { useMemo, useState } from 'react'
import { dietRules } from '../data/diets'
import { eatingStyleName } from '../data/eatingStyle'
import { isAppChangeRequest } from '../lib/specialist'
import { useApp } from '../state/store'

export function ChatScreen() {
  const app = useApp()
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const diet = app.profile ? dietRules(app.profile.diet).name : 'your preset'
  const style = app.profile ? eatingStyleName(app.profile.eatingStyle) : 'Omnivore'
  const messages = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = [...app.chat].sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    return q ? list.filter((message) => message.text.toLowerCase().includes(q)) : list
  }, [app.chat, query])

  async function send(body: string) {
    const value = body.trim()
    if (!value || busy) return
    setBusy(true)
    setText('')
    await app.sendChat(value)
    setBusy(false)
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-3">
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Wellbeing Specialist</h1>
      <p className="text-muted">Warm, short, and aimed at the {diet} preset and the {style} eating style. History stays on this device.</p>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search this chat" aria-label="Search chat" className="min-h-12 w-full rounded-2xl border border-line bg-card px-3" />
      <div className="flex flex-1 flex-col gap-2">
        {messages.length === 0 ? <p className="rounded-3xl bg-card p-4">Ask about today’s food, a symptom, or the preset. One sentence is enough.</p> : null}
        {messages.map((message) => (
          <div key={message.id} className={`max-w-[90%] rounded-3xl px-4 py-3 ${message.role === 'user' ? 'ml-auto bg-action text-on-action' : message.role === 'status' ? 'bg-paper text-sm text-muted' : 'bg-card'}`}>
            <p className="whitespace-pre-wrap">{message.text}</p>
          </div>
        ))}
      </div>
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault()
          void send(text)
        }}
      >
        <label className="sr-only" htmlFor="chat-box">Message</label>
        <textarea id="chat-box" value={text} onChange={(event) => setText(event.target.value)} rows={3} placeholder="Type a question" className="w-full rounded-3xl border border-line bg-card p-3 text-lg" />
        <div className="flex gap-2">
          <button type="submit" disabled={busy || !text.trim()} className="min-h-12 flex-1 rounded-2xl bg-action font-bold text-on-action disabled:opacity-40">
            {busy ? 'Sending' : 'Send'}
          </button>
          <button
            type="button"
            className="min-h-12 rounded-2xl bg-card px-3 text-sm font-bold"
            disabled={busy || !text.trim()}
            onClick={() => void app.requestAppChange(text).then(() => setText(''))}
          >
            Request app change
          </button>
        </div>
        {text && isAppChangeRequest(text) ? <p className="text-sm text-muted">This looks like a change to WellBean. Sending it also asks for an app update.</p> : null}
      </form>
    </div>
  )
}
