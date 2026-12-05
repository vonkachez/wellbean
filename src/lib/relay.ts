import { defaultEatingChoice, eatingStyleContext, type EatingStyleContext } from '../data/eatingStyle'

export const NTFY_SERVER = 'https://ntfy.sh'
export const REPLY_ENC = 'AES-256-GCM' as const

export type ReplyChannel = {
  topic: string
  key_b64: string
  createdAt: string
  pairedAt: string | null
  lastNtfyId: string | null
}

export type ReplyDescriptor = {
  relay: 'ntfy'
  server: typeof NTFY_SERVER
  topic: string
  key_b64: string
  enc: typeof REPLY_ENC
}

export type CoachNumbers = {
  calories: number
  protein_g: number
  fat_g: number
  net_carb_g: number
}

export type CoachContext = {
  profile_summary: string
  diet: string
  today: {
    budget: CoachNumbers
    remaining: CoachNumbers
  }
  last_meals: { date: string; name: string }[]
  eating_style: string
  eating_style_name: string
  eating_style_base: string
  eating_style_summary: string
  food_groups: Record<string, boolean>
  allowed_food_groups: string[]
  excluded_food_groups: string[]
}

export type ChatEventPayload = {
  type: 'chat_message' | 'app_change_request'
  message_id: string
  text: string
  sent_at: string
  context: CoachContext
  reply: ReplyDescriptor
}

export type PairPayload = {
  type: 'pair'
  reply: ReplyDescriptor
}

export type ChatReply = {
  type: 'chat_reply'
  in_reply_to: string
  text: string
  ts: string
}

export type NtfyNote = {
  id: string
  message: string
  event?: string
}

export function bytesToB64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

export function b64ToBytes(value: string): Uint8Array {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}

export async function createReplyChannel(now = new Date().toISOString()): Promise<ReplyChannel> {
  const topicBytes = crypto.getRandomValues(new Uint8Array(16))
  const topic = `wellbean-${[...topicBytes].map((byte) => byte.toString(16).padStart(2, '0')).join('')}`
  const key = crypto.getRandomValues(new Uint8Array(32))
  return { topic, key_b64: bytesToB64(key), createdAt: now, pairedAt: null, lastNtfyId: null }
}

export function replyDescriptor(channel: Pick<ReplyChannel, 'topic' | 'key_b64'>): ReplyDescriptor {
  return { relay: 'ntfy', server: NTFY_SERVER, topic: channel.topic, key_b64: channel.key_b64, enc: REPLY_ENC }
}

export function coachContext(input: {
  profileSummary: string
  diet: string
  budget: CoachNumbers | null
  remaining: CoachNumbers | null
  lastMeals: { date: string; name: string }[]
  eating?: EatingStyleContext
}): CoachContext {
  const empty = { calories: 0, protein_g: 0, fat_g: 0, net_carb_g: 0 }
  const eating = input.eating ?? eatingStyleContext(defaultEatingChoice())
  return {
    profile_summary: input.profileSummary,
    diet: input.diet,
    today: { budget: input.budget ?? empty, remaining: input.remaining ?? empty },
    last_meals: input.lastMeals.slice(-3),
    eating_style: eating.eating_style,
    eating_style_name: eating.eating_style_name,
    eating_style_base: eating.eating_style_base,
    eating_style_summary: eating.eating_style_summary,
    food_groups: eating.food_groups,
    allowed_food_groups: eating.allowed_food_groups,
    excluded_food_groups: eating.excluded_food_groups,
  }
}

export function chatEventPayload(input: {
  type: 'chat_message' | 'app_change_request'
  messageId: string
  text: string
  sentAt: string
  context: CoachContext
  channel: Pick<ReplyChannel, 'topic' | 'key_b64'>
}): ChatEventPayload {
  return {
    type: input.type,
    message_id: input.messageId,
    text: input.text,
    sent_at: input.sentAt,
    context: input.context,
    reply: replyDescriptor(input.channel),
  }
}

export function pairPayload(channel: Pick<ReplyChannel, 'topic' | 'key_b64'>): PairPayload {
  return { type: 'pair', reply: replyDescriptor(channel) }
}

function exactBytes(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength)
  new Uint8Array(copy).set(bytes)
  return copy
}

async function aesKey(keyB64: string, usages: KeyUsage[]): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', exactBytes(b64ToBytes(keyB64)), { name: 'AES-GCM' }, false, usages)
}

/** base64(iv[12] || ciphertext || tag). WebCrypto appends the 16-byte tag. */
export async function encryptPacked(keyB64: string, json: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await aesKey(keyB64, ['encrypt'])
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: exactBytes(iv) }, key, exactBytes(new TextEncoder().encode(JSON.stringify(json)))))
  const packed = new Uint8Array(iv.length + cipher.length)
  packed.set(iv, 0)
  packed.set(cipher, iv.length)
  return bytesToB64(packed)
}

export async function decryptReply(keyB64: string, packedB64: string): Promise<ChatReply | null> {
  try {
    const packed = b64ToBytes(packedB64)
    if (packed.length < 12 + 16) return null
    const iv = packed.slice(0, 12)
    const cipher = packed.slice(12)
    const key = await aesKey(keyB64, ['decrypt'])
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: exactBytes(iv) }, key, exactBytes(cipher))
    const json = JSON.parse(new TextDecoder().decode(plain)) as Partial<ChatReply>
    if (json.type !== 'chat_reply' || typeof json.text !== 'string') return null
    return {
      type: 'chat_reply',
      in_reply_to: typeof json.in_reply_to === 'string' ? json.in_reply_to : '',
      text: json.text,
      ts: typeof json.ts === 'string' ? json.ts : '',
    }
  } catch {
    return null
  }
}

export function parseNtfyLines(body: string): NtfyNote[] {
  const notes: NtfyNote[] = []
  for (const line of body.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const row = JSON.parse(trimmed) as { id?: string; message?: string; event?: string }
      if (!row.id || !row.message) continue
      if (row.event && row.event !== 'message') continue
      notes.push({ id: row.id, message: row.message, event: row.event })
    } catch {
      // A partial line is ignored. The next poll can try again.
    }
  }
  return notes
}

export function ntfyPollUrl(topic: string, since: string): string {
  return `${NTFY_SERVER}/${encodeURIComponent(topic)}/json?poll=1&since=${encodeURIComponent(since)}`
}

export function ntfySseUrl(topic: string): string {
  return `${NTFY_SERVER}/${encodeURIComponent(topic)}/sse`
}

export function catchUpSince(lastNtfyId: string | null): string {
  return lastNtfyId || '12h'
}

export function roundMacro(value: number): number {
  return Math.max(0, Math.round(value))
}
