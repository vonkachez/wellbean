import { describe, expect, it } from 'vitest'
import {
  catchUpSince,
  chatEventPayload,
  coachContext,
  createReplyChannel,
  decryptReply,
  encryptPacked,
  ntfyPollUrl,
  pairPayload,
  parseNtfyLines,
  replyDescriptor,
} from './relay'
import { consumeSseChunk, QUICK_AI_SYSTEM } from './ai'
import { eatingStyleContext, groupsFor } from '../data/eatingStyle'

describe('coach relay', () => {
  it('creates a wellbean topic and a 256-bit key', async () => {
    const channel = await createReplyChannel('2026-12-05T02:00:00.000Z')
    expect(channel.topic).toMatch(/^wellbean-[0-9a-f]{32}$/)
    expect(atob(channel.key_b64).length).toBe(32)
    expect(channel.pairedAt).toBeNull()
    expect(replyDescriptor(channel)).toEqual({
      relay: 'ntfy',
      server: 'https://ntfy.sh',
      topic: channel.topic,
      key_b64: channel.key_b64,
      enc: 'AES-256-GCM',
    })
  })

  it('round-trips a chat reply and ignores junk', async () => {
    const channel = await createReplyChannel()
    const packed = await encryptPacked(channel.key_b64, {
      type: 'chat_reply',
      in_reply_to: 'msg-1',
      text: '**Eat** the eggs.',
      ts: '2026-12-05T02:10:00.000Z',
    })
    const reply = await decryptReply(channel.key_b64, packed)
    expect(reply).toEqual({
      type: 'chat_reply',
      in_reply_to: 'msg-1',
      text: '**Eat** the eggs.',
      ts: '2026-12-05T02:10:00.000Z',
    })
    expect(await decryptReply(channel.key_b64, 'bm90LWEgcmVhbC1jaXBoZXI=')).toBeNull()
    expect(await decryptReply(channel.key_b64, '!!!!')).toBeNull()
  })

  it('builds the signed chat_message payload and a pair event', async () => {
    const channel = await createReplyChannel()
    const context = coachContext({
      profileSummary: 'female, 40 years, Keto, net carb goal 20 g',
      diet: 'Keto',
      budget: { calories: 1600, protein_g: 120, fat_g: 110, net_carb_g: 20 },
      remaining: { calories: 900, protein_g: 40, fat_g: 70, net_carb_g: 12 },
      lastMeals: [
        { date: '2026-12-03', name: 'Eggs' },
        { date: '2026-12-04', name: 'Salmon' },
        { date: '2026-12-05', name: 'Steak' },
        { date: '2026-12-05', name: 'Broth' },
      ],
    })
    expect(context.last_meals).toHaveLength(3)
    expect(context.last_meals[2]?.name).toBe('Broth')
    const payload = chatEventPayload({
      type: 'chat_message',
      messageId: '11111111-1111-1111-1111-111111111111',
      text: 'What fits tonight?',
      sentAt: '2026-12-05T02:12:00.000Z',
      context,
      channel,
    })
    expect(payload.type).toBe('chat_message')
    expect(payload.reply.enc).toBe('AES-256-GCM')
    expect(payload.context.diet).toBe('Keto')
    expect(payload.context.profile_summary).toContain('Keto')
    expect(payload.context.eating_style).toBe('omnivore')
    expect(payload.context.excluded_food_groups).toEqual([])
    expect(JSON.stringify(payload)).not.toMatch(/api\.x\.ai|grokApiKey|sk-/)
    const custom = coachContext({
      profileSummary: 'female, 40 years, Keto, net carb goal 20 g',
      diet: 'Keto',
      budget: null,
      remaining: null,
      lastMeals: [],
      eating: eatingStyleContext({
        eatingStyle: 'custom',
        eatingStyleBase: 'pescatarian',
        foodGroups: { ...groupsFor('pescatarian'), eggs: true, butter: true, dairy: true },
      }),
    })
    expect(custom.profile_summary).toBe('female, 40 years, Keto, net carb goal 20 g')
    expect(custom.diet).toBe('Keto')
    expect(custom.eating_style).toBe('custom')
    expect(custom.eating_style_base).toBe('pescatarian')
    expect(custom.allowed_food_groups).toEqual(expect.arrayContaining(['fish', 'eggs', 'butter']))
    expect(custom.excluded_food_groups).toEqual(['red_meat', 'poultry'])
    expect(pairPayload(channel).type).toBe('pair')
    expect(ntfyPollUrl(channel.topic, catchUpSince(null))).toBe(`https://ntfy.sh/${channel.topic}/json?poll=1&since=12h`)
    expect(catchUpSince('abc')).toBe('abc')
  })

  it('reads ntfy poll lines and skips keepalives', () => {
    const notes = parseNtfyLines('{"id":"1","event":"message","message":"YQ=="}\n{"id":"2","event":"keepalive"}\nnot-json\n')
    expect(notes).toEqual([{ id: '1', message: 'YQ==', event: 'message' }])
  })
})

describe('quick AI stream', () => {
  it('uses a neutral prompt and reads SSE deltas', () => {
    expect(QUICK_AI_SYSTEM.toLowerCase()).not.toContain('wellbeing specialist')
    const first = consumeSseChunk('', 'data: {"choices":[{"delta":{"content":"Eat "}}]}\n')
    const second = consumeSseChunk(first.pending, 'data: {"choices":[{"delta":{"content":"eggs."}}]}\n\ndata: [DONE]\n')
    expect([...first.deltas, ...second.deltas].join('')).toBe('Eat eggs.')
  })
})
