import { NET_CARB_GOAL_HELP, NET_CARB_GOAL_LABEL, netCarbSliderRange, rangeTickLeft, type NetCapDiet } from '../lib/netCarbGoal'

export function NetCarbGoal({ diet, value, onChange }: { diet: NetCapDiet; value: number; onChange: (value: number) => void }) {
  const { min, max, recommended } = netCarbSliderRange(diet)
  return (
    <div>
      <div className="text-sm font-bold">{NET_CARB_GOAL_LABEL}</div>
      <div className="mt-1 text-4xl font-bold tabular-nums" aria-live="polite">
        {value} g
      </div>
      <div className="relative mt-8">
        {recommended != null ? (
          <div className="pointer-events-none absolute -top-7 flex -translate-x-1/2 flex-col items-center" style={{ left: rangeTickLeft(min, max, recommended) }}>
            <span className="text-[11px] font-bold uppercase tracking-wide text-muted">Recommended</span>
            <span className="mt-0.5 h-2 w-px bg-ink" />
          </div>
        ) : null}
        <input
          className="w-full accent-action"
          type="range"
          min={min}
          max={max}
          step={1}
          value={value}
          aria-label={NET_CARB_GOAL_LABEL}
          aria-valuetext={`${value} grams${recommended != null ? `, recommended ${recommended} grams` : ''}`}
          onChange={(event) => onChange(Number(event.target.value))}
        />
      </div>
      <p className="mt-2 text-sm leading-relaxed text-muted">{NET_CARB_GOAL_HELP}</p>
    </div>
  )
}
