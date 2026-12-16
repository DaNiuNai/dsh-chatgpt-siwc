import { execFileSync } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { get } from 'node:http'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { SiwcAccountSession } from '#siwc-lib/core/account/session'
import { localizeError, TokenEndpointError } from '#siwc-lib/errors'
import { AccountsStore, isSignedIn, planGranted } from '../lib/store.js'
import { login, logout, manualCallbackUrl, refreshAccount } from '../lib/oauth.js'
import { discoverSiwc } from '../lib/discover.js'
import { doctorReport } from '../lib/doctor.js'
import { SIWC_ACCOUNT_REMOTE } from '../src/client/account-remote.ts'
import { SiwcAccountController } from '../src/client/account-controller.ts'

const clientId = 'oaiapp_fixture'
const region = 'unsupported_country_region_territory'
const denied = { error: { code: region, type: 'invalid_request_error', message: 'do not echo this' } }
const endpoints = {
  authorizationEndpoint: 'https://auth.example.invalid/authorize',
  tokenEndpoint: 'https://auth.example.invalid/token',
  revocationEndpoint: 'https://auth.example.invalid/revoke',
  jwksUri: 'https://auth.example.invalid/jwks',
}

async function testStore() {
  const dir = await mkdtemp(join(process.cwd(), '.siwc-test-'))
  onTestFinished(() => rm(dir, { recursive: true, force: true }))
  return new AccountsStore(join(dir, 'accounts.json'))
}

async function signedInStore() {
  const store = await testStore()
  await store.saveSignIn({
    client_id: clientId, subject: 'test-user', ext_agent_host_id: await store.hostId(),
    access_token: 'test-access', refresh_token: 'test-refresh', scopes: ['chatgpt.tokens.use.direct'],
  })
  return store
}

function sessionFor(store, fetchFn) {
  const log = vi.fn()
  const overrides = { endpoints, fetchFn }
  const session = new SiwcAccountSession({
    store: () => store, agentNameHint: () => 'Example', newId: () => 'demo',
    auth: { login: options => login({ ...options, overrides }), logout: s => logout(s, { overrides }) },
    log, emit: vi.fn(), doctorReport, isSignedIn, planGranted,
  })
  onTestFinished(() => session.dispose())
  return { session, log }
}

// Only the loopback callback is real. All requests to the identity provider are injected.
function callbackPage(authorizationUrl) {
  const params = new URL(authorizationUrl).searchParams
  const callback = new URL(params.get('redirect_uri'))
  callback.search = new URLSearchParams({ state: params.get('state'), code: 'fixture', client_id: clientId })
  const target = manualCallbackUrl(authorizationUrl, callback.href)
  return new Promise((resolve, reject) => {
    get(target, { headers: { 'accept-language': 'zh' }, agent: false }, async response => {
      try {
        let html = ''
        for await (const chunk of response) html += chunk
        resolve(html)
      } catch (error) { reject(error) }
    }).on('error', reject)
  })
}

describe('token endpoint diagnostics', () => {
  it.each([
    [{ error: 'invalid_grant', error_description: 'do not echo this' }, 'invalid_grant'],
    [denied, region],
    [{ error: { type: 'access_denied' } }, 'access_denied'],
    [{ code: 'invalid_client' }, 'invalid_client'],
    [{ error: { code: { invalid: true }, message: 'do not echo this' } }, 'HTTP_403'],
    [{ error: 'Bearer sensitive' }, 'HTTP_403'],
    [{ error: { code: 'sk-secret' } }, 'HTTP_403'],
    [null, 'HTTP_403'],
  ])('extracts a safe code from %j', (body, expected) => {
    const error = new TokenEndpointError(403, body)
    expect(error).toMatchObject({ status: 403, code: expected })
    for (const locale of ['en', 'zh']) {
      const message = localizeError(error, locale)
      expect(message).toContain('HTTP 403')
      expect(message).not.toMatch(/object Object|echo this|sensitive|sk-secret/)
      if (expected !== 'HTTP_403') expect(message).toContain(expected)
    }
  })

  it('keeps a failed registration and reuses it without leaking the error body', async () => {
    const store = await testStore()
    const fetchFn = vi.fn(async () => Response.json(denied, { status: 403 }))
    const { session, log } = sessionFor(store, fetchFn)
    const first = await session.startSignIn()
    expect(new URL(first.authorizationUrl).searchParams.get('client_id')).toBe('dynamic_agent_client')
    const page = await callbackPage(first.authorizationUrl)
    expect(page).toContain('国家或地区')
    expect(page).toContain('HTTP 403')
    expect(page).toContain(region)
    const status = await session.getStatus()
    expect(status).toMatchObject({
      signedIn: false, account: { clientId, registrationOnly: true, scopes: [], planGranted: false },
      attempt: { phase: 'failed', stage: 'exchange', code: region },
    })
    const schema = SIWC_ACCOUNT_REMOTE.descriptors.find(d => d.method === 'getStatus').result.create()
    expect(schema.parse(status)).toMatchObject({ account: { registrationOnly: true } })
    expect(status.attempt.error).toContain('HTTP 403')
    expect(JSON.stringify([page, status, log.mock.calls])).not.toMatch(/object Object|echo this/)
    const doctor = await doctorReport(store)
    expect(doctor.registrations).toMatchObject([{ registrationOnly: true, identityVerified: false, signedIn: false }])
    const report = await discoverSiwc({ store, action: 'status' })
    expect(report.auth.registrationOnly).toBe(true)
    expect(report.summary.zh).toContain('已注册，登录未完成')
    const cli = execFileSync(process.execPath, ['lib/bin.js', 'status', '--lang', 'zh', '--store', store.path], { encoding: 'utf8' })
    expect(cli).toContain('已注册，登录未完成')
    const retry = await session.startSignIn()
    const query = new URL(retry.authorizationUrl).searchParams
    expect(query.get('client_id')).toBe(clientId)
    expect(query.has('agent_name_hint')).toBe(false)
    expect(query.get('state')).not.toBe(new URL(first.authorizationUrl).searchParams.get('state'))
    await session.cancelSignIn(retry.id)
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(await store.accounts()).toHaveLength(1)
  })

  it('preserves credentials on region refusal and clears them on a terminal refresh error', async () => {
    const store = await signedInStore()
    const original = await store.active()
    const refuse = body => refreshAccount(store, clientId, {
      endpoints, fetchFn: async () => Response.json(body, { status: 403 }),
    })
    await expect(refuse(denied)).rejects.toMatchObject({ code: region, status: 403 })
    expect(await store.active()).toEqual(original)
    await expect(refuse({ error: { code: 'refresh_token_invalidated' } })).rejects.toMatchObject({
      code: 'REAUTH_REQUIRED', cause: { code: 'refresh_token_invalidated' },
    })
    const current = await store.active()
    expect(current).toMatchObject({ client_id: clientId, subject: original.subject, scopes: [] })
    expect(isSignedIn(current)).toBe(false)
  })
})

describe('sign-out and immediate sign-in', () => {
  it.each([200, 202, 400])('retains the registration and reports revocation after HTTP %i', async status => {
    const store = await signedInStore()
    const fetchFn = vi.fn(async () => new Response(null, { status }))
    const { session } = sessionFor(store, fetchFn)
    const start = vi.spyOn(session, 'startSignIn')
    const panel = new SiwcAccountController({
      remote: { $mount: async () => async () => {} },
      inject(_, mount) { return { dispose: mount({ remote: { siwcAccount: session } }) } },
    })
    onTestFinished(() => panel.dispose())
    await panel.mounting
    await panel.refresh()
    const state = () => panel.inject().hooks.siwcAccount.getSnapshot()
    expect(state().status.signedIn).toBe(true)
    await panel.signOut()
    expect(fetchFn).toHaveBeenCalledTimes(1)
    expect(fetchFn.mock.calls[0][0]).toBe(endpoints.revocationEndpoint)
    expect(new URLSearchParams(fetchFn.mock.calls[0][1].body).get('client_id')).toBe(clientId)
    expect(state()).toMatchObject({
      signOutRevoked: status === 200,
      status: { signedIn: false, account: { clientId, scopes: [], planGranted: false } },
    })
    if (status === 202) {
      await panel.refresh()
      expect(state().signOutRevoked).toBe(false)
    }
    await panel.signIn()
    expect(start).toHaveBeenCalledWith(clientId)
    expect(state().signOutRevoked).toBeUndefined()
    expect(state().message).toBeUndefined()
    const query = new URL(state().status.attempt.authorizationUrl).searchParams
    expect(query.get('client_id')).toBe(clientId)
    expect(query.has('agent_name_hint')).toBe(false)
    await panel.cancel()
    const after = await session.getStatus()
    expect(after.account.registrationOnly).toBe(false)
    expect(after.signedIn).toBe(false)
  })

  it('does not fall back to registration when the account file cannot be read', async () => {
    const store = await testStore()
    vi.spyOn(store, 'active').mockRejectedValue(new Error('unreadable'))
    const hostId = vi.spyOn(store, 'hostId')
    const { session } = sessionFor(store, vi.fn())
    await expect(session.startSignIn()).rejects.toMatchObject({ code: 'LOGIN_START_FAILED' })
    expect(hostId).not.toHaveBeenCalled()
  })
})
