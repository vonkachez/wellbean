import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import './index.css'
import { App } from './App'
import { markNeedRefresh, setPwaUpdater } from './lib/pwa'

if (import.meta.env.PROD) {
  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      markNeedRefresh()
    },
  })
  setPwaUpdater(update)
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
