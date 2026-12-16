import { execFileSync } from 'node:child_process'
import { generateKeyPairSync, sign } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { get } from 'node:http'
import { join } from 'node:path'
import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { SiwcAccountSession } from '#siwc-lib/core/account/session'
import { ISSUER } from '#siwc-lib/constants'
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
function callbackPage(authorizationUrl, issuedId = clientId) {
  const params = new URL(authorizationUrl).searchParams
  const callback = new URL(params.get('redirect_uri'))
  callback.search = new URLSearchParams({ state: params.get('state'), code: 'fixture', client_id: issuedId })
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

async function mountPanel(session) {
  const panel = new SiwcAccountController({
    remote: { $mount: async () => async () => {} },
    inject(_, mount) { return { dispose: mount({ remote: { siwcAccount: session } }) } },
  })
  onTestFinished(() => panel.dispose())
  await panel.mounting
  await panel.refresh()
  return { panel, state: () => panel.inject().hooks.siwcAccount.getSnapshot() }
}

describe('sign-out and immediate sign-in', () => {
  it.each([200, 202, 400])('retains the registration and reports revocation after HTTP %i', async status => {
    const store = await signedInStore()
    const fetchFn = vi.fn(async () => new Response(null, { status }))
    const { session } = sessionFor(store, fetchFn)
    const start = vi.spyOn(session, 'startSignIn')
    const { panel, state } = await mountPanel(session)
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

describe('creating a new connection from the account panel', () => {
  const nextId = 'oaiapp_new_fixture'
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
  const key = { ...publicKey.export({ format: 'jwk' }), kid: 'fixture' }

  // A short-lived, local test identity exercises the real nonce, audience and signature checks.
  function tokenResponse(url, options = {}) {
    const encode = obj => Buffer.from(JSON.stringify(obj)).toString('base64url')
    const head = encode({ kid: key.kid, alg: 'RS256' })
    const body = encode({
      iss: ISSUER, aud: nextId, nonce: new URL(url).searchParams.get('nonce'),
      sub: 'test-user', exp: Math.floor(Date.now() / 1000) + 60,
    })
    const unsigned = head + '.' + body
    return Response.json({
      access_token: 'new-access', refresh_token: 'new-refresh', scope: 'chatgpt.tokens.use.direct',
      id_token: unsigned + '.' + sign('RSA-SHA256', Buffer.from(unsigned), privateKey).toString('base64url'),
      ...options,
    })
  }

  it('requires confirmation, uses dynamic registration only for the new connection, and can cancel', async () => {
    const store = await testStore()
    const hostId = await store.hostId()
    await store.saveRegistration({ client_id: clientId, ext_agent_host_id: hostId })
    const { session } = sessionFor(store, vi.fn())
    const { panel, state } = await mountPanel(session)
    const launch = vi.spyOn(session, 'startNewSignIn')
    panel.requestNewConnection()
    panel.cancelNewConnection()
    await panel.confirmNewConnection()
    expect(launch).not.toHaveBeenCalled()
    panel.requestNewConnection()
    await panel.confirmNewConnection()
    expect(launch).toHaveBeenCalledWith(clientId)
    const url = new URL(state().status.attempt.authorizationUrl)
    expect(url.searchParams.get('client_id')).toBe('dynamic_agent_client')
    expect(url.searchParams.get('agent_name_hint')).toBe('Example')
    expect(url.searchParams.get('ext_agent_host_id')).toBe(hostId)
    await panel.cancel()
    expect((await store.active()).client_id).toBe(clientId)
    await panel.signIn()
    expect(new URL(state().status.attempt.authorizationUrl).searchParams.get('client_id')).toBe(clientId)
    await panel.cancel()
  })

  it('replaces a partial sign-in without trying to revoke a nonexistent old session', async () => {
    const store = await testStore()
    const hostId = await store.hostId()
    await store.saveRegistration({ client_id: clientId, ext_agent_host_id: hostId })
    let link
    const fetchFn = vi.fn(async url => url === endpoints.jwksUri ? Response.json({ keys: [key] }) : tokenResponse(link))
    const { session } = sessionFor(store, fetchFn)
    const { panel, state } = await mountPanel(session)
    panel.requestNewConnection()
    await panel.confirmNewConnection()
    link = state().status.attempt.authorizationUrl
    await callbackPage(link, nextId)
    await panel.refresh()
    expect(state().status).toMatchObject({
      signedIn: true, account: { clientId: nextId, planGranted: true },
      attempt: { phase: 'succeeded', newConnection: true },
    })
    expect(state().status.attempt.previousSessionRevoked).toBeUndefined()
    expect(await store.hostId()).toBe(hostId)
    expect(fetchFn.mock.calls.some(([url]) => url === endpoints.revocationEndpoint)).toBe(false)
  })

  it('keeps a working session on cancellation and rejects a stale confirmation before opening a browser', async () => {
    const store = await signedInStore()
    const previous = await store.active()
    const fetchFn = vi.fn()
    const { session } = sessionFor(store, fetchFn)
    await expect(session.startNewSignIn('stale')).rejects.toMatchObject({ cause: { code: 'CONNECTION_CHANGED' } })
    const start = await session.startNewSignIn(clientId)
    await expect(session.startNewSignIn(clientId)).rejects.toMatchObject({ code: 'LOGIN_IN_PROGRESS' })
    await session.cancelSignIn(start.id)
    expect(fetchFn).not.toHaveBeenCalled()
    expect(await store.active()).toEqual(previous)
  })

  it.each([200, 400])('switches before revoking the old session and reports HTTP %i', async httpStatus => {
    const store = await signedInStore()
    const hostId = await store.hostId()
    const unrelated = { ...(await store.active()), client_id: 'oaiapp_other', refresh_token: 'other-refresh' }
    await store.saveSignIn(unrelated)
    await store.setActive(clientId)
    let link, whenRevoking
    const fetchFn = vi.fn(async (url, init) => {
      if (url === endpoints.jwksUri) return Response.json({ keys: [key] })
      if (url === endpoints.tokenEndpoint) return tokenResponse(link)
      if (url === endpoints.revocationEndpoint) {
        whenRevoking = { doc: await store.readDocument(), form: Object.fromEntries(new URLSearchParams(init.body)) }
        return new Response(null, { status: httpStatus })
      }
      throw new Error('unexpected request')
    })
    const { session, log } = sessionFor(store, fetchFn)
    link = (await session.startNewSignIn(clientId)).authorizationUrl
    await store.saveTokens(clientId, { access_token: 'rotated-access', refresh_token: 'rotated-refresh' })
    const html = await callbackPage(link, nextId)
    const status = await session.getStatus()
    expect(status).toMatchObject({
      signedIn: true, account: { clientId: nextId, registrationOnly: false, planGranted: true },
      attempt: { phase: 'succeeded', newConnection: true, previousSessionRevoked: httpStatus === 200 },
    })
    expect(html).toContain(httpStatus === 200 ? '已确认结束旧会话' : '尚未确认结束旧会话')
    const schema = SIWC_ACCOUNT_REMOTE.descriptors.find(d => d.method === 'getStatus').result.create()
    expect(schema.parse(status).attempt.previousSessionRevoked).toBe(httpStatus === 200)
    expect(whenRevoking.form).toEqual({ client_id: clientId, token_type_hint: 'refresh_token', token: 'rotated-refresh' })
    expect(whenRevoking.doc.activeClientId).toBe(nextId)
    expect(whenRevoking.doc.accounts[clientId].scopes).toEqual([])
    for (const field of ['access_token', 'refresh_token', 'id_token']) {
      expect(whenRevoking.doc.accounts[clientId]).not.toHaveProperty(field)
    }
    expect(await store.account(unrelated.client_id)).toEqual(unrelated)
    expect(await store.active()).toMatchObject({ refresh_token: 'new-refresh', ext_agent_host_id: hostId })
    expect(JSON.stringify([log.mock.calls, status, html])).not.toMatch(/rotated-refresh|new-refresh|new-access/)
  })

  it.each([
    ['exchange', 'exchange', region],
    ['no plan', 'verify', 'CONNECTION_PLAN_MISSING'],
    ['no refresh token', 'verify', 'CONNECTION_INCOMPLETE'],
    ['invalid identity', 'verify', 'INVALID_ID_TOKEN'],
    ['same registration', 'callback', 'CONNECTION_EXISTS'],
  ])('keeps the original session on %s', async (scenario, stage, code) => {
    const store = await signedInStore()
    const previous = await store.active()
    let link
    const fetchFn = vi.fn(async url => {
      if (url === endpoints.jwksUri) return Response.json({ keys: [key] })
      if (scenario === 'exchange') return Response.json(denied, { status: 403 })
      if (scenario === 'no plan') return tokenResponse(link, { scope: 'openid profile email' })
      if (scenario === 'no refresh token') return tokenResponse(link, { refresh_token: undefined })
      return tokenResponse(link, { id_token: 'invalid' })
    })
    const { session } = sessionFor(store, fetchFn)
    link = (await session.startNewSignIn(clientId)).authorizationUrl
    await callbackPage(link, scenario === 'same registration' ? clientId : nextId)
    expect((await session.getStatus()).attempt).toMatchObject({ phase: 'failed', stage, code })
    expect(await store.active()).toEqual(previous)
    expect(fetchFn.mock.calls.some(([url]) => url === endpoints.revocationEndpoint)).toBe(false)
  })

  it('does not revoke a different connection selected while the browser was open', async () => {
    const store = await signedInStore()
    const previous = await store.active()
    let link
    const fetchFn = vi.fn(async url => url === endpoints.jwksUri ? Response.json({ keys: [key] }) : tokenResponse(link))
    const { session } = sessionFor(store, fetchFn)
    link = (await session.startNewSignIn(clientId)).authorizationUrl
    const other = { ...previous, client_id: 'oaiapp_other' }
    await store.saveSignIn(other)
    await callbackPage(link, nextId)
    expect((await session.getStatus()).attempt.code).toBe('CONNECTION_CHANGED')
    expect(await store.active()).toEqual(other)
    expect(await store.account(clientId)).toEqual(previous)
    expect(fetchFn.mock.calls.some(([url]) => url === endpoints.revocationEndpoint)).toBe(false)
  })
})
