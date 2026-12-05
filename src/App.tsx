import { useEffect, useState } from 'react'
import { ChartColumn, House, MessageCircle, PenLine, Refrigerator, User } from 'lucide-react'
import { BeanMark } from './components/BeanMark'
import { UpdateBanner } from './components/InstallCard'
import { subscribeRefresh, applyUpdate } from './lib/pwa'
import { WIPE_NOTE_KEY } from './lib/wipe'
import { useCoachRelay } from './lib/useCoachRelay'
import { InputBar } from './components/InputBar'
import { runReminderCheck } from './lib/reminderRunner'
import { go, useRoute } from './lib/router'
import { todayKey } from './lib/dates'
import { StoreProvider, useApp } from './state/store'
import { Home } from './screens/Home'
import { LessonPage } from './screens/LessonPage'
import { LogScreen } from './screens/Log'
import { Onboarding } from './screens/Onboarding'
import { PlanScreen } from './screens/Plan'
import { ProfileScreen } from './screens/Profile'
import { ProgressScreen } from './screens/Progress'
import { ResolveSheet } from './screens/ResolveSheet'
import { SettingsScreen } from './screens/Settings'
import { ChatScreen } from './screens/Chat'

const NAV = [
  { path: '/', label: 'Home', icon: House },
  { path: '/log', label: 'Log', icon: PenLine },
  { path: '/plan', label: 'Plan', icon: Refrigerator },
  { path: '/chat', label: 'Chat', icon: MessageCircle },
  { path: '/progress', label: 'Progress', icon: ChartColumn },
  { path: '/profile', label: 'Profile', icon: User },
]

export function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  )
}

function Shell() {
  const app = useApp()
  const route = useRoute()
  const [logDate, setLogDate] = useState(todayKey())
  const [draft, setDraft] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [updateReady, setUpdateReady] = useState(false)

  useEffect(() => subscribeRefresh(setUpdateReady), [])

  useEffect(() => {
    if (!app.settings.notificationsEnabled || !app.ready) return
    const tick = () => {
      void runReminderCheck(async (title, body, tag) => {
        if (Notification.permission !== 'granted') return
        const reg = await navigator.serviceWorker?.getRegistration()
        const icon = new URL('./icons/icon-192.png', document.baseURI).href
        if (reg) await reg.showNotification(title, { body, tag, icon, data: { url: './' } })
        else new Notification(title, { body, tag })
      })
    }
    tick()
    const id = window.setInterval(tick, 30_000)
    void registerPeriodic()
    return () => window.clearInterval(id)
  }, [app.settings.notificationsEnabled, app.ready])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(id)
  }, [toast])

  const wipeNote = useWipeNote()
  useCoachRelay(app.ready && Boolean(app.profile), app.replyChannel, app.recordSpecialistReply)

  if (!app.ready) {
    return (
      <>
        <div className="grid min-h-dvh place-items-center px-6 text-center">
          <div>
            <BeanMark size={72} className="mx-auto" />
            <div className="mt-3 text-4xl font-bold">WellBean</div>
            <p className="mt-2 text-muted">Opening your day…</p>
          </div>
        </div>
        <WipeNote text={wipeNote} />
      </>
    )
  }
  if (app.error) {
    return (
      <>
        <div className="mx-auto max-w-[480px] p-6 text-lg">{app.error} WellBean needs local storage on this device.</div>
        <WipeNote text={wipeNote} />
      </>
    )
  }
  if (!app.profile) {
    return (
      <>
        <Onboarding />
        <WipeNote text={wipeNote} />
      </>
    )
  }

  const showBar = route === '/' || route.startsWith('/log')
  const activeDate = route.startsWith('/log') ? logDate : todayKey()

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto min-h-dvh max-w-[480px] px-4 pb-[calc(10rem+env(safe-area-inset-bottom))] pt-4">
        <main>
          {route === '/' ? <Home onOpenLesson={() => go('/lesson')} /> : null}
          {route.startsWith('/log') ? <LogScreen date={logDate} onDate={setLogDate} /> : null}
          {route.startsWith('/plan') ? <PlanScreen /> : null}
          {route.startsWith('/chat') ? <ChatScreen /> : null}
          {route.startsWith('/progress') ? <ProgressScreen /> : null}
          {route.startsWith('/profile') ? <ProfileScreen /> : null}
          {route.startsWith('/settings') ? <SettingsScreen /> : null}
          {route.startsWith('/lesson') && !route.startsWith('/lessons') ? <LessonPage /> : null}
          {route.startsWith('/lessons') ? <LessonPage archive /> : null}
        </main>
      </div>
      {showBar ? <InputBar onSubmit={setDraft} /> : null}
      <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 justify-between border-t border-line bg-card px-1 pb-[env(safe-area-inset-bottom)]" aria-label="Primary">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = item.path === '/' ? route === '/' : route.startsWith(item.path)
          return (
            <button key={item.path} type="button" className={`flex min-h-16 flex-1 flex-col items-center justify-center text-xs font-bold ${active ? 'text-carb' : 'text-muted'}`} aria-current={active ? 'page' : undefined} onClick={() => go(item.path)}>
              <Icon size={22} />
              {item.label}
            </button>
          )
        })}
      </nav>
      {updateReady ? <UpdateBanner onUpdate={() => void applyUpdate()} /> : null}
      {toast ? <div className="fixed bottom-36 left-1/2 z-40 w-[min(440px,calc(100%-2rem))] -translate-x-1/2 rounded-2xl bg-ink px-4 py-3 text-paper">{toast}</div> : null}
      <WipeNote text={wipeNote} />
      {draft ? <ResolveSheet text={draft} date={activeDate} onClose={() => setDraft(null)} onDone={setToast} /> : null}
    </div>
  )
}

function useWipeNote(): string {
  const [note, setNote] = useState('')
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(WIPE_NOTE_KEY)
      if (!stored) return
      sessionStorage.removeItem(WIPE_NOTE_KEY)
      setNote(stored)
    } catch {
      // Private mode can block session storage. The wipe already reloaded.
    }
  }, [])
  return note
}

function WipeNote({ text }: { text: string }) {
  if (!text) return null
  return (
    <div role="status" className="fixed left-1/2 top-[max(0.75rem,env(safe-area-inset-top))] z-[90] w-[min(440px,calc(100%-1.5rem))] -translate-x-1/2 rounded-2xl bg-ink px-4 py-3 text-paper">
      {text}
    </div>
  )
}

async function registerPeriodic() {
  const reg = await navigator.serviceWorker?.ready
  const periodic = reg as (ServiceWorkerRegistration & { periodicSync?: { register: (tag: string, options: { minInterval: number }) => Promise<void> } }) | undefined
  if (!periodic?.periodicSync) return
  try {
    await periodic.periodicSync.register('wellbean-reminders', { minInterval: 60 * 60 * 1000 })
  } catch {
    // Permission is optional. Local checks still run while the app is open.
  }
}
