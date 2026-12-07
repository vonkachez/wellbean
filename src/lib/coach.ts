import type { CoachAdjustments, CoachMessage, CoachState } from '../types'

export type CoachChatNote = { id: string; role: 'user' | 'assistant'; text: string; createdAt: string }

export async function fetchCoachFeed(url: string): Promise<{ state: CoachState; chat: CoachChatNote[] } | { error: string }> {
  try {
    const response = await fetch(url)
    if (!response.ok) return { error: `Updates returned HTTP ${response.status}` }
    const data = (await response.json()) as {
      messages?: { id?: string; title?: string; body?: string }[]
      adjustments?: CoachAdjustments
      chat_messages?: { id?: string; role?: string; text?: string; created_at?: string }[]
    }
    const messages: CoachMessage[] = Array.isArray(data.messages)
      ? data.messages
          .filter((message) => message && typeof message.body === 'string' && message.body.trim())
          .map((message, index) => ({
            id: message.id || `msg-${index}`,
            title: message.title,
            body: message.body ?? '',
          }))
      : []
    const adjustments = data.adjustments && typeof data.adjustments === 'object' ? data.adjustments : null
    const chat: CoachChatNote[] = Array.isArray(data.chat_messages)
      ? data.chat_messages
          .filter((message) => message && typeof message.text === 'string' && message.id)
          .map((message) => ({
            id: message.id ?? '',
            role: message.role === 'user' ? 'user' : 'assistant',
            text: message.text ?? '',
            createdAt: message.created_at || new Date().toISOString(),
          }))
      : []
    return {
      state: {
        fetchedAt: new Date().toISOString(),
        messages,
        dismissed: [],
        adjustments,
        error: null,
      },
      chat,
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not read specialist updates' }
  }
}
