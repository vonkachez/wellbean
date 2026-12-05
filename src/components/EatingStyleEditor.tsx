import { useState } from 'react'
import {
  EATING_STYLES,
  FOOD_GROUPS,
  activeGroups,
  eatingStyleSummary,
  groupsFor,
  type EatingStyleBase,
  type EatingStyleId,
  type FoodGroupId,
  type FoodGroupMap,
} from '../data/eatingStyle'

export function EatingStyleEditor({
  style,
  base,
  groups,
  onChange,
}: {
  style: EatingStyleId
  base: EatingStyleBase
  groups: FoodGroupMap
  onChange: (next: { eatingStyle: EatingStyleId; eatingStyleBase: EatingStyleBase; foodGroups: FoodGroupMap }) => void
}) {
  const [draft, setDraft] = useState({ style, base, groups })
  const active = activeGroups({ eatingStyle: draft.style, eatingStyleBase: draft.base, foodGroups: draft.groups })
  const summary = eatingStyleSummary({ eatingStyle: draft.style, eatingStyleBase: draft.base, foodGroups: active })

  function commit(next: { eatingStyle: EatingStyleId; eatingStyleBase: EatingStyleBase; foodGroups: FoodGroupMap }) {
    setDraft({ style: next.eatingStyle, base: next.eatingStyleBase, groups: next.foodGroups })
    onChange(next)
  }

  function chooseStyle(id: EatingStyleId) {
    if (id === 'custom') {
      const nextBase: EatingStyleBase = draft.style === 'custom' ? draft.base : draft.style
      commit({
        eatingStyle: 'custom',
        eatingStyleBase: nextBase,
        foodGroups: draft.style === 'custom' ? active : groupsFor(nextBase),
      })
      return
    }
    commit({ eatingStyle: id, eatingStyleBase: id, foodGroups: groupsFor(id) })
  }

  function chooseBase(nextBase: EatingStyleBase) {
    commit({ eatingStyle: 'custom', eatingStyleBase: nextBase, foodGroups: groupsFor(nextBase) })
  }

  function toggle(group: FoodGroupId) {
    commit({
      eatingStyle: 'custom',
      eatingStyleBase: draft.style === 'custom' ? draft.base : draft.style,
      foodGroups: { ...active, [group]: !active[group] },
    })
  }

  return (
    <div className="space-y-4">
      <p className="text-sm leading-relaxed text-muted">
        This stacks with the diet preset. Keto can also be pescatarian. Tap a style, then turn foods on or off if you need an exception.
      </p>
      <div className="space-y-2">
        {EATING_STYLES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={draft.style === item.id}
            className={`min-h-14 w-full rounded-2xl px-3 py-2 text-left ${draft.style === item.id ? 'bg-action text-on-action' : 'bg-paper'}`}
            onClick={() => chooseStyle(item.id)}
          >
            <span className="block text-lg font-bold">{item.name}</span>
            <span className={`block text-sm ${draft.style === item.id ? 'text-on-action' : 'text-muted'}`}>{item.blurb}</span>
          </button>
        ))}
      </div>
      {draft.style === 'custom' ? (
        <div className="space-y-2">
          <h3 className="text-lg font-bold">Started from</h3>
          <p className="text-sm text-muted">Picking a base again resets the switches below.</p>
          <div className="flex flex-wrap gap-2">
            {EATING_STYLES.filter((item) => item.id !== 'custom').map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={draft.base === item.id}
                className={`min-h-12 rounded-2xl px-3 text-sm font-bold ${draft.base === item.id ? 'bg-action text-on-action' : 'bg-paper'}`}
                onClick={() => chooseBase(item.id as EatingStyleBase)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div className="space-y-2">
        <h3 className="text-lg font-bold">Foods you eat</h3>
        <p className="text-sm text-muted">On means that food can show up in meal ideas. Turning a switch changes the style to Custom and keeps the rest.</p>
        {FOOD_GROUPS.map((group) => {
          const on = active[group.id]
          return (
            <button
              key={group.id}
              type="button"
              aria-pressed={on}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl bg-paper px-3 text-left"
              onClick={() => toggle(group.id)}
            >
              <span>
                <span className="block font-bold">{group.label}</span>
                <span className="block text-sm text-muted">{group.detail}</span>
              </span>
              <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${on ? 'bg-action text-on-action' : 'bg-card text-muted'}`}>
                {on ? 'On' : 'Off'}
              </span>
            </button>
          )
        })}
      </div>
      <p className="text-sm leading-relaxed">{summary}</p>
    </div>
  )
}
