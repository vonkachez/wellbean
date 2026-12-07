import { describe, expect, it } from 'vitest'
import { chatRequestBody, consumeSseChunk, explainAiHttpError, grokKeyWarning, trimApiKey } from './xai'

describe('xAI requests', () => {
  it('sends only the documented chat fields', () => {
    expect(chatRequestBody({
      model: 'grok-4.7',
      messages: [{ role: 'user', content: 'Hello?' }],
      stream: true,
      temperature: 0.4,
    })).toEqual({
      model: 'grok-4.7',
      messages: [{ role: 'user', content: 'Hello?' }],
      stream: true,
      temperature: 0.4,
    })
  })

  it('adds json_object only for structured calls', () => {
    const body = chatRequestBody({
      model: 'grok-4.7',
      messages: [{ role: 'user', content: 'json' }],
      stream: false,
      temperature: 0,
      json: true,
    })
    expect(body.response_format).toEqual({ type: 'json_object' })
    expect(body).not.toHaveProperty('presence_penalty')
    expect(body).not.toHaveProperty('frequency_penalty')
    expect(body).not.toHaveProperty('stop')
    expect(body).not.toHaveProperty('max_tokens')
  })

  it('shows the API message for a mocked 400', () => {
    const body = JSON.stringify({ error: { message: 'Incorrect API key provided', type: 'invalid_request_error' } })
    expect(explainAiHttpError(400, body)).toBe('Incorrect API key provided Key not accepted. Re-copy it from console.x.ai.')
  })

  it('maps credits, model, and rate-limit errors', () => {
    expect(explainAiHttpError(403, JSON.stringify({ error: { message: 'No credits remaining' } }))).toContain('Add credits in console.x.ai → Billing.')
    expect(explainAiHttpError(404, JSON.stringify({ error: { message: 'The model does not exist' } }))).toContain('Pick another model in Settings.')
    expect(explainAiHttpError(429, JSON.stringify({ error: 'Rate limit exceeded' }))).toContain('Rate limit.')
  })

  it('trims pasted keys and warns when the prefix is missing', () => {
    expect(trimApiKey(' xai-abc\n')).toBe('xai-abc')
    expect(grokKeyWarning('sk-live')).toMatch(/xai-/)
    expect(grokKeyWarning('xai-abc')).toBeNull()
  })

  it('reads chat deltas and responses-api text deltas', () => {
    const first = consumeSseChunk('', 'data: {"choices":[{"delta":{"content":"Hi"}}]}\n')
    const second = consumeSseChunk('', 'data: {"type":"response.output_text.delta","delta":"!"}\n')
    expect(first.deltas.join('') + second.deltas.join('')).toBe('Hi!')
  })
})
