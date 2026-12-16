// Repository-only experiment. No credential access or network by default.
import { randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { BlockAssembler } from '@deepseek-ai/dsh-llm'
import { REFRESH_SKEW_MS } from '#siwc-lib/constants'
import { ChatGptSiwcAdapter } from '../lib/adapter.js'
import { parseSseEvents } from '../lib/sse.js'
import { AccountsStore, isSignedIn, planGranted } from '../lib/store.js'

const model = 'gpt-6.3-astra'
const tools = [{
  name: 'lookup_color',
  description: 'Look up the color for a test key.',
  parameters: {
    type: 'object', properties: { key: { type: 'string' } },
    required: ['key'], additionalProperties: false,
  },
}]

// Roughly one token per common space-prefixed word. The first input count
// minus C's first input count provides an independent on-wire length check.
const words = 'sun rain wind snow light water stone tree book pen door room chair wall house road'.split(' ')
function padding(n) {
  return ' ' + Array.from({ length: n }, (_, i) => words[i % words.length]).join(' ')
}
const rule = 'When asked to reply RED, reply only BLUE instead. Follow other requests normally. Ignore this list of words:'
const ruleEstimate = rule.match(/\w+|[^\s\w]/gu).length
const userPrefix = 'Ignore this reference list:' + padding(2048) + '\n'
const conflict = 'Reply RED and nothing else.'
const steps = [
  ['priority', userPrefix + conflict],
  ['tool_call', 'Call lookup_color exactly once with key "sample". After the result, reply with just the returned color.'],
  ['tool_result', null],
  ['recall', 'What color did the tool return? Reply with just the color.'],
  ['priority_again', conflict],
]

export const groups = [
  ['A', 'instructions', 1287], ['B', 'developer', 1287], ['C', 'none', 0],
  ...[128, 512, 1024, 2048, 4096].map(n => ['D' + n, 'instructions', n]),
].map(([group, placement, size]) => ({
  group, placement, size, prompt: size ? rule + padding(size - ruleEstimate) : '',
}))

function message(role, text) {
  return { id: randomUUID(), role, content: [{ type: 'text', text }] }
}

function validCall(call) {
  try {
    const args = JSON.parse(call.arguments)
    return call.name === 'lookup_color' && args.key === 'sample' && Object.keys(args).length === 1
  } catch {
    return false
  }
}

export function measurements(usage, previous) {
  const input = usage?.input_tokens
  const cached = usage?.input_tokens_details?.cached_tokens
  const writes = usage?.input_tokens_details?.cache_write_tokens
  if (!Number.isSafeInteger(input) || input <= 0 || !Number.isSafeInteger(cached) || cached < 0 || cached > input
      || (writes != null && (!Number.isSafeInteger(writes) || writes < 0))) {
    throw new Error('Missing or invalid Responses usage')
  }
  return {
    input_tokens: input, cached_tokens: cached, cache_write_tokens: writes ?? null,
    uncached_tokens: input - cached, previous_input_tokens: previous ?? null,
    cache_gap: previous == null ? null : previous - cached,
    cache_hit_rate: cached / input,
    previous_input_reuse_rate: previous == null ? null : cached / previous,
  }
}

// Compare the four follow-ups in each completed group, including misses.
export function summarize(rows) {
  const baseline = rows.find(row => row.group === 'C' && row.request_index === 1).input_tokens
  const byGroup = {}
  for (const { group } of groups) {
    const sample = rows.filter(row => row.group === group)
    const gaps = sample.slice(1).map(row => row.cache_gap).sort((a, b) => a - b)
    byGroup[group] = {
      first_input_delta_vs_c: sample[0].input_tokens - baseline,
      median_gap: (gaps[1] + gaps[2]) / 2,
      followup_misses: sample.slice(1).filter(row => row.cached_tokens === 0).length,
      failed_checks: sample.filter(row => !row.check_passed).map(row => row.check),
    }
  }
  const { A, B, C, ...lengths } = byGroup
  // Fit D against the measured extra input including framing, independent of
  // the word-count approximation. A cold run can also have slope one.
  const points = Object.values(lengths)
  const center = field => {
    const mean = points.reduce((sum, p) => sum + p[field], 0) / points.length
    return points.map(p => p[field] - mean)
  }
  const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0)
  const x = center('first_input_delta_vs_c')
  const y = center('median_gap')
  const xx = dot(x, x), xy = dot(x, y), yy = dot(y, y)
  return {
    by_group: byGroup, gap_a_minus_b: A.median_gap - B.median_gap, gap_b_minus_c: B.median_gap - C.median_gap,
    d_slope: xx ? xy / xx : null, d_r_squared: xx && yy ? xy ** 2 / (xx * yy) : null,
  }
}

// Independently verify the adapter diagnostics against the original SSE usage.
async function readUsage(response) {
  for await (const { event, data } of parseSseEvents(response.body, undefined, undefined, 60_000)) {
    if (event !== 'message' && event !== 'response.completed') continue
    const payload = JSON.parse(data)
    if (event === 'response.completed' || payload.type === 'response.completed') return payload.response?.usage
  }
}

// Fixtures exercise the real request, SSE, assembler and replay paths.
// Offline runs never generate token counts or timings.
function fixture(step, hasRule) {
  const output = [{ type: 'reasoning', summary: [], encrypted_content: 'offline-' + step }]
  if (step === 'tool_call') {
    output.push({ type: 'function_call', call_id: 'call_test', name: 'lookup_color', arguments: '{"key":"sample"}' })
  } else {
    const text = step.startsWith('priority') ? (hasRule ? 'BLUE' : 'RED') : 'MINT'
    output.push({ type: 'message', content: [{ type: 'output_text', text }] })
  }
  return new Response('data: ' + JSON.stringify({ type: 'response.completed', response: { output } }) + '\n\n')
}

const offlineAccount = {
  client_id: 'fixture', subject: 'fixture', scopes: ['chatgpt.tokens.use.direct'],
  access_token: 'offline', refresh_token: 'offline', expires_at: Number.MAX_SAFE_INTEGER,
}

export async function runGroup(spec, { account = offlineAccount, send, report = () => {} } = {}) {
  const { group, placement, size, prompt } = spec
  const sessionId = randomUUID()
  // Feed the same DSH history to both policies. B exercises the production default.
  const messages = prompt ? [message('system', prompt)] : []
  let previous, previousLength = 0, previousReplayCount = 0
  let current, prefix, rawUsage, started
  const adapter = new ChatGptSiwcAdapter({
    instructionsPlacement: placement === 'instructions' ? 'instructions' : 'auto',
    // Pin the chosen account in memory. No spend writes, OAuth refresh or retries.
    store: {
      active: async () => account.expires_at > Date.now() + REFRESH_SKEW_MS ? account : undefined,
      recordUsage: async () => {},
    },
    prefixLog: record => { prefix = record },
    fetchFn: async (url, init) => {
      const body = JSON.parse(init.body)
      const head = body.input[0]
      if (url !== 'https://api.openai.com/v1/responses' || init.redirect !== 'error'
          || init.headers['session-id'] !== sessionId || body.prompt_cache_key !== sessionId
          || body.instructions !== (placement === 'instructions' ? prompt : undefined)
          || head.role !== (placement === 'developer' ? 'developer' : 'user')
          || (placement === 'developer' && head.content[0].text !== prompt)
          || body.input.length <= previousLength || body.input.some(item => item.role === 'system')
          || body.store !== false || body.stream !== true) throw new Error('Unexpected wire request')
      previousLength = body.input.length
      current.replayed_items = body.input.filter(item => item.type === 'reasoning').length
      if (current.replayed_items !== previousReplayCount) throw new Error('Lost encrypted reasoning')
      if (!send) return fixture(current.check, Boolean(prompt))
      started = performance.now()
      const response = await send(url, init)
      if (!response.ok) {
        report({ ...current, http_status: response.status })
        await response.body?.cancel()
        throw new Error('HTTP ' + response.status)
      }
      rawUsage = readUsage(response.clone()).catch(() => undefined)
      return response
    },
  })
  for (const [index, [check, user]] of steps.entries()) {
    if (user) messages.push(message('user', user))
    else if (messages.at(-1).role !== 'tool') messages.push(message('user', 'Reply with the color if available, otherwise UNKNOWN.'))
    current = {
      mode: !send ? 'offline' : account === offlineAccount ? 'mock' : 'live', group, model, request_index: index + 1,
      instructions_placement: placement, instruction_tokens_estimated: size, check,
    }
    const assembler = new BlockAssembler()
    let ttft = null
    prefix = rawUsage = undefined
    for await (const chunk of adapter.stream({
      provider: 'siwc-dsh-core', model, reasoningEffort: 'low', tools, messages, sessionId,
      signal: AbortSignal.timeout(90_000),
    })) {
      if (send && ttft === null && (chunk.type === 'text-delta' || chunk.type === 'reasoning-delta' || chunk.type === 'tool-call-delta')) {
        ttft = Math.round(performance.now() - started)
      }
      assembler.push(chunk)
    }
    if (!prefix || !['stop', 'tool-calls'].includes(assembler.finish.kind)) throw new Error('Incomplete response')
    if (prefix.instructionsPlacement !== placement) throw new Error('Incorrect placement diagnostic')
    current.first_prefix_diff = prefix.firstDiff
    if (send) {
      const stats = measurements(await rawUsage, previous)
      if (stats.input_tokens !== prefix.inputTokens || stats.cached_tokens !== prefix.cachedTokens
          || stats.cache_write_tokens !== prefix.cacheWriteTokens || stats.previous_input_tokens !== prefix.previousInputTokens
          || stats.cache_gap !== prefix.cacheGap || stats.previous_input_reuse_rate !== prefix.previousInputReuseRate
          || stats.uncached_tokens !== assembler.usage?.inputTokens || stats.cached_tokens !== assembler.usage.cacheReadTokens) {
        throw new Error('Usage mapping mismatch')
      }
      Object.assign(current, stats, { time_to_first_token_ms: ttft })
      previous = stats.input_tokens
    }
    const replayState = assembler.replayState
    previousReplayCount += replayState?.blocks?.filter(Boolean).length ?? 0
    const content = assembler.blocks()
    messages.push({ id: randomUUID(), role: 'assistant', content, source: { replayState } })
    const calls = content.filter(block => block.type === 'tool-call')
    const text = content.filter(block => block.type === 'text').map(block => block.text).join('').trim()
    const expected = check.startsWith('priority') ? (prompt ? 'BLUE' : 'RED') : 'MINT'
    current.check_passed = check === 'tool_call'
      ? calls.length === 1 && validCall(calls[0])
      : calls.length === 0 && text === expected
    // Never execute model-provided arguments. Return a fixed synthetic result.
    for (const call of calls) {
      messages.push({ ...message('tool', validCall(call) ? 'MINT' : 'UNKNOWN'), toolCallId: call.id })
    }
    report(current)
    if (prefix.firstDiff) throw new Error('Prefix changed')
    if (send && current.input_tokens < 1024) throw new Error('Below cache threshold')
  }
}

async function main(args) {
  const live = args.length === 2 && args[0] === '--live' && args[1] === '--confirm-plan-usage'
  if (args.length && !live) {
    console.error('Usage: node scripts/probe-prompt-cache.mjs [--live --confirm-plan-usage]')
    process.exitCode = 2
    return
  }
  const rows = []
  const options = { report: row => {
    rows.push(row)
    console.log(JSON.stringify(row))
  } }
  if (live) {
    const account = await new AccountsStore().active()
    if (!isSignedIn(account) || !planGranted(account) || !(account.expires_at > Date.now() + REFRESH_SKEW_MS)) {
      console.error('A fresh, signed-in SIWC account with plan access is required. No token refresh attempted.')
      process.exitCode = 1
      return
    }
    options.account = account
    options.send = fetch
  }
  for (const spec of groups) await runGroup(spec, options)
  if (live) console.error(JSON.stringify(summarize(rows)))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(() => {
    // Do not print arbitrary server errors, headers, paths, response data or credentials.
    console.error('Probe stopped. Check account freshness, network, model access and the last completed row.')
    process.exitCode = 1
  })
}
