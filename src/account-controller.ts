/**
 * Host Remote for the plugin's file-backed SIWC account lifecycle.
 *
 * M7: the sign-in attempt state machine lives in the host-free core session
 * engine (`core/account/session.ts`). This Typert class is a façade: it wires the
 * real host mechanisms (node:crypto randomUUID, ctx.emit, ctx.logger, oauth
 * login/logout, doctorReport, the store predicates) into the session by reference
 * and keeps the `@Remote` surface and filename (the vitest decorator transform
 * targets `/src/account-controller.ts`).
 */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import type { LoginOptions, LoginResult } from './oauth.ts'
import { deliverLoopbackCallback, ensureAccessToken, fetchModels, login, logout, manualCallbackUrl, modelCatalogEndpoint } from './oauth.ts'
import { SiwcError } from '#siwc-lib/errors'
import type { SiwcAccountStatus, SiwcSignInStart, SiwcSignOutResult } from '#siwc-lib/account-types'
import { mergeCatalogModels } from '#siwc-lib/catalog'
import { doctorReport } from './doctor.ts'
import { AccountsStore, isSignedIn, planGranted } from './store.ts'
import type { CatalogModel, SiwcAccountsStore } from './store.ts'
import { SiwcAccountSession } from '#siwc-lib/core/account/session'

export interface SiwcAccountControllerOptions {
  store: () => AccountsStore
  agentNameHint: () => string
  apiBaseUrl?: () => string | undefined
  refreshCatalog?: () => Promise<CatalogModel[]>
  auth?: { login: (options: LoginOptions) => Promise<LoginResult>; logout: (store: SiwcAccountsStore) => Promise<SiwcSignOutResult> }
}

export class SiwcAccountController extends TypertRemoteService {
  private readonly session: SiwcAccountSession
  constructor(ctx: Context, options: SiwcAccountControllerOptions) {
    super(ctx, 'siwcAccount')
    this.session = new SiwcAccountSession({
      store: options.store,
      agentNameHint: options.agentNameHint,
      auth: options.auth ?? { login, logout: store => logout(store) },
      newId: () => randomUUID(),
      emit: () => this.ctx.emit('llm/adapters-updated'),
      log: (level, text) => this.log(level, text),
      isSignedIn,
      planGranted,
      doctorReport,
      refreshCatalog: async () => {
        const store = options.store()
        const { account, accessToken } = await ensureAccessToken(store)
        const base = options.apiBaseUrl?.()
        const endpoint = modelCatalogEndpoint(base)
        if (options.refreshCatalog !== undefined) {
          const models = await options.refreshCatalog()
          if (models.length === 0 && (account.models?.length ?? 0) > 0) return
          const merged = mergeCatalogModels(account.models, models)
          await store.saveModels(account, endpoint, merged)
          return
        }
        const fetched = await fetchModels(accessToken, { apiBaseUrl: base, etag: account.modelsEtag })
        if (fetched.notModified) {
          const lastGood = account.models ?? []
          await store.saveModels(account, endpoint, lastGood, { etag: fetched.etag })
          return
        }
        if (fetched.models.length === 0 && (account.models?.length ?? 0) > 0) return
        const merged = mergeCatalogModels(account.models, fetched.models)
        await store.saveModels(account, endpoint, merged, { etag: fetched.etag })
      },
    })
  }

  @Remote
  async getStatus(): Promise<SiwcAccountStatus> {
    return this.session.getStatus()
  }

  @Remote
  async refreshCatalog(): Promise<SiwcAccountStatus> {
    return this.session.refreshCatalog()
  }

  @Remote
  async startSignIn(clientId?: string): Promise<SiwcSignInStart> {
    return this.session.startSignIn(clientId)
  }

  @Remote
  async startNewSignIn(currentClientId: string): Promise<SiwcSignInStart> {
    return this.session.startNewSignIn(currentClientId)
  }

  /**
   * Fallback for a browser that cannot reach this host's loopback listener:
   * deliver the pasted callback URL to that listener as a local GET request.
   * The listener still validates state and performs the code exchange, so this
   * method adds no second OAuth path and never sees the authorization code.
   */
  @Remote
  async completeSignIn(attemptId: string, callbackUrl: string): Promise<SiwcAccountStatus> {
    const initial = await this.session.getStatus()
    const attempt = initial.attempt
    if (attempt === undefined || attempt.id !== attemptId || attempt.phase !== 'waiting' || attempt.authorizationUrl === undefined) {
      throw SiwcError.fromKey('attemptAlreadyCompleted', 'LOGIN_ATTEMPT_NOT_ACTIVE')
    }
    const target = manualCallbackUrl(attempt.authorizationUrl, callbackUrl)
    try {
      // This uses a direct loopback HTTP request, not the proxy-aware fetch
      // transport: the authorization code must never leave 127.0.0.1.
      await deliverLoopbackCallback(target)
    } catch {
      const current = await this.session.getStatus()
      if (current.attempt?.id === attemptId && current.attempt.phase !== 'waiting') return current
      throw SiwcError.fromKey('manualCallbackFailed', 'MANUAL_CALLBACK_FAILED')
    }
    // The listener closes its held callback response only after the exchange
    // and account save settle. Report the session's actual outcome.
    const current = await this.session.getStatus()
    if (current.attempt?.id === attemptId && current.attempt.phase === 'waiting') {
      throw SiwcError.fromKey('manualCallbackInvalid', 'MANUAL_CALLBACK_REJECTED')
    }
    return current
  }

  @Remote
  async cancelSignIn(attemptId: string): Promise<SiwcAccountStatus> {
    return this.session.cancelSignIn(attemptId)
  }

  @Remote
  async signOut(): Promise<SiwcSignOutResult> {
    return this.session.signOut()
  }

  /** Token-free diagnostics (same report as `dsh-chatgpt-siwc doctor`). */
  @Remote
  async diagnose(): Promise<Record<string, unknown>> {
    return this.session.diagnose()
  }

  async dispose(): Promise<void> {
    return this.session.dispose()
  }

  private log(level: 'info' | 'warn', text: string): void {
    try {
      const logger = (this.ctx as unknown as { logger?: unknown }).logger
      const fn = logger !== null && typeof logger === 'object' ? Reflect.get(logger, level) : undefined
      if (typeof fn === 'function') fn.call(logger, `dsh-chatgpt-siwc: ${text}`)
    } catch { /* diagnostics never break sign-in */ }
  }
}
