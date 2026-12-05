import { roundTo } from './number'

export function kgToLb(kg: number): number {
  return kg * 2.2046226218
}

export function lbToKg(lb: number): number {
  return lb / 2.2046226218
}

export function formatWeight(kg: number, units: 'lb' | 'kg', digits = 1): string {
  const n = units === 'lb' ? kgToLb(kg) : kg
  return `${roundTo(n, digits)} ${units}`
}

export function cmToFeetIn(cm: number): { feet: number; inches: number } {
  const total = Math.round(cm / 2.54)
  return { feet: Math.floor(total / 12), inches: total % 12 }
}

export function feetInToCm(feet: number, inches: number): number {
  return (feet * 12 + inches) * 2.54
}

export function formatHeight(cm: number, units: 'lb' | 'kg'): string {
  if (units === 'kg') return `${Math.round(cm)} cm`
  const { feet, inches } = cmToFeetIn(cm)
  return `${feet} ft ${inches} in`
}

export function fmtNum(n: number): string {
  const abs = Math.abs(n)
  if (abs >= 10) return String(Math.round(n))
  const d = roundTo(n, 1)
  return Number.isInteger(d) ? String(d) : d.toFixed(1)
}

export function fmtMg(n: number): string {
  return `${Math.round(n)} mg`
}
