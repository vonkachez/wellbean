export const DEFAULT_GROK_MODEL = 'grok-4.7'
export const XAI_CHAT_URL = 'https://api.x.ai/v1/chat/completions'
export const XAI_MODELS_URL = 'https://api.x.ai/v1/models'

export type ChatTurn = { role: 'system' | 'user' | 'assistant'; content: string }

/** Pasted keys often include a trailing newline or a space. */
export function trimApiKey(value: string): string {
  return value.replace(/\s+/g, '')
}

export function grokKeyWarning(key: string): string | null {
  const trimmed = trimApiKey(key)
  if (!trimmed) return null
  if (!trimmed.startsWith('xai-')) return 'This key does not start with xai-. Copy it again from console.x.ai.'
  return null
}

/** Only the fields the chat-completions docs accept for grok-4.7. */
export function chatRequestBody(input: { model: string; messages: ChatTurn[]; stream: boolean; temperature: number; json?: boolean }): Record<string, unknown> {
  const body: Record<string, unknown> = {
    model: input.model.trim() || DEFAULT_GROK_MODEL,
    messages: input.messages,
    stream: input.stream,
    temperature: input.temperature,
  }
  if (input.json) body.response_format = { type: 'json_object' }
  return body
}

export function explainAiHttpError(status: number, body: string): string {
  let message = ''
  try {
    const json = JSON.parse(body) as { error?: { message?: string } | string; message?: string }
    if (typeof json.error === 'string') message = json.error
    else if (json.error && typeof json.error.message === 'string') message = json.error.message
    else if (typeof json.message === 'string') message = json.message
  } catch {
    message = body.trim().slice(0, 300)
  }
  const detail = message || `HTTP ${status}`
  const lower = detail.toLowerCase()
  let hint = ''
  if (status === 400 && /incorrect api key|invalid api key|api key/.test(lower)) hint = 'Key not accepted. Re-copy it from console.x.ai.'
  else if (status === 403 || /credit|billing|quota/.test(lower)) hint = 'Add credits in console.x.ai → Billing.'
  else if (status === 404 || (status === 400 && /model/.test(lower) && /not found|does not exist|unknown|invalid/.test(lower))) hint = 'Pick another model in Settings.'
  else if (status === 429 || /rate limit/.test(lower)) hint = 'Rate limit. Wait a moment and try again.'
  return hint ? `${detail} ${hint}` : detail
}

export function deltaFromSseData(data: string): string {
  if (!data || data === '[DONE]') return ''
  try {
    const json = JSON.parse(data) as {
      type?: string
      delta?: string
      choices?: { delta?: { content?: string } }[]
    }
    if (json.type === 'response.output_text.delta' && typeof json.delta === 'string') return json.delta
    return json.choices?.[0]?.delta?.content ?? ''
  } catch {
    return ''
  }
}

export function consumeSseChunk(pending: string, chunk: string): { pending: string; deltas: string[] } {
  const combined = pending + chunk
  const lines = combined.split('\n')
  const rest = lines.pop() ?? ''
  const deltas: string[] = []
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) continue
    const bit = deltaFromSseData(trimmed.slice(5).trim())
    if (bit) deltas.push(bit)
  }
  return { pending: rest, deltas }
}

export async function readAiError(response: Response): Promise<string> {
  return explainAiHttpError(response.status, await response.text())
}

export async function postChat(input: {
  url: string
  apiKey: string
  model: string
  messages: ChatTurn[]
  stream: boolean
  temperature: number
  json?: boolean
  timeoutMs?: number
}): Promise<Response> {
  return fetch(input.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${trimApiKey(input.apiKey)}`,
    },
    body: JSON.stringify(chatRequestBody(input)),
    signal: AbortSignal.timeout(input.timeoutMs ?? 40000),
  })
}

export async function listGrokModels(apiKey: string): Promise<string[]> {
  try {
    const response = await fetch(XAI_MODELS_URL, {
      headers: { Authorization: `Bearer ${trimApiKey(apiKey)}` },
      signal: AbortSignal.timeout(15000),
    })
    if (!response.ok) return []
    const data = (await response.json()) as { data?: { id?: string }[] }
    return (data.data ?? []).map((row) => row.id).filter((id): id is string => Boolean(id))
  } catch {
    return []
  }
}

export async function testGrokKey(apiKey: string, model: string): Promise<{ ok: true; model: string } | { ok: false; message: string }> {
  try {
    const response = await postChat({
      url: XAI_CHAT_URL,
      apiKey,
      model: model.trim() || DEFAULT_GROK_MODEL,
      messages: [{ role: 'user', content: 'Reply with OK' }],
      stream: false,
      temperature: 0,
      timeoutMs: 20000,
    })
    if (!response.ok) return { ok: false, message: await readAiError(response) }
    const data = (await response.json()) as { model?: string }
    return { ok: true, model: data.model || model.trim() || DEFAULT_GROK_MODEL }
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : 'Could not reach xAI.' }
  }
}
