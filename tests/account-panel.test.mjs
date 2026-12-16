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
    expect(rendered).toContain(messages.stageExchange)
    expect(rendered).toContain(formatMessage(messages.errTokenRegionUnsupported, { code, status: 403 }))
    expect(rendered.split(code)).toHaveLength(2)
    expect(rendered).not.toContain(messages.planReady)
  })

  it.each([true, false])('shows the correct sign-out confirmation for revoked=%s', revoked => {
    const status = { signedIn: false, account: { clientId: 'test' } }
    const rendered = panelText({ status, signOutRevoked: revoked }, messages)
    expect(rendered).toContain(revoked ? messages.signOutRevoked : messages.signOutUnconfirmed)
    expect(rendered).not.toContain(revoked ? messages.signOutUnconfirmed : messages.signOutRevoked)
    expect(rendered).not.toContain(messages.registrationOnly)
  })
})
