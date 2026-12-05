import { useEffect, useState } from 'react'
import { BeanMark } from './BeanMark'
import { GhostButton, PrimaryButton, Sheet } from './ui'
import { useApp } from '../state/store'

type BeforeInstall = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

function isIos(): boolean {
  const ua = navigator.userAgent
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

export function InstallCard() {
  const app = useApp()
  const [prompt, setPrompt] = useState<BeforeInstall | null>(null)
  const [iosOpen, setIosOpen] = useState(false)
  const [installed, setInstalled] = useState(isStandalone())

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setPrompt(event as BeforeInstall)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed || app.settings.installDismissed) return null
  const ios = isIos()
  if (!ios && !prompt) return null

  return (
    <>
      <div className="flex items-center gap-3 rounded-3xl bg-card p-4">
        <BeanMark size={48} />
        <div className="min-w-0 flex-1">
          <div className="text-lg font-bold">Install WellBean</div>
          <p className="text-sm text-muted">{ios ? 'Add it to the Home Screen so it opens like an app and works offline.' : 'Add it to this device. It opens full screen and works offline.'}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <PrimaryButton
          className="flex-1"
          onClick={() => {
            if (prompt) {
              void prompt.prompt().then(() => setPrompt(null))
            } else {
              setIosOpen(true)
            }
          }}
        >
          Install
        </PrimaryButton>
        <GhostButton onClick={() => void app.updateSettings({ installDismissed: true })}>Not now</GhostButton>
      </div>
      <Sheet open={iosOpen} title="Add to Home Screen" onClose={() => setIosOpen(false)}>
        <ol className="list-decimal space-y-2 pl-5 text-lg">
          <li>Tap the Share button in Safari.</li>
          <li>Tap Add to Home Screen.</li>
          <li>Tap Add. WellBean opens from the icon after that.</li>
        </ol>
        <PrimaryButton className="mt-4 w-full" onClick={() => setIosOpen(false)}>Done</PrimaryButton>
      </Sheet>
    </>
  )
}

export function UpdateBanner({ onUpdate }: { onUpdate: () => void }) {
  return (
    <button type="button" className="fixed bottom-[calc(5.2rem+env(safe-area-inset-bottom))] left-1/2 z-40 w-[min(440px,calc(100%-1.5rem))] -translate-x-1/2 rounded-2xl bg-ink px-4 py-3 text-left text-paper" onClick={onUpdate}>
      <span className="font-bold">Update available.</span> Tap to refresh.
    </button>
  )
}
