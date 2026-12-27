import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { Loader } from '@deepseek-ai/cordis-plugin-loader'
import { evaluatePluginCompatibility, getDshRuntimeVersion } from '@deepseek-ai/dsh-app-boot'
import { LlmError, LlmRuntime } from '@deepseek-ai/dsh-llm'
import { remoteMethods } from '@deepseek-ai/dsh-typert-protocol'
import manifest from '../package.json' with { type: 'json' }
import * as plugin from '../lib/index.js'
import { ChatGptSiwcAdapter } from '../lib/adapter.js'
import { SIWC_ACCOUNT_REMOTE } from '../src/client/account-remote.ts'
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

describe('DSH 0.4 plugin loading', () => {
  it('passes the DSH preflight for the installed SDK and 0.4 releases only', () => {
    expect(getDshRuntimeVersion()).toBe('0.4.0-rc.1')
    expect(evaluatePluginCompatibility(manifest)).toBeUndefined()
    for (const version of ['0.4.0-rc.2', '0.4.0', '0.4.1']) {
      expect(evaluatePluginCompatibility(manifest, {}, version)).toBeUndefined()
    }
    for (const version of ['0.2.2-rc.5', '0.3.0-rc.5', '0.4.0-alpha.3', '0.5.0']) {
      expect(evaluatePluginCompatibility(manifest, {}, version)).toMatchObject({ exempted: false })
    }
  })

  it('loads the account and model services, updates the route in place and releases it on unload', async () => {
    const ctx = new Context()
    onTestFinished(() => ctx.fiber.dispose())
    const release = vi.fn()
    const configure = vi.fn(() => release)
    ctx.provide('settings', { configure })
    ctx.provide('typert', {})
    await ctx.plugin(Loader).await()
    await ctx.plugin(LlmRuntime).await()
    ctx.loader.builtins.siwc = plugin
    const id = plugin.SETTINGS_NS
    const config = { storePath: 'unused-test-store' }
    await ctx.loader.create({ id, name: 'cordis:siwc', config })
    await ctx.loader.await()
    const fiber = ctx.loader.resolve(id).fiber
    expect(configure.mock.calls[0][0]).toEqual({ auto: false })
    expect(configure.mock.calls[0][1].uid).toBe(fiber.uid)
    expect(ctx.llm.listProviders().map(p => p.id)).toEqual([plugin.DEFAULT_PROVIDER])
    const account = ctx.get('siwcAccount')
    expect(account.typertRemote.namespace).toBe('siwcAccount')
    expect(remoteMethods(account).map(m => m.method)).toEqual(
      expect.arrayContaining(SIWC_ACCOUNT_REMOTE.descriptors.map(d => d.method)),
    )
    const provider = 'renamed-siwc'
    await ctx.loader.update(id, { config: { ...config, provider } })
    await ctx.loader.await()
    expect(ctx.loader.resolve(id).fiber.uid).toBe(fiber.uid)
    expect(ctx.llm.listProviders().map(p => p.id)).toEqual([provider])
    expect(ctx.llm.listConfigurableProviders()).toMatchObject([{ provider, settingsNs: id }])
    await expect(ctx.llm.discoverModels(id, { provider }, AbortSignal.abort())).resolves.toEqual([])
    await fiber.dispose()
    expect(release).toHaveBeenCalledOnce()
    expect(ctx.get('siwcAccount')).toBeUndefined()
    expect(ctx.llm.listProviders()).toEqual([])
    expect(ctx.llm.listConfigurableProviders()).toEqual([])
    await expect(ctx.llm.discoverModels(id, { provider })).rejects.toMatchObject({ code: 'NO_DISCOVERY' })
  })
})

describe('DSH provider compatibility', () => {
  it.each([png.length, MAX_IMAGE_BYTES, MAX_IMAGE_BYTES + 1])('keeps both image targets within the limit for %i bytes', bytes => {
    const target = siwcImageRequestTarget({ ...image, bytes })
    expect(target.maxImageBytes).toBe(20 * 1024 * 1024)
    expect(target.imageTargetBytes).toBe(Math.min(bytes, MAX_IMAGE_BYTES))
    expect(target).toMatchObject({ width: image.width, height: image.height })
    expect(target).not.toHaveProperty('maxBytes')
  })

  it('shares image bytes while retaining each occurrence’s coordinate space', async () => {
    const read = vi.fn(async ref => ({ ...ref, data: png }))
    const send = vi.fn(async () => new Response('data: {"type":"response.completed","response":{}}\n\n'))
    const adapter = adapterWithResponse(send, read)
    const content = [image, { ...image, coordinateSpace: { width: 640, height: 480 } }]
      .map(attachment => ({ type: 'image', attachment }))
    await Array.fromAsync(adapter.stream({ ...options, messages: [{ role: 'user', content }] }))
    expect(read).toHaveBeenCalledOnce()
    const { input } = JSON.parse(send.mock.calls[0][1].body)
    expect(input[0].content[0].text).not.toContain('image_resize_notice')
    expect(input[2].content[0].text).toContain('Coordinate space 640x480')
    expect(input[1]).toEqual(input[3])
  })

  it('retains a provider request id on a stream failure reported by LlmRuntime', async () => {
    const ctx = new Context()
    onTestFinished(() => ctx.fiber.dispose())
    await ctx.plugin(LlmRuntime).await()
    const adapter = adapterWithResponse(async () => new Response(
      'data: {"type":"response.failed","response":{"error":{"code":"server_error","message":"offline"}}}\n\n',
      { headers: { 'x-request-id': 'failed-request' } },
    ))
    ctx.llm.registerAdapter([options.provider], adapter)
    const chunks = await Array.fromAsync(ctx.llm.stream(options))
    expect(chunks.at(-1)).toMatchObject({
      type: 'finish', reason: { kind: 'error', failure: { code: 'SERVER', requestId: 'failed-request' } },
    })
    expect(chunks.at(-1)).not.toHaveProperty('requestId')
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
