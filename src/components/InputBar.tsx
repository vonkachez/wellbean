import { useEffect, useRef, useState } from 'react'
import { Mic } from 'lucide-react'
import { classifyIntent } from '../lib/intent'

type Rec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  start: () => void
  stop: () => void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
}

function speechCtor(): (new () => Rec) | null {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

const HINT: Record<string, string> = {
  food: 'Meal',
  activity: 'Activity',
  ask: 'Question',
  plan: 'Plan',
}

export function InputBar({ onSubmit }: { onSubmit: (text: string) => void }) {
  const [text, setText] = useState('')
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState('')
  const recRef = useRef<Rec | null>(null)
  const supported = speechCtor() != null
  const hint = text.trim() ? HINT[classifyIntent(text)] : ''

  useEffect(() => () => recRef.current?.stop(), [])

  function submit() {
    const value = text.trim()
    if (!value) return
    onSubmit(value)
    setText('')
    setMicError('')
  }

  function toggleMic() {
    const Ctor = speechCtor()
    if (!Ctor) return
    if (listening) {
      recRef.current?.stop()
      setListening(false)
      return
    }
    const rec = new Ctor()
    rec.lang = 'en-US'
    rec.interimResults = false
    rec.continuous = false
    rec.onresult = (event) => {
      const said = event.results[0]?.[0]?.transcript ?? ''
      setText((prev) => (prev ? `${prev} ${said}` : said))
    }
    rec.onerror = () => setMicError('Microphone is not available.')
    rec.onend = () => setListening(false)
    recRef.current = rec
    setMicError('')
    setListening(true)
    rec.start()
  }

  return (
    <form
      className="fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 px-3"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="rounded-3xl border border-line bg-card p-2 shadow-lg">
        {hint || micError ? <div className="px-3 pb-1 text-sm font-bold text-muted">{micError || hint}</div> : null}
        <div className="flex items-center gap-2">
          {supported ? (
            <button type="button" className={`min-h-12 min-w-12 rounded-2xl ${listening ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={toggleMic} aria-label={listening ? 'Stop microphone' : 'Speak'}>
              <Mic className="mx-auto" />
            </button>
          ) : null}
          <label className="sr-only" htmlFor="log-bar">
            Type a meal, a walk, or a question
          </label>
          <input
            id="log-bar"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Type a meal, a walk, or a question"
            className="min-h-12 w-full bg-transparent px-1 text-lg outline-none"
            autoComplete="off"
          />
          <button type="submit" className="min-h-12 rounded-2xl bg-action px-4 font-bold text-on-action">
            {hint === 'Question' ? 'Ask' : hint === 'Plan' ? 'Find' : hint === 'Activity' ? 'Add' : 'Log'}
          </button>
        </div>
      </div>
    </form>
  )
}
