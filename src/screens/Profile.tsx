import { useState } from 'react'
import { Settings } from 'lucide-react'
import { DIETS, defaultCapFor, dietRules, type DietId } from '../data/diets'
import { eatingStyleName } from '../data/eatingStyle'
import { EatingStyleEditor } from '../components/EatingStyleEditor'
import { NetCarbGoal } from '../components/NetCarbGoal'
import { bmiOf } from '../lib/budget'
import { cmToFeetIn, feetInToCm, formatHeight, formatWeight, kgToLb, lbToKg } from '../lib/format'
import { todayKey } from '../lib/dates'
import { go } from '../lib/router'
import type { ActivityLevel, Sex } from '../types'
import { Disclaimer, PrimaryButton, Sheet, Stepper } from '../components/ui'
import { useApp } from '../state/store'

const LEVELS: { id: ActivityLevel; label: string }[] = [
  { id: 'sedentary', label: 'Sedentary' },
  { id: 'light', label: 'Light' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'very', label: 'Very active' },
]

export function ProfileScreen() {
  const app = useApp()
  const profile = app.profile
  const budget = app.budgetFor(todayKey())
  const [edit, setEdit] = useState<string | null>(null)
  if (!profile || !budget) return null
  const standalone = window.matchMedia('(display-mode: standalone)').matches

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <h1 id="screen-title" tabIndex={-1} className="text-3xl font-bold">Profile</h1>
        <button type="button" className="min-h-12 min-w-12 rounded-full bg-card" aria-label="Settings" onClick={() => go('/settings')}>
          <Settings className="mx-auto" />
        </button>
      </div>
      <div className="rounded-3xl bg-card p-4">
        <div className="text-5xl font-bold tabular-nums">{budget.target.kcal}</div>
        <p className="text-lg">calories today</p>
        <p className="mt-2 text-lg">
          {budget.target.proteinG} g protein · {budget.target.netCarbG} g net carbs · {budget.target.fatG} g fat
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Formula maintenance is about {budget.tdee} kcal. After the weekly adjustment, about {budget.adjustedTdee}. Mode: {budget.mode}. Exercise today adds {budget.exerciseKcal} kcal, mostly as fat. The rings use {budget.target.kcal}, which is the rounded protein, fat, and net carbs.
        </p>
        {budget.notes.map((note) => (
          <p key={note} className="mt-2 text-sm">{note}</p>
        ))}
      </div>
      <div className="overflow-hidden rounded-3xl bg-card">
        <Row label="Equation" value={profile.sex === 'female' ? 'Female' : 'Male'} onClick={() => setEdit('sex')} />
        <Row label="Age" value={String(profile.age)} onClick={() => setEdit('age')} />
        <Row label="Height" value={formatHeight(profile.heightCm, profile.units)} onClick={() => setEdit('height')} />
        <Row label="Weight" value={formatWeight(profile.weightKg, profile.units)} onClick={() => setEdit('weight')} />
        <Row label="Goal" value={formatWeight(profile.goalWeightKg, profile.units)} onClick={() => setEdit('goal')} />
        <Row label="Units" value={profile.units === 'lb' ? 'Pounds' : 'Kilograms'} onClick={() => setEdit('units')} />
        <Row label="Activity" value={LEVELS.find((level) => level.id === profile.activity)?.label ?? profile.activity} onClick={() => setEdit('activity')} />
        <Row label="Diet" value={dietRules(profile.diet).name} onClick={() => setEdit('diet')} />
        <Row label="Eating style" value={eatingStyleName(profile.eatingStyle)} onClick={() => setEdit('style')} />
        {profile.diet === 'keto' || profile.diet === 'low-carb' ? <Row label="Net carb goal" value={`${profile.netCarbCap} g`} onClick={() => setEdit('carbs')} /> : null}
        {profile.diet === 'custom' ? <Row label="Custom targets" value={`${profile.customProteinG} g protein`} onClick={() => setEdit('custom')} /> : null}
        <Row label="Started" value={profile.startedAt} onClick={() => setEdit('started')} />
      </div>
      <p className="text-sm text-muted">BMI {bmiOf(profile.weightKg, profile.heightCm)}. BMR about {budget.bmr} kcal.</p>
      {!standalone ? <p className="text-sm text-muted">Add this page to your home screen for offline use. In the browser menu, choose Install or Add to Home Screen.</p> : null}
      <Disclaimer />
      <Sheet open={edit != null} title="Edit" onClose={() => setEdit(null)}>
        {edit === 'sex' ? (
          <div className="grid grid-cols-2 gap-3">
            {(['female', 'male'] as Sex[]).map((sex) => (
              <button key={sex} type="button" className={`min-h-20 rounded-2xl text-xl font-bold capitalize ${profile.sex === sex ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => void app.updateProfile({ sex })}>
                {sex}
              </button>
            ))}
          </div>
        ) : null}
        {edit === 'age' ? <Stepper label="Age" value={profile.age} min={18} max={90} step={1} onChange={(age) => void app.updateProfile({ age })} /> : null}
        {edit === 'height' ? <HeightEdit /> : null}
        {edit === 'weight' ? (
          <Stepper label="Weight" value={profile.units === 'lb' ? roundHalf(kgToLb(profile.weightKg)) : roundTenth(profile.weightKg)} min={profile.units === 'lb' ? 80 : 35} max={profile.units === 'lb' ? 450 : 200} step={profile.units === 'lb' ? 0.5 : 0.1} suffix={profile.units} onChange={(value) => void app.updateProfile({ weightKg: profile.units === 'lb' ? lbToKg(value) : value })} />
        ) : null}
        {edit === 'goal' ? (
          <Stepper label="Goal weight" value={profile.units === 'lb' ? roundHalf(kgToLb(profile.goalWeightKg)) : roundTenth(profile.goalWeightKg)} min={profile.units === 'lb' ? 80 : 35} max={profile.units === 'lb' ? 450 : 200} step={profile.units === 'lb' ? 0.5 : 0.1} suffix={profile.units} onChange={(value) => void app.updateProfile({ goalWeightKg: profile.units === 'lb' ? lbToKg(value) : value })} />
        ) : null}
        {edit === 'units' ? (
          <div className="grid grid-cols-2 gap-3">
            {(['lb', 'kg'] as const).map((units) => (
              <button key={units} type="button" className={`min-h-20 rounded-2xl text-xl font-bold ${profile.units === units ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => void app.updateProfile({ units })}>
                {units === 'lb' ? 'Pounds' : 'Kilograms'}
              </button>
            ))}
          </div>
        ) : null}
        {edit === 'activity' ? (
          <div className="space-y-2">
            {LEVELS.map((level) => (
              <button key={level.id} type="button" className={`min-h-14 w-full rounded-2xl text-lg font-bold ${profile.activity === level.id ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => void app.updateProfile({ activity: level.id })}>
                {level.label}
              </button>
            ))}
          </div>
        ) : null}
        {edit === 'diet' ? (
          <div className="space-y-2">
            {DIETS.map((item) => (
              <button key={item.id} type="button" className={`min-h-14 w-full rounded-2xl px-3 text-left font-bold ${profile.diet === item.id ? 'bg-action text-on-action' : 'bg-paper'}`} onClick={() => {
                const patch: { diet: DietId; netCarbCap?: number } = { diet: item.id }
                const nextCap = defaultCapFor(item.id)
                if (nextCap != null) patch.netCarbCap = nextCap
                void app.updateProfile(patch)
              }}>
                {item.name}
              </button>
            ))}
          </div>
        ) : null}
        {edit === 'style' ? (
          <EatingStyleEditor
            style={profile.eatingStyle}
            base={profile.eatingStyleBase}
            groups={profile.foodGroups}
            onChange={(next) => void app.updateProfile(next)}
          />
        ) : null}
        {edit === 'custom' ? (
          <div className="space-y-4">
            <Stepper label="Protein" value={profile.customProteinG} min={50} max={250} step={5} suffix="g" onChange={(customProteinG) => void app.updateProfile({ customProteinG })} />
            <Stepper label="Carbs" value={profile.customCarbG} min={0} max={400} step={5} suffix="g" onChange={(customCarbG) => void app.updateProfile({ customCarbG })} />
            <Stepper label="Fat, 0 fills the rest" value={profile.customFatG} min={0} max={250} step={5} suffix="g" onChange={(customFatG) => void app.updateProfile({ customFatG })} />
          </div>
        ) : null}
        {edit === 'carbs' && (profile.diet === 'keto' || profile.diet === 'low-carb') ? (
          <NetCarbGoal diet={profile.diet} value={profile.netCarbCap} onChange={(netCarbCap) => void app.updateProfile({ netCarbCap })} />
        ) : null}
        {edit === 'started' ? (
          <label className="block font-bold">
            Started
            <input type="date" className="mt-2 min-h-14 w-full rounded-2xl border border-line px-3 text-lg" value={profile.startedAt} onChange={(event) => void app.updateProfile({ startedAt: event.target.value })} />
          </label>
        ) : null}
        <PrimaryButton className="mt-4 w-full" onClick={() => setEdit(null)}>Done</PrimaryButton>
      </Sheet>
    </div>
  )
}

function Row({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" className="flex min-h-14 w-full items-center justify-between border-b border-line px-4 text-left last:border-b-0" onClick={onClick}>
      <span className="text-muted">{label}</span>
      <span className="text-lg font-bold">{value}</span>
    </button>
  )
}

function HeightEdit() {
  const app = useApp()
  const profile = app.profile
  if (!profile) return null
  if (profile.units === 'kg') {
    return <Stepper label="Height" value={Math.round(profile.heightCm)} min={140} max={220} step={1} suffix="cm" onChange={(heightCm) => void app.updateProfile({ heightCm })} />
  }
  const feet = cmToFeetIn(profile.heightCm)
  return (
    <div className="grid grid-cols-2 gap-3">
      <Stepper label="Feet" value={feet.feet} min={4} max={7} step={1} onChange={(value) => void app.updateProfile({ heightCm: feetInToCm(value, feet.inches) })} />
      <Stepper label="Inches" value={feet.inches} min={0} max={11} step={1} onChange={(value) => void app.updateProfile({ heightCm: feetInToCm(feet.feet, value) })} />
    </div>
  )
}

function roundHalf(value: number): number {
  return Math.round(value * 2) / 2
}
function roundTenth(value: number): number {
  return Math.round(value * 10) / 10
}
