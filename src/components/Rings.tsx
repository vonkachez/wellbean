import type { ReactNode } from 'react'
import type { MacroKey } from '../data/diets'
import type { Targets } from '../lib/budget'
import { netOf, type Nutrients } from '../lib/nutrients'
import { fmtNum } from '../lib/format'

const RING_META: Record<MacroKey, { label: string; noun: string; color: string }> = {
  netCarbs: { label: 'Net carbs', noun: 'g net', color: 'var(--carb)' },
  carbs: { label: 'Carbs', noun: 'g carbs', color: 'var(--carb)' },
  protein: { label: 'Protein', noun: 'g', color: 'var(--protein)' },
  fat: { label: 'Fat', noun: 'g', color: 'var(--fat)' },
  kcal: { label: 'Calories', noun: '', color: 'var(--kcal)' },
  fiber: { label: 'Fiber', noun: 'g', color: 'var(--protein)' },
}

function measure(key: MacroKey, consumed: Nutrients, target: Targets): { eaten: number; goal: number } {
  if (key === 'netCarbs') return { eaten: netOf(consumed), goal: target.netCarbG }
  if (key === 'carbs') return { eaten: consumed.carbs, goal: target.carbG }
  if (key === 'protein') return { eaten: consumed.protein, goal: target.proteinG }
  if (key === 'fat') return { eaten: consumed.fat, goal: target.fatG }
  if (key === 'fiber') return { eaten: consumed.fiber, goal: target.fiberG }
  return { eaten: consumed.kcal, goal: target.kcal }
}

function Ring({
  size,
  stroke,
  progress,
  color,
  label,
  children,
}: {
  size: number
  stroke: number
  progress: number
  color: string
  label: string
  children: ReactNode
}) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const pct = Math.max(0, Math.min(1, progress))
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">{children}</div>
    </div>
  )
}

export function MacroRings({ consumed, target }: { consumed: Nutrients; target: Targets }) {
  const hero = measure(target.hero, consumed, target)
  const heroMeta = RING_META[target.hero]
  const heroLeft = hero.goal - hero.eaten
  const heroOver = heroLeft < 0
  return (
    <div className="rounded-3xl bg-card px-3 py-5">
      <div className="flex justify-center">
        <Ring
          size={220}
          stroke={16}
          progress={hero.goal <= 0 ? 0 : hero.eaten / hero.goal}
          color={heroOver ? 'var(--over)' : heroMeta.color}
          label={heroOver ? `${fmtNum(Math.abs(heroLeft))} ${heroMeta.label} over` : `${fmtNum(heroLeft)} ${heroMeta.label} left`}
        >
          <div className={`text-6xl font-bold leading-none tabular-nums ${heroOver ? 'text-over' : ''}`} style={heroOver ? undefined : { color: heroMeta.color }}>{fmtNum(Math.abs(heroLeft))}</div>
          <div className="mt-1 text-sm font-bold uppercase tracking-wide text-muted">{heroOver ? `${heroMeta.noun || heroMeta.label} over` : `${heroMeta.noun || ''} left`.trim()}</div>
        </Ring>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {target.rings.map((key) => {
          const row = measure(key, consumed, target)
          const meta = RING_META[key]
          return <Small key={key} label={meta.label} left={row.goal - row.eaten} eaten={row.eaten} goal={row.goal} color={meta.color} />
        })}
      </div>
    </div>
  )
}

function Small({ label, left, eaten, goal, color }: { label: string; left: number; eaten: number; goal: number; color: string }) {
  const over = left < 0
  return (
    <div className="flex flex-col items-center">
      <Ring size={96} stroke={8} progress={goal <= 0 ? 0 : eaten / goal} color={over ? 'var(--over)' : color} label={`${label} ${fmtNum(Math.abs(left))} ${over ? 'over' : 'left'}`}>
        <div className="text-xl font-bold tabular-nums">{fmtNum(Math.abs(left))}</div>
      </Ring>
      <div className="mt-1 text-center text-sm font-bold text-muted">
        {label}
        <div>{over ? 'over' : 'left'}</div>
      </div>
    </div>
  )
}

export function MiniBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max))
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span className="font-bold">{label}</span>
        <span className="tabular-nums text-muted">
          {Math.round(value)} / {Math.round(max)}
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-paper">
        <div className="h-full rounded-full" style={{ width: `${pct * 100}%`, background: color }} />
      </div>
    </div>
  )
}
