import { useMemo, useState } from 'react'
import { Markdown, PrimaryButton } from '../components/ui'
import { go } from '../lib/router'
import { useApp } from '../state/store'
import { todayKey } from '../lib/dates'

export function LessonPage({ archive = false }: { archive?: boolean }) {
  const app = useApp()
  const today = todayKey()
  const [query, setQuery] = useState('')
  const [openId, setOpenId] = useState<string | null>(archive ? null : today)
  const lessons = useMemo(() => {
    const list = [...app.lessons].sort((a, b) => b.date.localeCompare(a.date))
    const q = query.trim().toLowerCase()
    if (!q) return list
    return list.filter((lesson) => `${lesson.topic} ${lesson.why} ${lesson.body}`.toLowerCase().includes(q))
  }, [app.lessons, query])
  const current = lessons.find((lesson) => lesson.id === (openId ?? '')) ?? (!archive ? app.lessons.find((lesson) => lesson.date === today) : undefined)

  return (
    <div className="space-y-4">
      <button type="button" className="min-h-12 font-bold text-carb" onClick={() => go(archive ? '/progress' : '/')}>Back</button>
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">{archive ? 'Past lessons' : "Today's lesson"}</h1>
      {archive ? (
        <>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search lessons" aria-label="Search lessons" className="min-h-14 w-full rounded-2xl border border-line bg-card px-3 text-lg" />
          {lessons.length === 0 ? <p>No lessons yet. One is written each day you open Home.</p> : null}
          {lessons.map((lesson) => (
            <button key={lesson.id} type="button" className="block w-full rounded-3xl bg-card p-4 text-left" onClick={() => { setOpenId(lesson.id); if (!lesson.read) void app.patchLesson(lesson.id, { read: true }) }}>
              <div className="text-lg font-bold">{lesson.topic}</div>
              <div className="text-sm text-muted">{lesson.date} · {lesson.read ? 'Read' : 'New'}{lesson.favorite ? ' · Favorite' : ''}</div>
            </button>
          ))}
        </>
      ) : null}
      {current && (!archive || openId) ? (
        <article className="space-y-4 rounded-3xl bg-card p-4">
          <h2 className="text-3xl font-bold">{current.topic}</h2>
          <p className="text-lg">{current.why}</p>
          <Markdown text={current.body} />
          <h3 className="text-xl font-bold">TL;DR</h3>
          <ul className="list-disc space-y-1 pl-5">
            {current.tldr.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => void app.patchLesson(current.id, { read: true })}>
              {current.read ? 'Read' : 'Mark read'}
            </button>
            <button type="button" className="min-h-12 flex-1 rounded-2xl bg-paper font-bold" onClick={() => void app.patchLesson(current.id, { favorite: !current.favorite })}>
              {current.favorite ? 'Favorited' : 'Favorite'}
            </button>
          </div>
          <label className="block font-bold" htmlFor="tomorrow-topic">
            Anything specific you want tomorrow's topic to be?
            <textarea
              id="tomorrow-topic"
              className="mt-2 min-h-24 w-full rounded-2xl border border-line bg-paper p-3 text-lg"
              value={current.requestedNext}
              onChange={(event) => void app.patchLesson(current.id, { requestedNext: event.target.value })}
            />
          </label>
          {!archive ? (
            <PrimaryButton className="w-full" onClick={() => go('/lessons')}>Past lessons</PrimaryButton>
          ) : null}
        </article>
      ) : null}
      {!archive && !current ? <p>Today's lesson shows up after you open Home.</p> : null}
    </div>
  )
}
