import { describe, expect, it, vi } from 'vitest'
import { LlmError } from '@deepseek-ai/dsh-llm'
import { ChatGptSiwcAdapter } from '../lib/adapter.js'
import { MAX_IMAGE_BYTES, siwcImageRequestTarget } from '../lib/images.js'
import { modelCatalogEndpoint } from '../lib/oauth.js'
import { serializeRequest } from '../lib/serialize.js'

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
const image = { attachmentId: 'test-image', mediaType: 'image/png', width: 1, height: 1, bytes: png.length }
const options = {
  provider: 'siwc-dsh-core',
  model: 'test-model',
  messages: [{ id: 'test-message', role: 'user', content: [{ type: 'text', text: 'Hello' }] }],
}

function adapterWithResponse(fetchFn, readImageRequest) {
  const account = {
    client_id: 'test-client', subject: 'test-only', scopes: ['chatgpt.tokens.use.direct'],
    access_token: 'test-access', refresh_token: 'test-refresh', expires_at: Date.now() + 3_600_000,
    modelsEndpoint: modelCatalogEndpoint(),
    models: [{ slug: options.model, inputModalities: ['text', 'image'] }],
  }
  return new ChatGptSiwcAdapter({
    store: { active: async () => account, recordUsage: async () => {} },
    attachments: () => ({ readImageRequest }),
    fetchFn,
  })
}

describe('DSH provider compatibility', () => {
  it.each([png.length, MAX_IMAGE_BYTES, MAX_IMAGE_BYTES + 1])('keeps both image targets within the limit for %i bytes', bytes => {
    const target = siwcImageRequestTarget({ ...image, bytes })
    expect(target.maxImageBytes).toBe(20 * 1024 * 1024)
    expect(target.imageTargetBytes).toBe(Math.min(bytes, MAX_IMAGE_BYTES))
    expect(target.maxBytes).toBe(target.imageTargetBytes)
  })

  it('sends a prepared image and returns DSH text and finish chunks', async () => {
    const readImageRequest = vi.fn(async ref => ({ ...ref, data: png }))
    const fetchFn = vi.fn(async () => new Response(
      'data: {"type":"response.output_text.delta","delta":"hello"}\n\n' +
      'data: {"type":"response.completed","response":{}}\n\n',
    ))
    const adapter = adapterWithResponse(fetchFn, readImageRequest)
    const chunks = await Array.fromAsync(adapter.stream({
      ...options,
      messages: [{ role: 'user', id: 'image', content: [{ type: 'image', attachment: image }] }],
    }))
    expect(readImageRequest.mock.calls[0][1]).toEqual(adapter.imageRequestTarget(options.provider, options.model, image))
    const body = JSON.parse(fetchFn.mock.calls[0][1].body)
    expect(body.input[0].content[0].type).toBe('input_text')
    expect(body.input[1].content).toEqual([{
      type: 'input_image', image_url: `data:image/png;base64,${png.toString('base64')}`,
    }])
    expect(chunks).toContainEqual(expect.objectContaining({ type: 'text-delta', text: 'hello' }))
    expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'stop' } })
  })

  it('preserves rate-limit metadata for the DSH retry policy', async () => {
    const adapter = adapterWithResponse(async () => new Response('{}', {
      status: 429, headers: { 'retry-after': '2', 'x-request-id': 'test-request' },
    }))
    await expect(Array.fromAsync(adapter.stream(options))).rejects.toMatchObject({
      failure: { code: 'RATE_LIMIT', status: 429, requestId: 'test-request', providerRetryAfterMs: 2000 },
    })
  })

  it('reports invalid reasoning effort as a DSH failure', () => {
    const serialize = () => serializeRequest({ ...options, reasoningEffort: 'unsupported' }, {})
    expect(serialize).toThrow(LlmError)
    expect(serialize).toThrow(expect.objectContaining({ code: 'UNSUPPORTED_REASONING_EFFORT' }))
  })
})
