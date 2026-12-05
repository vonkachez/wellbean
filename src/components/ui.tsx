import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'

export function PrimaryButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-14 rounded-2xl bg-action px-4 text-lg font-bold text-on-action disabled:opacity-40 ${className}`}
    />
  )
}

export function GhostButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`min-h-12 rounded-2xl border border-line bg-card px-4 text-lg font-bold text-ink ${className}`}
    />
  )
}

export function Sheet({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="pointer-events-auto flex max-h-[100dvh] w-full max-w-[480px] flex-col overflow-hidden rounded-t-3xl bg-card shadow-xl"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)', touchAction: 'manipulation' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 px-5 pt-5">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button type="button" className="min-h-12 min-w-12 rounded-full text-2xl" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
        {footer ? <div className="shrink-0 space-y-3 px-5 pb-5 pt-2">{footer}</div> : null}
      </div>
    </div>
  )
}

export function Stepper({
  label,
  value,
  min,
  max,
  step,
  onChange,
  suffix,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  suffix?: string
}) {
  const digits = step < 1 ? 1 : 0
  const shown = digits ? value.toFixed(digits) : String(Math.round(value))
  return (
    <div>
      <div className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{label}</div>
      <div className="flex items-center gap-3">
        <button type="button" className="min-h-14 min-w-14 rounded-2xl bg-paper text-3xl" aria-label={`Decrease ${label}`} onClick={() => onChange(Math.max(min, roundStep(value - step, step)))}>
          −
        </button>
        <div className="flex-1 text-center text-4xl font-bold tabular-nums">
          {shown}
          {suffix ? <span className="ml-1 text-xl text-muted">{suffix}</span> : null}
        </div>
        <button type="button" className="min-h-14 min-w-14 rounded-2xl bg-paper text-3xl" aria-label={`Increase ${label}`} onClick={() => onChange(Math.min(max, roundStep(value + step, step)))}>
          +
        </button>
      </div>
    </div>
  )
}

function roundStep(value: number, step: number): number {
  const digits = step < 1 ? 1 : 0
  const p = 10 ** digits
  return Math.round(value * p) / p
}

export function Section({ title, children, defaultOpen = false }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return (
    <details open={defaultOpen} className="rounded-3xl bg-card">
      <summary className="flex min-h-14 cursor-pointer items-center justify-between px-4 text-xl font-bold">
        {title}
        <span aria-hidden className="text-muted">
          ▾
        </span>
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  )
}

export function Markdown({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\n+/)
  return (
    <div className="space-y-3 text-[1.05rem] leading-relaxed">
      {blocks.map((block, index) => {
        if (block.startsWith('### ')) return <h3 key={index} className="pt-2 text-xl font-bold">{block.slice(4)}</h3>
        if (block.split('\n').every((line) => line.startsWith('- '))) {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.split('\n').map((line) => (
                <li key={line}>{inline(line.slice(2))}</li>
              ))}
            </ul>
          )
        }
        return <p key={index}>{inline(block)}</p>
      })}
    </div>
  )
}

function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g)
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>
    const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/)
    if (link) {
      return (
        <a key={index} href={link[2]} className="underline" rel="noreferrer" target="_blank">
          {link[1]}
        </a>
      )
    }
    return <span key={index}>{part}</span>
  })
}

export function Disclaimer() {
  return (
    <p className="text-sm leading-relaxed text-muted">
      Not medical advice. If you take medicine for blood pressure or blood sugar, check with your doctor before a big change in how you eat. Low-carb presets shift water and salt, and those medicines sometimes need a dose change.
    </p>
  )
}
