import { describe, expect, it, vi } from 'vitest'
import { formatMessage } from '#siwc-lib/i18n'
import { TokenEndpointError } from '#siwc-lib/errors'
import { SiwcAccountPanel } from '../src/client/card.tsx'
import { en, zh } from '../src/client/locales.ts'

// Render the initial element tree without a DOM. No browser effects run.
vi.mock('react', async importOriginal => ({
  ...await importOriginal(),
  useEffect() {},
  useRef: current => ({ current }),
  useState: value => [value, vi.fn()],
}))

function panelText(state, messages) {
  const t = (key, params) => formatMessage(messages[key], params)
  function text(node) {
    if (Array.isArray(node)) return node.map(text).join(' ')
    if (typeof node === 'string') return node
    return node?.props ? text(node.props.children) : ''
  }
  return text(SiwcAccountPanel({ state, face: {}, t }))
}

describe.each([['zh', zh], ['en', en]])('account panel in %s', (_, messages) => {
  it('counts cached and uncached tokens once each in the displayed hit rate', () => {
    const usage = { requests: 2, inputTokens: 160, cacheReadTokens: 1840, outputTokens: 200 }
    const status = { signedIn: true, account: { planGranted: true, usage } }
    expect(panelText({ status }, messages)).toContain(formatMessage(messages.cacheHitRate, { pct: 92 }))
  })

  it('explains a partial registration and displays the error code once', () => {
    const code = 'unsupported_country_region_territory'
    const error = new TokenEndpointError(403, { error: { code } })
    const status = {
      signedIn: false, account: { registrationOnly: true },
      attempt: { phase: 'failed', stage: 'exchange', code, error: error.message },
    }
    const rendered = panelText({ status }, messages)
    expect(rendered).toContain(messages.registrationOnly)
    expect(rendered).toContain(messages.resumeSignIn)
    expect(rendered).toContain(messages.newConnection)
    expect(rendered).toContain(messages.regionHint)
    expect(rendered).not.toContain(messages.recoveryHint)
    expect(rendered).toContain(messages.stageExchange)
    expect(rendered).toContain(formatMessage(messages.errTokenRegionUnsupported, { code, status: 403 }))
    expect(rendered.split(code)).toHaveLength(2)
    expect(rendered).not.toContain(messages.planReady)
  })

  it('offers a first sign-in only when there is no existing connection', () => {
    const rendered = panelText({ status: { signedIn: false } }, messages)
    expect(rendered).toContain(messages.accountDescription)
    expect(rendered).toContain(messages.signIn)
    expect(rendered).not.toContain(messages.newConnection)
  })

  it('shows recovery advice and requires confirmation before replacing a session', () => {
    const status = { signedIn: true, account: { clientId: 'old', planGranted: true } }
    const current = panelText({ status }, messages)
    expect(current).toContain(messages.managementHint)
    expect(current).toContain(messages.newConnection)
    expect(current).not.toContain(messages.newConnectionConfirm)
    const confirm = panelText({ status, confirmNewFor: 'old' }, messages)
    for (const key of ['newConnectionTitle', 'newConnectionBody', 'newConnectionSession', 'newConnectionConfirm', 'newConnectionCancel']) {
      expect(confirm).toContain(messages[key])
    }
    expect(panelText({ status, confirmNewFor: 'other' }, messages)).not.toContain(messages.newConnectionConfirm)
    const partial = { signedIn: false, account: { clientId: 'old', registrationOnly: true } }
    expect(panelText({ status: partial, confirmNewFor: 'old' }, messages)).not.toContain(messages.newConnectionSession)
  })

  it('shows cleanup progress without offering another login or cancellation', () => {
    const status = { signedIn: true, account: { clientId: 'new' }, attempt: { phase: 'waiting', newConnection: true, stage: 'revoking' } }
    const rendered = panelText({ status }, messages)
    expect(rendered).toContain(messages.endingPreviousSession)
    expect(rendered).not.toContain(messages.newConnection)
    expect(rendered).not.toContain(messages.cancelSignIn)
    expect(rendered).not.toContain(messages.openSignIn)
  })

  it.each([true, false, undefined])('reports a successful switch and previous session outcome %s', previousSessionRevoked => {
    const attempt = { phase: 'succeeded', newConnection: true, previousSessionRevoked }
    const status = { signedIn: true, account: { clientId: 'new', planGranted: true }, attempt }
    const rendered = panelText({ status }, messages)
    const result = previousSessionRevoked === undefined ? 'newConnectionReady'
      : previousSessionRevoked ? 'previousSessionRevoked' : 'previousSessionUnconfirmed'
    expect(rendered).toContain(messages[result])
    expect(rendered).not.toContain(messages.signOutUnconfirmed)
    expect(rendered).not.toContain(messages.registrationOnly)
  })

  it.each([true, false])('shows the correct sign-out confirmation for revoked=%s', revoked => {
    const status = { signedIn: false, account: { clientId: 'test' } }
    const rendered = panelText({ status, signOutRevoked: revoked }, messages)
    expect(rendered).toContain(revoked ? messages.signOutRevoked : messages.signOutUnconfirmed)
    expect(rendered).not.toContain(revoked ? messages.signOutUnconfirmed : messages.signOutRevoked)
    expect(rendered).not.toContain(messages.registrationOnly)
  })
})
