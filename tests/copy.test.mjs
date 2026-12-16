import { describe, expect, it } from 'vitest'
import { errorMessages, localizeError, localizeMessage, matchErrorMessage } from '#siwc-lib/errors'
import { formatMessage } from '#siwc-lib/i18n'
import { en, zh } from '../src/client/locales.ts'
import { cliMessages, localizeReporterLine, reporterMessages } from '../lib/locales/cli.js'
import { pageMessages } from '../lib/locales/pages.js'
import { manualCallbackUrl } from '../lib/oauth.js'
import { errorPage, successPage } from '../lib/pages.js'

const placeholders = text => [...text.matchAll(/\{(\w+)\}/gu)].map(match => match[1]).sort()

describe('English and Chinese plugin copy', () => {
  for (const [surface, messages] of Object.entries({
    card: { en, zh }, cli: cliMessages, progress: reporterMessages, pages: pageMessages,
  })) {
    it(`preserves all keys and placeholders on the ${surface}`, () => {
      expect(Object.keys(messages.zh).sort()).toEqual(Object.keys(messages.en).sort())
      for (const [key, english] of Object.entries(messages.en)) {
        expect(placeholders(messages.zh[key]), key).toEqual(placeholders(english))
      }
    })
  }

  it('recognizes each rendered English error and recovers the parameters', () => {
    for (const [key, template] of Object.entries(errorMessages.en)) {
      const params = Object.fromEntries(placeholders(template).map(name => [name, `test-${name}`]))
      expect(matchErrorMessage(formatMessage(template, params)), key).toEqual({ key, params })
    }
  })

  it('shows plain sign-in errors in both languages and escapes external details', () => {
    const diagnostic = 'Authorization failed: <access_denied>'
    expect(errorPage(diagnostic, 'zh')).toContain('ChatGPT 授权失败（&lt;access_denied&gt;）')
    expect(errorPage(diagnostic, 'en')).toContain('ChatGPT couldn’t authorize this app (&lt;access_denied&gt;)')
    expect(localizeMessage('provider detail', 'zh')).toBe('provider detail')
    expect(localizeMessage('provider detail', 'en')).toBe('provider detail')
  })

  it('distinguishes sign-in from permission to use the plan', () => {
    for (const [locale, messages] of Object.entries({ en, zh })) {
      const ready = successPage(undefined, true, true, locale)
      const missing = successPage(undefined, false, true, locale)
      expect(ready).toContain(messages.planReady)
      expect(missing).not.toContain(messages.planReady)
      expect(missing).toContain(pageMessages[locale].planMissing)
      expect(messages.planMissing).toContain(messages.reauthorize)
    }
  })

  it('explains which address to paste without displaying the submitted code', () => {
    let failure
    try {
      manualCallbackUrl('https://example.org/start', 'http://127.0.0.1:1455/auth/callback?code=private-code')
    } catch (error) {
      failure = error
    }
    expect(failure?.code).toBe('MANUAL_CALLBACK_INVALID')
    for (const locale of ['zh', 'en']) {
      const message = localizeError(failure, locale)
      expect(message).toContain('http://127.0.0.1:')
      expect(message).not.toContain('private-code')
    }
  })

  it('translates sign-in progress and preserves the original login link', () => {
    const params = { email: 'user@example.org', path: '/auth/callback' }
    for (const [key, template] of Object.entries(reporterMessages.en)) {
      const line = formatMessage(template, params)
      expect(localizeReporterLine(line, 'zh')).toBe(formatMessage(reporterMessages.zh[key], params))
    }
    const link = 'https://example.org/authorize?state=sample'
    expect(localizeReporterLine(link, 'zh')).toBe(link)
  })
})
