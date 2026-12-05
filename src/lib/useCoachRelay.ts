import { useEffect, useRef } from 'react'
import { catchUpSince, decryptReply, ntfyPollUrl, ntfySseUrl, parseNtfyLines, type NtfyNote, type ReplyChannel } from './relay'
import type { ChatReply } from './relay'

type RecordReply = (input: { ntfyId: string; reply: ChatReply }) => Promise<boolean>

export function useCoachRelay(ready: boolean, channel: ReplyChannel | null, recordReply: RecordReply): void {
  const recordRef = useRef(recordReply)
  recordRef.current = recordReply
  const topic = channel?.topic ?? ''
  const key = channel?.key_b64 ?? ''
  const since = channel?.lastNtfyId ?? null

  useEffect(() => {
    if (!ready || !topic || !key) return
    const seen = new Set<string>()
    let source: EventSource | null = null
    let closed = false

    async function accept(note: NtfyNote) {
      if (!note.id || seen.has(note.id)) return
      seen.add(note.id)
      const reply = await decryptReply(key, note.message)
      if (!reply) return
      const added = await recordRef.current({ ntfyId: note.id, reply })
      if (!added || closed) return
      if (document.visibilityState !== 'hidden' || !('Notification' in window) || Notification.permission !== 'granted') return
      const title = 'Wellbeing Specialist'
      const body = reply.text.slice(0, 140)
      try {
        const registration = await navigator.serviceWorker?.getRegistration()
        if (registration) await registration.showNotification(title, { body, tag: `wellbean-reply-${note.id}`, data: { url: './#/chat' } })
        else new Notification(title, { body, tag: `wellbean-reply-${note.id}` })
      } catch {
        // A missed notification should not drop the reply already saved in the chat.
      }
    }

    async function catchUp() {
      try {
        const response = await fetch(ntfyPollUrl(topic, catchUpSince(since)))
        if (!response.ok) return
        for (const note of parseNtfyLines(await response.text())) await accept(note)
      } catch {
        // The live stream can still deliver the next reply.
      }
    }

    void catchUp()
    if (typeof EventSource !== 'undefined') {
      source = new EventSource(ntfySseUrl(topic))
      source.onmessage = (event) => {
        try {
          const note = JSON.parse(String(event.data)) as NtfyNote
          if (note.id && note.message) void accept(note)
        } catch {
          // Ignore a frame that is not JSON.
        }
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void catchUp()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      closed = true
      source?.close()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [ready, topic, key, since])
}
