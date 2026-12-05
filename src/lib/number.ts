export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n))
}

export function roundTo(n: number, digits = 0): number {
  const p = 10 ** digits
  return Math.round(n * p) / p
}

export function uid(): string {
  return crypto.randomUUID()
}
