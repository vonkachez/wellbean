import type { Envelope } from '../types'
import { signBody } from './sign'

export { signBody }

export type WebhookAuth = 'hmac' | 'bearer'

export type Delivery = {
  ok: boolean
  /** cors: the browser could read the response. opaque: sent with no-cors, status unknown. */
  delivery: 'verified' | 'unverified' | 'failed'
  status?: number
  error?: string
}

export function makeEnvelope(type: Envelope['type'], payload: unknown): Envelope {
  return {
    type,
    schema_version: '1.0',
    id: crypto.randomUUID(),
    sent_at: new Date().toISOString(),
    app: 'wellbean',
    payload,
  }
}

/** no-cors cannot send auth headers, so the signature travels inside the body. */
export function opaqueBody(envelope: Envelope, signature: string): string {
  return JSON.stringify({ payload: envelope, signature })
}

export async function postEvent(
  url: string,
  secret: string,
  auth: WebhookAuth,
  envelope: Envelope,
): Promise<Delivery> {
  const body = JSON.stringify(envelope)
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const trimmed = secret.trim()
  let signature = ''
  if (trimmed && auth === 'hmac') {
    signature = await signBody(trimmed, body)
    headers['X-Hub-Signature-256'] = signature
  } else if (trimmed && auth === 'bearer') {
    headers.Authorization = `Bearer ${trimmed}`
    signature = await signBody(trimmed, body)
  }
  try {
    const response = await fetch(url, { method: 'POST', headers, body })
    if (!response.ok) return { ok: false, delivery: 'failed', status: response.status, error: `HTTP ${response.status}` }
    return { ok: true, delivery: 'verified', status: response.status }
  } catch (error) {
    const opaque = opaqueBody(envelope, signature)
    try {
      await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: opaque })
      return { ok: true, delivery: 'unverified' }
    } catch (fallbackError) {
      return {
        ok: false,
        delivery: 'failed',
        error: fallbackError instanceof Error ? fallbackError.message : error instanceof Error ? error.message : 'Network error',
      }
    }
  }
}

export function deliveryLabel(delivery: Delivery): string {
  if (delivery.delivery === 'verified') return 'Sent.'
  if (delivery.delivery === 'unverified') return 'Delivered (unverified).'
  return `Saved on this device. Send failed (${delivery.error ?? 'network'}). It will retry.`
}
