import { useState } from 'react'
import { DIETS, defaultCapFor, type DietId } from '../data/diets'
import { eatingStyleName, groupsFor, type EatingStyleBase, type EatingStyleId, type FoodGroupMap } from '../data/eatingStyle'
import { EatingStyleEditor } from '../components/EatingStyleEditor'
import { NetCarbGoal } from '../components/NetCarbGoal'
import { ACTIVITY_FACTORS } from '../lib/budget'
import { cmToFeetIn, feetInToCm, kgToLb, lbToKg } from '../lib/format'
import { todayKey } from '../lib/dates'
import type { ActivityLevel, Profile, Sex, Units } from '../types'
import { Disclaimer, GhostButton, PrimaryButton, Section, Stepper } from '../components/ui'
import { useApp } from '../state/store'

const LEVELS: { id: ActivityLevel; title: string; body: string }[] = [
  { id: 'sedentary', title: 'Sedentary', body: 'Desk most of the day. Little planned walking.' },
  { id: 'light', title: 'Light', body: 'On your feet some, or easy walks.' },
  { id: 'moderate', title: 'Moderate', body: 'Exercise or a physical job most days.' },
  { id: 'very', title: 'Very active', body: 'Hard training or a hard physical job. If you log those workouts here, pick a lower level so they are not counted twice.' },
]

export function Onboarding() {
  const app = useApp()
  const [step, setStep] = useState(0)
  const [sex, setSex] = useState<Sex | null>(null)
  const [age, setAge] = useState(35)
  const [units, setUnits] = useState<Units>('lb')
  const [heightCm, setHeightCm] = useState(170)
  const [weightKg, setWeightKg] = useState(lbToKg(180))
  const [goalKg, setGoalKg] = useState(lbToKg(165))
  const [activity, setActivity] = useState<ActivityLevel | null>(null)
  const [cap, setCap] = useState(defaultCapFor('keto') ?? 20)
  const [diet, setDiet] = useState<DietId>('keto')
  const [eatingStyle, setEatingStyle] = useState<EatingStyleId>('omnivore')
  const [eatingStyleBase, setEatingStyleBase] = useState<EatingStyleBase>('omnivore')
  const [foodGroups, setFoodGroups] = useState<FoodGroupMap>(groupsFor('omnivore'))
  const [saving, setSaving] = useState(false)
  const feet = cmToFeetIn(heightCm)

  async function finish(notifications: boolean) {
    if (!sex || !activity) return
    setSaving(true)
    const profile: Profile = {
      sex,
      age,
      heightCm,
      weightKg,
      goalWeightKg: goalKg,
      units,
      activity,
      diet,
      eatingStyle,
      eatingStyleBase,
      foodGroups,
      netCarbCap: cap,
      customProteinG: 120,
      customCarbG: 200,
      customFatG: 0,
      customFiberG: 28,
      customSodiumMg: 2300,
      customKcal: 0,
      startedAt: todayKey(),
    }
    await app.finishOnboarding(profile, notifications)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col px-5 py-6">
      <div className="text-sm font-bold uppercase tracking-wide text-muted">Step {step + 1} of 7</div>
      <div className="mt-6 flex-1">
        {step === 0 ? (
          <div className="space-y-4">
            <h1 className="text-4xl font-bold leading-tight">One budget for the day.</h1>
            <p className="text-lg leading-relaxed">WellBean tracks the way you eat. Keto is the starting preset. You can switch. Type what you ate. The rings, the meals, and the weekly check use the same numbers. Everything stays on this device.</p>
            <Disclaimer />
          </div>
        ) : null}
        {step === 1 ? (
          <div className="space-y-4">
            <h1 className="text-4xl font-bold">Which equation?</h1>
            <p className="text-lg text-muted">The calorie formula has a female version and a male version. Pick the one that matches your physiology. You can change it later.</p>
            <div className="grid grid-cols-2 gap-3">
              {(['female', 'male'] as const).map((option) => (
                <button key={option} type="button" className={`min-h-24 rounded-3xl text-2xl font-bold capitalize ${sex === option ? 'bg-action text-on-action' : 'bg-card'}`} onClick={() => setSex(option)}>
                  {option}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="space-y-4">
            <h1 className="text-4xl font-bold">Age</h1>
            <Stepper label="Years" value={age} min={18} max={90} step={1} onChange={setAge} />
            <p className="text-muted">This app is for adults. The formula is not built for anyone under 18.</p>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="space-y-5">
            <h1 className="text-4xl font-bold">Body size</h1>
            <div className="grid grid-cols-2 gap-3">
              {(['lb', 'kg'] as const).map((option) => (
                <button key={option} type="button" className={`min-h-14 rounded-2xl text-lg font-bold ${units === option ? 'bg-action text-on-action' : 'bg-card'}`} onClick={() => setUnits(option)}>
                  {option === 'lb' ? 'Pounds' : 'Kilograms'}
                </button>
              ))}
            </div>
            {units === 'kg' ? (
              <Stepper label="Height" value={Math.round(heightCm)} min={140} max={210} step={1} suffix="cm" onChange={setHeightCm} />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Stepper label="Feet" value={feet.feet} min={4} max={7} step={1} onChange={(value) => setHeightCm(feetInToCm(value, feet.inches))} />
                <Stepper label="Inches" value={feet.inches} min={0} max={11} step={1} onChange={(value) => setHeightCm(feetInToCm(feet.feet, value))} />
              </div>
            )}
            <Stepper label="Weight" value={units === 'lb' ? Math.round(kgToLb(weightKg) * 2) / 2 : Math.round(weightKg * 10) / 10} min={units === 'lb' ? 90 : 40} max={units === 'lb' ? 450 : 200} step={units === 'lb' ? 0.5 : 0.1} suffix={units} onChange={(value) => setWeightKg(units === 'lb' ? lbToKg(value) : value)} />
            <Stepper label="Goal weight" value={units === 'lb' ? Math.round(kgToLb(goalKg) * 2) / 2 : Math.round(goalKg * 10) / 10} min={units === 'lb' ? 90 : 40} max={units === 'lb' ? 450 : 200} step={units === 'lb' ? 0.5 : 0.1} suffix={units} onChange={(value) => setGoalKg(units === 'lb' ? lbToKg(value) : value)} />
          </div>
        ) : null}
        {step === 4 ? (
          <div className="space-y-3">
            <h1 className="text-4xl font-bold">A typical day</h1>
            {LEVELS.map((level) => (
              <button key={level.id} type="button" className={`block w-full rounded-3xl px-4 py-4 text-left ${activity === level.id ? 'bg-action text-on-action' : 'bg-card'}`} onClick={() => setActivity(level.id)}>
                <div className="text-xl font-bold">{level.title}</div>
                <div className={`mt-1 text-sm ${activity === level.id ? 'text-on-action' : 'text-muted'}`}>{level.body}</div>
              </button>
            ))}
            <p className="text-sm text-muted">These multiply maintenance by {activity ? ACTIVITY_FACTORS[activity] : '1.2 to 1.725'}.</p>
          </div>
        ) : null}
        {step === 5 ? (
          <div className="space-y-3">
            <h1 className="text-4xl font-bold">Diet preset</h1>
            {DIETS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`block w-full rounded-3xl px-4 py-3 text-left ${diet === item.id ? 'bg-action text-on-action' : 'bg-card'}`}
                onClick={() => {
                  setDiet(item.id)
                  const nextCap = defaultCapFor(item.id)
                  if (nextCap != null) setCap(nextCap)
                }}
              >
                <div className="text-xl font-bold">{item.name}</div>
                <div className={`text-sm ${diet === item.id ? 'text-on-action' : 'text-muted'}`}>{item.blurb}</div>
              </button>
            ))}
            <Section title={`Eating style · ${eatingStyleName(eatingStyle)}`}>
              <EatingStyleEditor
                style={eatingStyle}
                base={eatingStyleBase}
                groups={foodGroups}
                onChange={(next) => {
                  setEatingStyle(next.eatingStyle)
                  setEatingStyleBase(next.eatingStyleBase)
                  setFoodGroups(next.foodGroups)
                }}
              />
            </Section>
            {diet === 'keto' || diet === 'low-carb' ? <NetCarbGoal diet={diet} value={cap} onChange={setCap} /> : null}
          </div>
        ) : null}
        {step === 6 ? (
          <div className="space-y-4">
            <h1 className="text-4xl font-bold">A few reminders</h1>
            <p className="text-lg">Optional, and quiet by default: a morning weigh-in, one midday log, electrolytes, and the daily lesson. Nothing between 9pm and 7am.</p>
            <PrimaryButton disabled={saving || !sex || !activity} onClick={() => void enableAndFinish()}>
              Turn on reminders
            </PrimaryButton>
            <GhostButton className="w-full" disabled={saving} onClick={() => void finish(false)}>
              Not now
            </GhostButton>
          </div>
        ) : null}
      </div>
      {step < 6 ? (
        <div className="mt-6 flex gap-3">
          {step > 0 ? (
            <GhostButton className="flex-1" onClick={() => setStep((value) => value - 1)}>
              Back
            </GhostButton>
          ) : null}
          <PrimaryButton className="flex-1" disabled={!canNext()} onClick={() => setStep((value) => value + 1)}>
            Next
          </PrimaryButton>
        </div>
      ) : null}
    </div>
  )

  function canNext() {
    if (step === 1) return sex != null
    if (step === 4) return activity != null
    return true
  }

  async function enableAndFinish() {
    let granted = false
    if ('Notification' in window) {
      const result = await Notification.requestPermission()
      granted = result === 'granted'
    }
    await finish(granted)
  }
}
