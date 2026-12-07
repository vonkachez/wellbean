import { useMemo, useState } from 'react'
import { addDays, formatShort, todayKey } from '../lib/dates'
import { formatWeight, kgToLb, lbToKg } from '../lib/format'
import { GhostButton, PrimaryButton, Section, Sheet, Stepper } from '../components/ui'
import { useApp } from '../state/store'
import { go } from '../lib/router'

const SYMPTOMS = ['Headache', 'Fatigue', 'Cramps', 'Nausea', 'Brain fog', 'Irritability']
const MOODS = ['Rough', 'Low', 'OK', 'Good', 'Sharp']

export function ProgressScreen() {
  const app = useApp()
  const profile = app.profile
  const today = todayKey()
  const review = app.review()
  const trend = app.weightTrend()
  const [weighOpen, setWeighOpen] = useState(false)
  const [measureOpen, setMeasureOpen] = useState(false)
  const [status, setStatus] = useState('')
  const units = profile?.units ?? 'lb'
  const wellness = app.wellnessOn(today)
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)), [today])

  if (!profile) return null
  const shownWeight = units === 'lb' ? Math.round(kgToLb(profile.weightKg) * 2) / 2 : Math.round(profile.weightKg * 10) / 10

  return (
    <div className="space-y-3">
      <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Progress</h1>
      {status ? <p className="rounded-2xl bg-card px-4 py-3">{status}</p> : null}
      <Section title="Weekly review" defaultOpen>
        {!review || !review.ready ? (
          <p>{review?.reason ?? 'Log for a week and weigh in twice.'}</p>
        ) : (
          <div className="space-y-2">
            <p className="text-lg">
              Trend {review.actualDeltaKg != null ? formatWeight(review.actualDeltaKg, units) : '—'} over {review.spanDays} days. The budget predicted {review.predictedDeltaKg != null ? formatWeight(review.predictedDeltaKg, units) : '—'}.
            </p>
            {review.impliedExpenditure != null ? <p>From the logs and the scale, maintenance looks like about {review.impliedExpenditure} kcal. Average logged intake was {review.avgIntake} kcal on {review.loggedDays} days.</p> : null}
            {review.offsetDelta != null && review.offsetDelta !== 0 ? (
              <p>The budget moved {review.offsetDelta > 0 ? 'up' : 'down'} by {Math.abs(review.offsetDelta)} kcal.</p>
            ) : (
              <p>No change to the budget from this check.</p>
            )}
            <ol className="list-decimal space-y-1 pl-5">
              {review.suggestions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            {app.adaptation.lastAppliedAt && app.adaptation.suppressedUntil == null ? (
              <GhostButton onClick={() => void app.undoAdaptation().then(() => setStatus('Last adjustment undone for this week.'))}>Undo last adjustment</GhostButton>
            ) : null}
          </div>
        )}
        {app.settings.coachWebhookUrl ? (
          <button type="button" className="mt-3 min-h-12 font-bold text-carb" onClick={() => void app.sendDailySummary(today).then(setStatus)}>
            Send today to your specialist
          </button>
        ) : null}
      </Section>
      {!app.settings.hidden.weight ? (
        <Section title="Weight" defaultOpen>
          <WeightChart points={trend} units={units} />
          <p className="mt-2 text-sm text-muted">Dots are the scale. The line is the smoothed trend.</p>
          <PrimaryButton className="mt-3 w-full" onClick={() => setWeighOpen(true)}>Add weigh-in</PrimaryButton>
          <ul className="mt-3 space-y-2">
            {[...app.weighIns].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map((row) => (
              <li key={row.id} className="flex items-center justify-between">
                <span>{formatShort(row.date)} · {formatWeight(row.kg, units)}</span>
                <button type="button" className="min-h-10 font-bold text-over" onClick={() => void app.deleteWeighIn(row.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      <Section title="This week">
        <div className="flex h-36 items-end gap-2">
          {days.map((date) => {
            const totals = app.consumed(date)
            const target = app.budgetFor(date)?.target.kcal ?? 1
            const height = Math.max(4, Math.min(100, (totals.kcal / target) * 100))
            return (
              <div key={date} className="flex flex-1 flex-col items-center gap-1">
                <div className="flex h-28 w-full items-end rounded-t-lg bg-paper">
                  <div className="w-full rounded-t-lg bg-carb" style={{ height: `${totals.kcal ? height : 4}%` }} />
                </div>
                <span className="text-xs text-muted">{formatShort(date).split(' ')[1]}</span>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-sm text-muted">Bar height is calories eaten compared with that day's budget.</p>
      </Section>
      {!app.settings.hidden.sleep || !app.settings.hidden.mood || !app.settings.hidden.energy ? (
        <Section title="Sleep, mood, energy">
          <CheckIn />
        </Section>
      ) : null}
      {!app.settings.hidden.symptoms ? (
        <Section title="How you feel">
          <div className="flex flex-wrap gap-2">
            {SYMPTOMS.map((symptom) => {
              const on = wellness.symptoms.includes(symptom)
              return (
                <button key={symptom} type="button" className={`min-h-12 rounded-full px-4 font-bold ${on ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => {
                  const symptoms = on ? wellness.symptoms.filter((item) => item !== symptom) : [...wellness.symptoms, symptom]
                  void app.saveWellness({ ...wellness, symptoms })
                }}>
                  {symptom}
                </button>
              )
            })}
          </div>
        </Section>
      ) : null}
      {!app.settings.hidden.measurements ? (
        <Section title="Measurements">
          <PrimaryButton className="w-full" onClick={() => setMeasureOpen(true)}>Add measurements</PrimaryButton>
          <ul className="mt-3 space-y-2">
            {app.measurements.slice().reverse().slice(0, 6).map((row) => (
              <li key={row.id} className="flex justify-between gap-2">
                <span>{formatShort(row.date)} · waist {row.waistCm ? formatLen(row.waistCm, units) : '—'}</span>
                <button type="button" className="font-bold text-over" onClick={() => void app.deleteMeasurement(row.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {!app.settings.hidden.lessons ? (
        <Section title="Lessons">
          <p>{app.lessons.filter((lesson) => lesson.read).length} read · {app.lessons.filter((lesson) => lesson.favorite).length} favorites</p>
          <GhostButton className="mt-3" onClick={() => go('/lessons')}>Open archive</GhostButton>
        </Section>
      ) : null}
      <Section title="Streaks">
        <p className="text-lg">Current log streak: {app.streak().current} days. Best: {app.streak().best}.</p>
      </Section>
      <Sheet open={weighOpen} title="Weigh-in" onClose={() => setWeighOpen(false)}>
        <Stepper label="Weight" value={shownWeight} min={units === 'lb' ? 80 : 35} max={units === 'lb' ? 450 : 200} step={units === 'lb' ? 0.5 : 0.1} suffix={units} onChange={(value) => void app.setWeight(units === 'lb' ? lbToKg(value) : value, today)} />
        <PrimaryButton className="mt-4 w-full" onClick={() => setWeighOpen(false)}>Done</PrimaryButton>
      </Sheet>
      <Sheet open={measureOpen} title="Measurements" onClose={() => setMeasureOpen(false)}>
        <MeasureForm onClose={() => setMeasureOpen(false)} />
      </Sheet>
    </div>
  )
}

function formatLen(cm: number, units: 'lb' | 'kg'): string {
  if (units === 'kg') return `${Math.round(cm)} cm`
  const inches = cm / 2.54
  return `${Math.round(inches * 10) / 10} in`
}

function WeightChart({ points, units }: { points: { date: string; kg: number; trend: number }[]; units: 'lb' | 'kg' }) {
  if (points.length < 2) return <p className="text-muted">Add another weigh-in to see the trend.</p>
  const w = 320
  const h = 140
  const pad = 12
  const vals = points.flatMap((point) => [point.kg, point.trend])
  const min = Math.min(...vals)
  const max = Math.max(...vals)
  const span = max - min || 1
  const x = (index: number) => pad + (index * (w - pad * 2)) / (points.length - 1)
  const y = (value: number) => h - pad - ((value - min) / span) * (h - pad * 2)
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.trend).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full text-carb" role="img" aria-label={`Weight trend from ${formatWeight(points[0]?.kg ?? 0, units)} to ${formatWeight(points[points.length - 1]?.kg ?? 0, units)}`}>
      <path d={line} fill="none" stroke="currentColor" strokeWidth="3" />
      {points.map((point, index) => (
        <circle key={point.date} cx={x(index)} cy={y(point.kg)} r="4" className="fill-ink" />
      ))}
    </svg>
  )
}

function CheckIn() {
  const app = useApp()
  const today = todayKey()
  const wellness = app.wellnessOn(today)
  const hidden = app.settings.hidden
  return (
    <div className="space-y-3">
      {!hidden.sleep ? (
        <Stepper label="Sleep hours" value={wellness.sleepHours ?? 7} min={0} max={14} step={0.5} onChange={(sleepHours) => void app.saveWellness({ ...wellness, sleepHours })} />
      ) : null}
      {!hidden.mood ? <Scale label="Mood" value={wellness.mood} onChange={(mood) => void app.saveWellness({ ...app.wellnessOn(today), mood })} /> : null}
      {!hidden.energy ? <Scale label="Energy" value={wellness.energy} onChange={(energy) => void app.saveWellness({ ...app.wellnessOn(today), energy })} /> : null}
    </div>
  )
}

function Scale({ label, value, onChange }: { label: string; value?: number; onChange: (value: number) => void }) {
  return (
    <div>
      <div className="mb-1 text-sm font-bold uppercase tracking-wide text-muted">{label}</div>
      <div className="grid grid-cols-5 gap-1">
        {MOODS.map((name, index) => (
          <button key={name} type="button" className={`min-h-12 rounded-xl text-xs font-bold ${value === index + 1 ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => onChange(index + 1)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}

function MeasureForm({ onClose }: { onClose: () => void }) {
  const app = useApp()
  const units = app.profile?.units ?? 'lb'
  const [waist, setWaist] = useState(units === 'lb' ? 34 : 86)
  const [hips, setHips] = useState(units === 'lb' ? 40 : 100)
  const toCm = (value: number) => (units === 'lb' ? value * 2.54 : value)
  return (
    <div className="space-y-4">
      <Stepper label="Waist" value={waist} min={20} max={units === 'lb' ? 80 : 200} step={units === 'lb' ? 0.5 : 1} suffix={units === 'lb' ? 'in' : 'cm'} onChange={setWaist} />
      <Stepper label="Hips" value={hips} min={20} max={units === 'lb' ? 80 : 200} step={units === 'lb' ? 0.5 : 1} suffix={units === 'lb' ? 'in' : 'cm'} onChange={setHips} />
      <PrimaryButton
        className="w-full"
        onClick={() => {
          void app.addMeasurement({ date: todayKey(), waistCm: toCm(waist), hipsCm: toCm(hips) })
          onClose()
        }}
      >
        Save
      </PrimaryButton>
      <p className="text-sm text-muted">Chest and neck can wait. Waist is the one that usually moves.</p>
    </div>
  )
}
