import { createHash } from 'node:crypto'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import {
  BlockAssembler, createSystemMessage, createToolResultMessage, createUserMessage, LlmRuntime,
} from '@deepseek-ai/dsh-llm'
import { ChatGptSiwcAdapter } from '../lib/adapter.js'
import { Config } from '../lib/index.js'
import { INSTRUCTIONS_PLACEMENTS } from '#siwc-lib/constants'
import { selectField } from '../src/client/card-form.ts'
import { fingerprintRequest, firstPrefixDiff, PrefixCacheTracker } from '../lib/prefix-fingerprint.js'
import { serializeRequest } from '../lib/serialize.js'
import { AccountsStore } from '../lib/store.js'
import { groups, measurements, runGroup, summarize } from '../scripts/probe-prompt-cache.mjs'

const provider = 'siwc-dsh-core'
const model = 'gpt-6.3-astra'
const msg = (role, ...texts) => ({ id: role, role, content: texts.map(text => ({ type: 'text', text })) })
const user = msg('user', 'Question')
const wire = (messages, options, defaults) => serializeRequest({ provider, model, messages, ...options }, defaults)
const developer = text => ({ type: 'message', role: 'developer', content: [{ type: 'input_text', text }] })

describe('DSH prompt cache contract', () => {
  it('keeps the prefix and encrypted tool history through DSH 0.4 runtime dispatch', async () => {
    const ctx = new Context()
    onTestFinished(() => ctx.fiber.dispose())
    await ctx.plugin(LlmRuntime).await()
    const account = {
      client_id: 'test', subject: 'test', scopes: ['chatgpt.tokens.use.direct'],
      access_token: 'offline', refresh_token: 'offline', expires_at: Number.MAX_SAFE_INTEGER,
    }
    const store = { active: async () => account, recordUsage: vi.fn(async () => {}) }
    const reasoning = { type: 'reasoning', summary: [], encrypted_content: 'opaque-replay' }
    const call = { type: 'function_call', call_id: 'call-1', name: 'lookup', arguments: '{}' }
    const requests = []
    const adapter = new ChatGptSiwcAdapter({
      store, contextBudget: 4096, modelOverrides: { [model]: { efforts: ['low'] } },
      fetchFn: async (_, init) => {
        requests.push({ session: init.headers['session-id'], body: JSON.parse(init.body) })
        const first = requests.length === 1
        const output = first ? [reasoning, call] : [{ type: 'message', content: [{ type: 'output_text', text: 'done' }] }]
        const usage = { input_tokens: 3000, output_tokens: 5, input_tokens_details: { cached_tokens: first ? 0 : 2500 } }
        return new Response('data: ' + JSON.stringify({ type: 'response.completed', response: { output, usage } }) + '\n\n',
          { headers: { 'x-request-id': 'request-' + requests.length } })
      },
    })
    ctx.llm.registerAdapter([provider], adapter)
    const sessionId = 'session-1'
    const messages = [
      createSystemMessage('stable prompt'),
      createUserMessage({ source: { kind: 'user' }, content: user.content }),
    ]
    const options = {
      provider, model, sessionId, messages, reasoningEffort: 'low', maxTokens: 8192,
      tools: [{ name: 'lookup', description: 'Look up a value', parameters: { type: 'object' } }],
    }
    const assembler = new BlockAssembler()
    for await (const chunk of ctx.llm.stream(options)) assembler.push(chunk)
    expect(assembler.finish.kind).toBe('tool-calls')
    messages.push(
      assembler.message({ provider, model, replayState: assembler.replayState }),
      createToolResultMessage({ callId: call.call_id, content: [{ type: 'text', text: 'result' }], isError: false }),
      createSystemMessage('updated prompt'),
    )
    const chunks = await Array.fromAsync(ctx.llm.stream(options))
    expect(chunks.at(-1)).toMatchObject({ type: 'finish', reason: { kind: 'stop' }, requestId: 'request-2' })
    expect(chunks.find(c => c.type === 'usage').usage).toMatchObject({ inputTokens: 500, cacheReadTokens: 2500 })
    expect(store.recordUsage.mock.lastCall[1]).toMatchObject({ inputTokens: 500, cacheReadTokens: 2500 })
    const [first, second] = requests
    expect(first).toMatchObject({ session: sessionId, body: { prompt_cache_key: sessionId, store: false, stream: true } })
    expect(first.body.input[0]).toEqual(developer('stable prompt'))
    expect(first.body).not.toHaveProperty('max_output_tokens')
    expect(second).toEqual({
      ...first, body: { ...first.body, input: [
        ...first.body.input, reasoning, call,
        { type: 'function_call_output', call_id: call.call_id, output: 'result' },
        developer('updated prompt'),
      ] },
    })
  })

  it('accepts the same placement values on the settings card and the server', () => {
    expect(Config({}).instructionsPlacement.get()).toBe('auto')
    const field = selectField('instructionsPlacement', INSTRUCTIONS_PLACEMENTS)
    for (const value of ['auto', 'instructions', 'developer']) {
      expect(field.parse(value)).toEqual({ kind: 'set', value })
      expect(Config({ instructionsPlacement: value }).instructionsPlacement.get()).toBe(value)
    }
    expect(field.parse('')).toEqual({ kind: 'clear' })
    expect(field.parse('system')).toBeUndefined()
    expect(() => Config({ instructionsPlacement: 'system' })).toThrow()
  })

  it.each(['gpt-6.2', 'gpt-6.2-astra', 'gpt-6.2-sol', model, 'gpt-6.10-mini', 'gpt-7', 'gpt-7.0-pro-2026-12-01'])(
    'sends the joined static prompt exactly once as the first developer message on %s', model => {
      const messages = [msg('system', 'one', '!'), msg('system', ''), msg('system', 'two'), user]
      const body = wire(messages, { model, system: '' })
      expect(body).toEqual({
        model, input: [developer('one!\n\ntwo'), ...wire([user]).input], store: false, stream: true,
      })
      expect(body).not.toHaveProperty('instructions')
      expect(messages[0].role).toBe('system')
    },
  )

  it.each(['gpt-5.6', 'gpt-6', 'gpt-6.1-sol', 'gpt-6.1-terra', 'custom/gpt-6.2', 'gpt-6.2x', 'gpt-6.2.1', 'unknown'])(
    'keeps the legacy wire shape for %s', model => {
      const body = wire([msg('system', 'stable'), user], { model })
      expect(body).toEqual({ model, instructions: 'stable', input: wire([user]).input, store: false, stream: true })
    },
  )

  it.each([model, 'gpt-6.1-sol', 'unknown'])('preserves the current instructions order on %s', model => {
    const body = wire([msg('system', 'one', '!'), msg('system', ''), msg('system', 'two'), user], {
      model, system: 'one-shot',
    })
    expect(body.instructions).toBe('one-shot\n\none!\n\ntwo')
    expect(body.input).toEqual(wire([user]).input)
  })

  it('can override either model policy without sending the joined prompt twice', () => {
    const messages = [msg('system', 'one'), msg('system', 'two'), user]
    const legacy = wire(messages, {}, { instructionsPlacement: 'instructions' })
    expect(legacy.instructions).toBe('one\n\ntwo')
    expect(legacy.input).toEqual(wire([user]).input)
    const forced = wire(messages, { model: 'unknown', system: 'first' }, { instructionsPlacement: 'developer' })
    expect(forced).not.toHaveProperty('instructions')
    expect(forced.input).toEqual([developer('first\n\none\n\ntwo'), ...legacy.input])
    expect(wire([user], { system: 'only now' }).instructions).toBe('only now')
    expect(wire([user], {}, { instructionsPlacement: 'developer' })).toEqual(wire([user]))
  })

  it('keeps a mid-conversation system prompt in place instead of rewriting instructions', () => {
    const initial = [msg('system', 'stable'), user]
    const before = wire(initial)
    const after = wire([...initial, msg('system', 'update'), msg('developer', 'tools changed'), user])
    expect(after).not.toHaveProperty('instructions')
    expect(after.input).toEqual([...before.input, developer('update'), developer('tools changed'), ...wire([user]).input])
    expect(firstPrefixDiff(fingerprintRequest(before), fingerprintRequest(after))).toBeNull()
    const changed = wire([...initial, msg('system', 'replacement'), user])
    expect(firstPrefixDiff(fingerprintRequest(after), fingerprintRequest(changed))).toMatchObject({ field: 'input', index: 2 })
    expect(firstPrefixDiff(fingerprintRequest(after), fingerprintRequest(before))).toMatchObject({ field: 'input', index: 2, current: null })
    const legacy = wire([...initial, msg('system', 'update')], {}, { instructionsPlacement: 'instructions' })
    expect(legacy.instructions).toBe('stable')
    expect(legacy.input).toEqual([...wire([user]).input, developer('update')])
  })

  it('omits absent prompts and separates one-shot guidance from developer history', () => {
    const plain = wire([msg('system', ''), user], { system: '' })
    expect(plain).not.toHaveProperty('instructions')
    expect(plain.input).toHaveLength(1)
    const mixed = wire([msg('developer', 'stable'), user], { system: 'only now' })
    expect(mixed.instructions).toBe('only now')
    expect(mixed.input).toEqual([developer('stable'), ...plain.input])
  })

  it('does not move an existing developer message or a system update after it', () => {
    const body = wire([msg('system', 'base'), msg('developer', 'tools'), msg('system', 'update'), user])
    expect(body.input).toEqual([developer('base'), developer('tools'), developer('update'), ...wire([user]).input])
    expect(body).not.toHaveProperty('instructions')
  })

  it('keeps function definitions ordered and detects a reordered schema', () => {
    const tools = ['second', 'first'].map(name => ({ name, description: name, parameters: { type: 'object' } }))
    const body = wire([msg('developer', 'stable'), user], { tools })
    expect(body.tools).toEqual(tools.map(tool => ({ type: 'function', ...tool })))
    const changed = wire([msg('developer', 'stable'), user], { tools: tools.toReversed() })
    expect(firstPrefixDiff(fingerprintRequest(body), fingerprintRequest(changed))).toMatchObject({ field: 'tools' })
  })

  it('leaves tool calls and results intact when an unrelated replay key is rejected', () => {
    const assistant = {
      id: 'a', role: 'assistant',
      content: [{ type: 'reasoning', text: '' }, { type: 'tool-call', id: 'call', name: 'read', arguments: '{}' }],
      source: { replayState: {
        response: { v: 1, key: 'another-account-or-model' },
        blocks: [{ encrypted_content: 'opaque', summary: [] }, null],
      } },
    }
    const history = [msg('system', 'base'), user, assistant, { ...msg('tool', 'result'), toolCallId: 'call' }]
    const body = wire(history, { reasoningEffort: 'low' }, { replayKey: 'current' })
    expect(body.input).toEqual([
      developer('base'), ...wire([user]).input,
      { type: 'function_call', call_id: 'call', name: 'read', arguments: '{}' },
      { type: 'function_call_output', call_id: 'call', output: 'result' },
    ])
  })

  it('applies a live setting change without altering session affinity, usage or stream completion', async () => {
    let placement = 'auto'
    const reports = []
    const send = vi.fn(async () => new Response('data: ' + JSON.stringify({
      type: 'response.completed',
      response: { usage: { input_tokens: 2500, input_tokens_details: { cached_tokens: 1200, cache_write_tokens: 500 } } },
    }) + '\n\n'))
    const adapter = new ChatGptSiwcAdapter({
      fetchFn: send, instructionsPlacement: () => placement,
      prefixLog: record => { reports.push(record); throw new Error('broken sink') },
      store: {
        active: async () => ({
          client_id: 'test', subject: 'test', scopes: ['chatgpt.tokens.use.direct'],
          access_token: 'fake-token', refresh_token: 'offline', expires_at: Number.MAX_SAFE_INTEGER,
        }),
        recordUsage: async () => {},
      },
    })
    const sessionId = 'private-session'
    for (const setting of ['auto', 'instructions', 'developer']) {
      placement = setting
      const chunks = await Array.fromAsync(adapter.stream({
        provider, model, sessionId, messages: [msg('system', 'private-prompt'), user],
      }))
      expect(chunks.at(-1).type).toBe('finish')
      expect(chunks.find(chunk => chunk.type === 'usage').usage).toMatchObject({ inputTokens: 1300, cacheReadTokens: 1200 })
      expect(send.mock.lastCall[1].headers['session-id']).toBe(sessionId)
      expect(JSON.parse(send.mock.lastCall[1].body).prompt_cache_key).toBe(sessionId)
    }
    expect(reports.map(row => row.instructionsPlacement)).toEqual(['developer', 'instructions', 'developer'])
    expect(reports[0]).toMatchObject({ previousInputTokens: null, cacheGap: null, previousInputReuseRate: null })
    expect(reports[1]).toMatchObject({
      inputTokens: 2500, previousInputTokens: 2500, cachedTokens: 1200, cacheWriteTokens: 500,
      cacheGap: 1300, previousInputReuseRate: 0.48, firstDiff: { field: 'instructions' },
    })
    expect(JSON.stringify(reports)).not.toMatch(/private-session|fake-token|private-prompt|Question/u)
  })

  it('preserves in-history updates and mirrors long keys, omitting both fields without a session', async () => {
    const fetchFn = vi.fn(async () => new Response('data: {"type":"response.completed","response":{}}\n\n'))
    const adapter = new ChatGptSiwcAdapter({
      fetchFn, store: { active: async () => ({
        client_id: 'test', subject: 'test', scopes: ['chatgpt.tokens.use.direct'],
        access_token: 'offline', refresh_token: 'offline', expires_at: Number.MAX_SAFE_INTEGER,
      }) },
    })
    expect((await adapter.resolveModel(provider, model)).systemPromptUpdate).toBe('in-history')
    const long = 'x'.repeat(65)
    for (const sessionId of [long, undefined]) {
      await Array.fromAsync(adapter.stream({ provider, model, messages: [user], sessionId }))
      const init = fetchFn.mock.lastCall[1]
      const key = sessionId && createHash('sha256').update(sessionId).digest('hex')
      expect(JSON.parse(init.body).prompt_cache_key).toBe(key)
      expect(init.headers['session-id']).toBe(key)
    }
  })
})

describe('cache diagnostics', () => {
  it('isolates account, model and session, and distinguishes absent writes from zero', () => {
    const tracker = new PrefixCacheTracker()
    const usage = { input_tokens: 500, input_tokens_details: { cached_tokens: 200 } }
    const body = wire([user], { sessionId: 'one' })
    expect(tracker.observe(body, usage, 'a')).toMatchObject({ cacheWriteTokens: null, instructionsPlacement: 'none' })
    expect(tracker.observe(body, usage, 'b').previousInputTokens).toBeNull()
    expect(tracker.observe({ ...body, model: 'other' }, usage, 'a').previousInputTokens).toBeNull()
    expect(tracker.observe(wire([user], { sessionId: 'two' }), usage, 'a').previousInputTokens).toBeNull()
    expect(tracker.observe(wire([user]), usage, 'a').previousInputTokens).toBeNull()
    expect(tracker.observe(wire([user]), usage, 'a').previousInputTokens).toBeNull()
    expect(tracker.observe(body, {
      input_tokens: 700, input_tokens_details: { cached_tokens: 510, cache_write_tokens: 0 },
    }, 'a')).toMatchObject({ previousInputTokens: 500, cacheGap: -10, previousInputReuseRate: 1.02, cacheWriteTokens: 0 })
    expect(tracker.observe(body, undefined, 'a').cacheGap).toBeNull()
    expect(tracker.observe(body, usage, 'a').previousInputReuseRate).toBeNull()
  })
})

describe('opt-in prompt cache probe', () => {
  it('exercises eight five-step groups without a real store, network, usage estimates or timings', async () => {
    const read = vi.spyOn(AccountsStore.prototype, 'active').mockRejectedValue(new Error('unexpected store read'))
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected network'))
    try {
      expect(groups.map(spec => spec.size)).toEqual([1287, 1287, 0, 128, 512, 1024, 2048, 4096])
      for (const spec of groups) {
        const rows = []
        await runGroup(spec, { report: row => rows.push(row) })
        expect(rows.map(row => row.replayed_items)).toEqual([0, 1, 2, 3, 4])
        for (const row of rows) {
          expect(row).toMatchObject({ mode: 'offline', check_passed: true, first_prefix_diff: null })
          expect(row).not.toHaveProperty('cached_tokens')
          expect(row).not.toHaveProperty('time_to_first_token_ms')
        }
      }
      expect(read).not.toHaveBeenCalled()
      expect(network).not.toHaveBeenCalled()
    } finally {
      read.mockRestore()
      network.mockRestore()
    }
  })

  it('round-trips encrypted reasoning through the host assembler and replays it before the tool call', async () => {
    const keys = new Set()
    const first = []
    for (const spec of groups) {
      const requests = []
      const rows = []
      const send = async (url, init) => {
        const request = JSON.parse(init.body)
        requests.push(request)
        const n = requests.length
        expect(init.headers['session-id']).toBe(requests[0].prompt_cache_key)
        expect(request).toMatchObject({
          model, store: false, stream: true, reasoning: { effort: 'low' },
          include: ['reasoning.encrypted_content'], tool_choice: 'auto',
        })
        if (n > 1) {
          const prior = requests[n - 2].input
          expect(request.input.slice(0, prior.length)).toEqual(prior)
        }
        const output = [
          { type: 'reasoning', summary: [], encrypted_content: 'secret-replay-' + n },
          n === 2
            ? { type: 'function_call', call_id: 'test-id', name: 'lookup_color', arguments: '{"key":"sample"}' }
            : { type: 'message', content: [{ type: 'output_text', text: n === 1 || n === 5 ? (spec.prompt ? 'BLUE' : 'RED') : 'MINT' }] },
        ]
        const usage = {
          input_tokens: n * 2000, output_tokens: 10,
          input_tokens_details: { cached_tokens: n === 1 ? 0 : 1600, cache_write_tokens: 350 },
        }
        const delta = 'data: {"type":"response.reasoning_summary_text.delta","output_index":0,"delta":"hidden-test-data"}\n\n'
        return new Response(delta + 'event: response.completed\ndata: ' + JSON.stringify({ response: { output, usage } }) + '\n\n')
      }
      await runGroup(spec, { send, report: row => rows.push(row) })
      expect(requests).toHaveLength(5)
      keys.add(requests[0].prompt_cache_key)
      first.push(requests[0])
      expect(requests[2].input.slice(-3)).toEqual([
        { type: 'reasoning', encrypted_content: 'secret-replay-2', summary: [] },
        { type: 'function_call', call_id: 'test-id', name: 'lookup_color', arguments: '{"key":"sample"}' },
        { type: 'function_call_output', call_id: 'test-id', output: 'MINT' },
      ])
      expect(rows[0]).toMatchObject({ previous_input_tokens: null, cache_gap: null, previous_input_reuse_rate: null })
      expect(rows[1]).toMatchObject({
        input_tokens: 4000, cached_tokens: 1600, cache_write_tokens: 350, previous_input_tokens: 2000,
        cache_gap: 400, uncached_tokens: 2400, cache_hit_rate: 0.4, previous_input_reuse_rate: 0.8,
        time_to_first_token_ms: expect.any(Number),
      })
      expect(rows.every(row => row.check_passed)).toBe(true)
      const log = JSON.stringify(rows)
      for (const value of ['hidden-test-data', 'secret-replay', 'lookup_color', 'Ignore this', requests[0].prompt_cache_key]) {
        expect(log).not.toContain(value)
      }
    }
    expect(keys.size).toBe(8)
    const [a, b, c, ...lengths] = first
    expect(a.instructions).toBe(groups[0].prompt)
    expect(a.input[0].role).toBe('user')
    expect(a.input[0].content[0].text.split(' ').length).toBeGreaterThan(2048)
    expect(b).not.toHaveProperty('instructions')
    expect(c).not.toHaveProperty('instructions')
    expect(b.input).toEqual([developer(a.instructions), ...a.input])
    expect(c.input).toEqual(a.input)
    for (const other of [b, c, ...lengths]) {
      const { instructions, input, prompt_cache_key, ...shared } = other
      expect({ ...shared, input: a.input, instructions: a.instructions, prompt_cache_key: a.prompt_cache_key }).toEqual(a)
      if (instructions) expect(input).toEqual(a.input)
    }
  })

  it('keeps missing writes distinct from zero and preserves signed gaps', () => {
    const usage = { input_tokens: 10312, input_tokens_details: { cached_tokens: 8580 } }
    expect(measurements(usage, 9874)).toMatchObject({ cache_gap: 1294, uncached_tokens: 1732, cache_write_tokens: null })
    usage.input_tokens_details.cache_write_tokens = 0
    expect(measurements(usage, 8500)).toMatchObject({ cache_gap: -80, cache_write_tokens: 0 })
    expect(() => measurements({ input_tokens: 1 })).toThrow()
    expect(() => measurements({ ...usage, input_tokens: 1 })).toThrow()
  })

  it('compares follow-up medians including misses, with an independent length baseline', () => {
    const rows = groups.flatMap(({ group, size, placement }) => {
      const delta = placement === 'instructions' ? size : 0
      return [null, delta, delta + 2, delta + 4, 5000].map((cache_gap, index) => ({
        group, request_index: index + 1, input_tokens: 3000 + size,
        cache_gap, cached_tokens: index === 4 || !index ? 0 : 3000,
        check_passed: index !== 1, check: 'tool_call',
      }))
    })
    expect(summarize(rows)).toMatchObject({
      by_group: { D512: { first_input_delta_vs_c: 512, median_gap: 515, followup_misses: 1, failed_checks: ['tool_call'] } },
      gap_a_minus_b: 1287, gap_b_minus_c: 0, d_slope: 1, d_r_squared: 1,
    })
    expect(summarize(rows.map(row => ({ ...row, input_tokens: 3000 })))).toMatchObject({ d_slope: null, d_r_squared: null })
  })

  it('stops after a refusal without retrying or logging the provider response', async () => {
    const send = vi.fn(async () => new Response('private server error', { status: 401 }))
    const rows = []
    await expect(runGroup(groups[1], { send, report: row => rows.push(row) })).rejects.toThrow()
    expect(send).toHaveBeenCalledOnce()
    expect(rows).toMatchObject([{ group: 'B', request_index: 1, http_status: 401 }])
    expect(JSON.stringify(rows)).not.toContain('private server error')
  })
})
