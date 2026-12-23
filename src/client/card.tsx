/**
 * The ChatGPT SIWC card on the Plugins page: a one-liner for the summary
 * view, the staged configuration form (with its own save) for the page view.
 * The page draws the title, icon, and crumb itself; only a save writes, and
 * leaving the page discards every staged edit.
 *
 * @module dsh-chatgpt-siwc/client/card
 */

// Type-only: the Plugins page's `plugins.bundle.config` SlotMap declaration.
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type { InjectFace, PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { SafeCatalogModel } from '#siwc-lib/account-types'
import { resolveEffectiveContextWindow } from '#siwc-lib/catalog'
import { INSTRUCTIONS_PLACEMENTS, MANAGE_USAGE_URL, RESPONSES_EFFORTS } from '#siwc-lib/constants'
import { SERVICE_TIER_OPTIONS, type SiwcCardFace, type SiwcCardState } from './controller.ts'
import { errorLocaleKey, type SiwcCardLocaleKey } from './locales.ts'

/** Props the renderer binds for this card. */
export type SiwcCardProps =
  PropsRuntime<'plugins.bundle.config'>
  & PropsLocale<'dsh-chatgpt-siwc'>
  & InjectFace<SiwcCardFace>

/** The card's copy reader, narrowed to this card's keys (`{name}` params interpolated by the host). */
import { matchErrorMessage } from '#siwc-lib/locales/errors'

type T = (key: SiwcCardLocaleKey, params?: Record<string, unknown>) => string

function effortLabels(t: T): Record<typeof RESPONSES_EFFORTS[number], string> {
  return {
    none: t('effortNone'), minimal: t('effortMinimal'), low: t('effortLow'), medium: t('effortMedium'),
    high: t('effortHigh'), xhigh: t('effortXHigh'), max: t('effortMax'), ultra: t('effortUltra'),
  }
}

/**
 * The account error line in the active locale: the plugin's own errors render
 * from the registered dictionary; anything else (provider text) as given.
 */
export function accountErrorText(t: T, state: Pick<import('./account-controller.ts').AccountState, 'message' | 'messageKey' | 'messageParams'>): string | undefined {
  if (state.messageKey !== undefined) return t(errorLocaleKey(state.messageKey), state.messageParams)
  return state.message
}

/**
 * Render the card's one-liner or its configuration form, as the Plugins page asks.
 * @param props - the view asked for, locale copy, the form snapshot, and its actions.
 * @returns the one-liner, or the form.
 */
export function SiwcCard(props: SiwcCardProps) {
  const { t } = props
  const state = props.useSiwcCard(snapshot => snapshot)
  const accountState = props.useSiwcAccount(snapshot => snapshot)
  if (props.view === 'summary') return <span>{t('summary')}</span>
  const status = accountState.status
  const hasCatalog = Boolean(status?.signedIn && status.account?.planGranted && status.account.catalog?.length)
  return <>
    <SiwcConfigForm t={t} state={state} face={props} hasCatalog={hasCatalog} />
    <SiwcAccountPanel t={t} state={accountState} config={state} face={props} />
  </>
}

const STAGE_KEYS = { listening: 'stageListening', authorize: 'stageAuthorize', callback: 'stageCallback', registered: 'stageRegistered', exchange: 'stageExchange', verify: 'stageVerify', save: 'stageSave', revoking: 'stageRevoking', done: 'stageDone' } as const
function stageKey(stage: keyof typeof STAGE_KEYS): (typeof STAGE_KEYS)[keyof typeof STAGE_KEYS] { return STAGE_KEYS[stage] ?? 'stageAuthorize' }

export function SiwcAccountPanel({ t, state, config, face }: { t: T; state: import('./account-controller.ts').AccountState; config: SiwcCardState; face: SiwcCardProps }) {
  const status = state.status
  const pending = status?.attempt?.phase === 'waiting'
  const [pastedCallbackUrl, setPastedCallbackUrl] = useState('')
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const signInUrlInput = useRef<HTMLInputElement>(null)
  const attemptId = status?.attempt?.id
  useEffect(() => {
    setPastedCallbackUrl('')
    setCopyState('idle')
  }, [attemptId])
  const copySignInUrl = async (): Promise<void> => {
    const url = status?.attempt?.authorizationUrl
    if (url === undefined) return
    try {
      if (typeof navigator === 'undefined' || navigator.clipboard?.writeText === undefined) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
      signInUrlInput.current?.focus()
      signInUrlInput.current?.select()
    }
  }

  const failure = status?.attempt?.phase === 'failed' ? matchErrorMessage(status.attempt.error ?? '') : undefined
  const registrationOnly = !status?.signedIn && status?.account?.registrationOnly
  const badge = status?.signedIn ? t('connected') : registrationOnly ? t('registrationOnly') : t('disconnected')
  const signInLabel = status?.signedIn ? t('reauthorize') : registrationOnly ? t('resumeSignIn') : t('signIn')
  const confirmingNew = !!state.confirmNewFor && state.confirmNewFor === status?.account?.clientId
  const confirming = confirmingNew || state.confirmSignOut
  const switching = status?.attempt?.newConnection
  const revoked = status?.attempt?.previousSessionRevoked
  const finishing = status?.attempt?.stage === 'save' || status?.attempt?.stage === 'revoking'
  return <section className="siwc-account" aria-label={t('accountTitle')}>
    <header>
      <h3>{t('accountTitle')}</h3>
      <span className={status?.signedIn ? 'siwc-account-badge is-connected' : 'siwc-account-badge'}>{badge}</span>
    </header>
    {!status?.signedIn && !pending && !confirming ? <p>{t('accountDescription')}</p> : null}
    {state.loading ? <p role="status">{t('loading')}</p> : null}
    {registrationOnly && !pending && !confirming ? <p role="status">{t('registrationHint')}</p> : null}
    {switching && status?.attempt?.phase === 'succeeded' && status.signedIn
      ? revoked === false
        ? <p role="alert" className="siwc-signout-warning">{t('previousSessionUnconfirmed')}</p>
        : <p role="status">{t(revoked ? 'previousSessionRevoked' : 'newConnectionReady')}</p>
      : null}
    {!status?.signedIn && !pending && state.signOutRevoked !== undefined
      ? state.signOutRevoked
        ? <p role="status">{t('signOutRevoked')}</p>
        : <p role="alert" className="siwc-signout-warning">{t('signOutUnconfirmed')}</p>
      : null}
    {status?.signedIn ? <div className="siwc-account-identity"><strong>{status.account?.name || status.account?.email || t('connected')}</strong>{status.account?.email && status.account.name ? <span>{status.account.email}</span> : null}<span>{status.account?.planGranted ? t('planReady') : t('planMissing')}</span></div> : null}

    {status?.signedIn && status.account?.usage ? (() => {
      const usage = status.account.usage
      const totalInput = usage.inputTokens + usage.cacheReadTokens
      const cacheHitPct = totalInput > 0 ? Math.round((usage.cacheReadTokens / totalInput) * 100) : 0
      return (
        <p className="siwc-account-usage">
          {t('localBurn', { requests: usage.requests, input: usage.inputTokens, cached: usage.cacheReadTokens, output: usage.outputTokens })}{' '}
          <span className="siwc-cache-hit">{t('cacheHitRate', { pct: cacheHitPct })}</span>{' '}
          <span>{t('localBurnNote')}</span>{' '}
          <a href={MANAGE_USAGE_URL} target="_blank" rel="noreferrer">{t('manageUsage')}</a>
        </p>
      )
    })() : null}
    {pending ? (
      <div className="siwc-account-pending">
        <p role="status">{status?.attempt?.stage === 'revoking' ? t('endingPreviousSession')
          : !status?.attempt?.authorizationUrl ? t('finalizingSignIn')
          : t(switching ? 'newConnectionWaiting' : 'waitingForSignIn')}</p>
        {status?.attempt?.authorizationUrl ? (
          <>
            <a href={status.attempt.authorizationUrl} target="_blank" rel="noreferrer">{t('openSignIn')}</a>
            <div className="siwc-manual">
              <strong>{t('manualSignInTitle')}</strong>
              <p>{t('manualSignInBody')}</p>
              <label className="siwc-label" htmlFor="siwc-signin-url">{t('signInUrlLabel')}</label>
              <div className="siwc-url-row">
                <input
                  id="siwc-signin-url"
                  ref={signInUrlInput}
                  className="siwc-input siwc-url-input"
                  type="text"
                  readOnly
                  value={status.attempt.authorizationUrl}
                  onFocus={event => { event.currentTarget.select() }}
                />
                <button type="button" onClick={() => { void copySignInUrl() }} disabled={state.busy}>
                  {copyState === 'copied' ? t('copiedSignInUrl') : t('copySignInUrl')}
                </button>
              </div>
              {copyState === 'failed' ? <p role="status" className="siwc-account-error">{t('copySignInUrlFailed')}</p> : null}
              <label className="siwc-label" htmlFor="siwc-callback-url">{t('manualCallbackLabel')}</label>
              <textarea
                id="siwc-callback-url"
                className="siwc-textarea"
                rows={2}
                value={pastedCallbackUrl}
                placeholder={t('manualCallbackPlaceholder')}
                spellCheck={false}
                autoComplete="off"
                onChange={event => { setPastedCallbackUrl(event.target.value) }}
              />
              <p className="siwc-hint">{t('manualCallbackHint')}</p>
              <button
                type="button"
                onClick={() => { face.completeSignIn(pastedCallbackUrl.trim()) }}
                disabled={state.busy || pastedCallbackUrl.trim() === ''}
              >
                {state.busy ? t('working') : t('completeSignIn')}
              </button>
            </div>
          </>
        ) : null}
        {!finishing ? <button type="button" onClick={face.cancel} disabled={state.busy}>{t('cancelSignIn')}</button> : null}
      </div>
    ) : null}
    {status?.attempt?.phase === 'failed' && !state.message && !state.messageKey ? <p role="alert" className="siwc-account-error">{failure ? t(errorLocaleKey(failure.key), failure.params) : t('signInFailed')}</p> : null}
    {status?.attempt?.phase === 'failed' && status.attempt.stage ? <p className="siwc-account-stage">{t('failedAt', { stage: t(stageKey(status.attempt.stage)) })}{status.attempt.code && !failure?.params.code && failure?.key !== 'tokenHttpError' ? ` · ${status.attempt.code}` : ''}</p> : null}
    {state.message || state.messageKey ? <p role="alert" className="siwc-account-error">{accountErrorText(t, state)}</p> : null}
    {status?.account && !pending && !confirming ? <p className="siwc-recovery-hint">
      {t(failure?.key === 'tokenRegionUnsupported' ? 'regionHint'
        : status.signedIn && status.account.planGranted ? 'managementHint' : 'recoveryHint')}
    </p> : null}
    {confirmingNew && !pending ? (
      <div className="siwc-connection-confirm" role="group" aria-label={t('newConnectionTitle')}>
        <strong>{t('newConnectionTitle')}</strong>
        <p>{t('newConnectionBody')}</p>
        {status?.signedIn ? <p>{t('newConnectionSession')}</p> : null}
        <div className="siwc-connection-actions">
          <button type="button" onClick={face.cancelNewConnection} disabled={state.busy}>{t('newConnectionCancel')}</button>
          <button type="button" onClick={face.confirmNewConnection} disabled={state.busy}>{t('newConnectionConfirm')}</button>
        </div>
      </div>
    ) : null}
    {state.confirmSignOut ? <div className="siwc-signout-confirm"><strong>{t('signOutConfirmTitle')}</strong><p>{t('signOutConfirmBody')}</p><button onClick={face.cancelSignOut}>{t('keepConnected')}</button><button onClick={face.signOut} disabled={state.busy}>{t('signOut')}</button></div> : null}
    <footer>
      {status?.account?.accessTokenExpiresAt ? <span>{t('tokenRefreshes')} <time dateTime={status.account.accessTokenExpiresAt}>{new Date(status.account.accessTokenExpiresAt).toLocaleString()}</time></span> : null}
      <button type="button" onClick={face.refresh} disabled={state.loading || state.busy}>{t('refresh')}</button>
      {!pending && !confirming && (!status?.signedIn || status.account) ? (
        <div className="siwc-connection-actions">
          <button type="button" onClick={face.signIn} disabled={state.loading || state.busy}>{state.busy ? t('working') : signInLabel}</button>
          {status?.account ? <button type="button" onClick={face.requestNewConnection} disabled={state.loading || state.busy}>{t('newConnection')}</button> : null}
          {status?.signedIn ? <button type="button" onClick={face.requestSignOut} disabled={state.busy}>{t('signOut')}</button> : null}
        </div>
      ) : null}
    </footer>
    {status?.signedIn && status.account?.usageWindow != null ? <UsageWindowPanel t={t} window={status.account.usageWindow} /> : null}
    {status?.signedIn && status.account?.planGranted ? (
      <div className="siwc-catalog" id="siwc-model-list">
        <div className="siwc-catalog-head">
          <div>
            <strong>{t('catalogTitle')}</strong>
            {status.account.catalogUpdatedAt ? <span className="siwc-catalog-updated"> · {t('catalogUpdatedAt', { time: new Date(status.account.catalogUpdatedAt).toLocaleString() })}</span> : null}
          </div>
          <button type="button" onClick={face.refreshCatalog} disabled={state.loading || state.busy || pending || confirming}>{t('refreshCatalog')}</button>
        </div>
        {status.account.catalog && status.account.catalog.length > 0 ? <>
          <p className="siwc-hint" id="siwc-context-hint">{t('catalogContextHint')}</p>
          {config.overrides === undefined ? <p className="siwc-account-error" role="alert">
            <a href="#dsh-siwc-model-overrides">{t('catalogFixJson')}</a>
          </p> : null}
          <ModelCatalogTable t={t} models={status.account.catalog} config={config} edit={face.editModelContext} />
          {config.available && config.writable ? <SaveSettings t={t} state={config} face={face} catalog /> : null}
        </> : <p className="siwc-catalog-empty">{t('catalogEmpty')}</p>}
      </div>
    ) : null}
  </section>
}

interface WindowEditorProps {
  t: T
  config: SiwcCardState
  edit: SiwcCardFace['editModelContext']
}

function ModelCatalogTable({ t, models, config, edit }: WindowEditorProps & { models: SafeCatalogModel[] }) {
  const levels: Record<string, string> = effortLabels(t)
  return <div className="siwc-catalog-scroll">
    <table className="siwc-catalog-table">
      <thead>
        <tr>
          <th>{t('catalogColModel')}</th>
          <th>{t('catalogColWindow')}</th>
          <th>{t('catalogColContext')}</th>
          <th>{t('catalogColMaxContext')}</th>
          <th>{t('catalogColEfforts')}</th>
          <th>{t('catalogColTier')}</th>
        </tr>
      </thead>
      <tbody>
        {models.map(model => (
          <tr key={model.slug}>
            <td><code>{model.slug}</code>{model.displayName !== model.slug ? <div className="siwc-hint">{model.displayName}</div> : null}</td>
            <td><ModelContextField t={t} model={model} config={config} edit={edit} /></td>
            <td className="siwc-tokens">{model.contextWindow?.toLocaleString() ?? '—'}</td>
            <td className="siwc-tokens">{model.maxContextWindow?.toLocaleString() ?? '—'}</td>
            <td>{model.efforts.length > 0 ? model.efforts.map(id => Object.hasOwn(levels, id) ? levels[id] : id).join(', ') : '—'}</td>
            <td>
              {model.fastAvailable ? <span className="siwc-tier-badge">{t('catalogFastBadge')}</span> : null}
              {model.visibility === 'hide' ? <span className="siwc-hidden-badge">{t('catalogHiddenBadge')}</span> : null}
              {!model.fastAvailable && model.visibility !== 'hide' ? '—' : null}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
}

function ModelContextField({ t, model, config, edit }: WindowEditorProps & { model: SafeCatalogModel }) {
  const slug = model.slug
  const value = config.overrides?.[slug]?.contextWindow
  const invalid = typeof value === 'string'
  const inherited = value === undefined && config.budget !== undefined
  const requested = invalid ? undefined : value ?? config.budget
  const effective = resolveEffectiveContextWindow(model, requested)
  const disabled = !config.available || !config.writable || config.saving || config.overrides === undefined
  const noteId = `siwc-window-${slug}`
  let note = inherited && config.overrides ? t('catalogInherited') : null
  if (invalid) note = t('invalidContextBudget')
  else if (config.overrides && effective !== undefined && requested !== undefined && requested > effective) {
    note = t(inherited ? 'catalogGlobalCapped' : 'catalogCapped', { tokens: effective.toLocaleString() })
  }
  return <>
    <div className="siwc-window">
      <input
        className="siwc-input siwc-tokens" type="text" inputMode="numeric" autoComplete="off"
        aria-label={t('catalogWindowLabel', { model: slug })}
        aria-describedby={`siwc-context-hint ${noteId}`}
        aria-invalid={invalid}
        value={value ?? ''} disabled={disabled}
        placeholder={config.overrides === undefined ? '—' : effective?.toLocaleString() ?? '—'}
        onChange={event => edit(slug, event.currentTarget.value)}
      />
      {value !== undefined ? <button type="button" className="siwc-reset" disabled={disabled}
        aria-label={t('catalogResetWindow', { model: slug })} onClick={() => edit(slug, '')}>{t('reset')}</button> : null}
    </div>
    <div id={noteId} className={invalid ? 'siwc-invalid' : 'siwc-hint'}>{note}</div>
  </>
}

/** Both save buttons commit the same staged settings, including any JSON edits. */
function SaveSettings({ t, state, face, catalog }: {
  t: T; state: SiwcCardState; face: SiwcCardProps; catalog?: boolean
}) {
  const blocked = !state.writable || !state.dirty || state.invalid || state.saving
  return <div className="siwc-footer">
    <button type="button" className="siwc-save" disabled={blocked} onClick={face.save}>
      {t(state.saving ? 'saving' : catalog ? 'saveAll' : 'save')}
    </button>
    {state.failed ? <span className="siwc-failed" role="status">{t('saveFailed')}</span> : null}
    {state.invalid ? <span className="siwc-invalid" role="alert">
      {state.invalidWindows.length ? t('invalidWindows', { models: state.invalidWindows.join(', ') }) : t('fixSettings')}
    </span> : null}
    {state.invalidWindows.length > 0 && state.writable ? <button type="button" className="siwc-reset"
      onClick={() => state.invalidWindows.forEach(slug => face.editModelContext(slug, ''))}>{t('clearInvalidWindows')}</button> : null}
    {!state.saving && !state.failed && !state.invalid ? <span className="siwc-hint" role="status">
      {state.saved ? t('saved') : state.dirty ? t('unsaved') : null}
    </span> : null}
  </div>
}

/** The staged form: read-only notice, fields, sign-in note, and the save. */
function SiwcConfigForm(props: { t: T; state: SiwcCardState; face: SiwcCardProps; hasCatalog: boolean }) {
  const { t, state } = props
  const discard = useRef(props.face.discard)
  discard.current = props.face.discard
  useEffect(() => () => { discard.current() }, [])
  if (!state.available) {
    return <p className="siwc-unavailable" role="status">{t('unavailable')}</p>
  }
  const disabled = !state.writable || state.saving
  return (
    <div className="siwc-form">
      {!state.writable ? <p className="siwc-readonly" role="status">{t('readOnly')}</p> : null}
      <ValueField
        id="dsh-siwc-provider"
        label={t('providerLabel')}
        hint={t('providerHint')}
        state={state.provider}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('provider', text) }}
        onReset={() => { props.face.resetField('provider') }}
      />
      <ValueField
        id="dsh-siwc-agent-name"
        label={t('agentNameHintLabel')}
        hint={t('agentNameHintHint')}
        state={state.agentNameHint}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('agentNameHint', text) }}
        onReset={() => { props.face.resetField('agentNameHint') }}
      />
      <SelectField
        id="dsh-siwc-effort"
        label={t('effortLabel')}
        hint={t('effortHint')}
        defaultLabel={t('effortDefault')}
        options={RESPONSES_EFFORTS}
        optionLabels={effortLabels(t)}
        state={state.reasoningEffort}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('reasoningEffort', text) }}
        onReset={() => { props.face.resetField('reasoningEffort') }}
      />
      <SelectField
        id="dsh-siwc-instructions-placement"
        label={t('placementLabel')}
        hint={t('placementHint')}
        defaultLabel={t('serviceTierDefault')}
        options={INSTRUCTIONS_PLACEMENTS}
        optionLabels={{
          auto: t('placementAuto'),
          instructions: t('placementInstructions'),
          developer: t('placementDeveloper'),
        }}
        state={state.instructionsPlacement}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('instructionsPlacement', text) }}
        onReset={() => { props.face.resetField('instructionsPlacement') }}
      />
      <SelectField
        id="dsh-siwc-service-tier"
        label={t('serviceTierLabel')}
        hint={t('serviceTierHint')}
        defaultLabel={t('serviceTierDefault')}
        options={SERVICE_TIER_OPTIONS}
        optionLabels={{
          default: t('serviceTierOptionDefault'),
          priority: t('serviceTierOptionPriority'),
        }}
        state={state.serviceTier}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('serviceTier', text) }}
        onReset={() => { props.face.resetField('serviceTier') }}
      />
      <ValueField
        id="dsh-siwc-context-budget"
        label={t('contextBudgetLabel')}
        hint={<>{t('contextBudgetHint')} {props.hasCatalog ? <a href="#siwc-model-list">{t('catalogJump')}</a> : null}</>}
        state={state.contextBudget}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidContextBudget')}
        onEdit={text => { props.face.edit('contextBudget', text) }}
        onReset={() => { props.face.resetField('contextBudget') }}
      />
      <BooleanField
        id="dsh-siwc-include-hidden"
        label={t('includeHiddenModelsLabel')}
        hint={t('includeHiddenModelsHint')}
        state={state.includeHiddenModels}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('includeHiddenModels', text) }}
        onReset={() => { props.face.resetField('includeHiddenModels') }}
      />
      <TextareaField
        id="dsh-siwc-model-overrides"
        label={t('modelOverridesLabel')}
        hint={t('modelOverridesHint')}
        state={state.modelOverrides}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidModelOverrides')}
        onEdit={text => { props.face.edit('modelOverrides', text) }}
        onReset={() => { props.face.resetField('modelOverrides') }}
      />
      <ValueField
        id="dsh-siwc-api-base"
        label={t('apiBaseUrlLabel')}
        hint={t('apiBaseUrlHint')}
        state={state.apiBaseUrl}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('apiBaseUrl', text) }}
        onReset={() => { props.face.resetField('apiBaseUrl') }}
      />
      <ValueField
        id="dsh-siwc-store-path"
        label={t('storePathLabel')}
        hint={t('storePathHint')}
        state={state.storePath}
        disabled={disabled}
        overriddenLabel={t('overridden')}
        resetLabel={t('reset')}
        invalidLabel={t('invalidText')}
        onEdit={text => { props.face.edit('storePath', text) }}
        onReset={() => { props.face.resetField('storePath') }}
      />
      <div className="siwc-signin">
        <h3>{t('signInTitle')}</h3>
        <p>{t('signInBody')}</p>
        <p><a href={MANAGE_USAGE_URL} target="_blank" rel="noreferrer">{t('manageUsage')}</a></p>
      </div>
      <SaveSettings t={t} state={state} face={props.face} />
    </div>
  )
}

/** What every field control needs regardless of its input kind. */
interface FieldControlProps {
  /** Stable id associating the label with its control. */
  id: string
  /** Visible label. */
  label: string
  /** Explanation rendered under the control (shown in place of it while invalid). */
  hint: ReactNode
  /** The field's staged state. */
  state: SiwcCardState['provider']
  /** Disables every control (read-only document, or an unavailable namespace). */
  disabled: boolean
  /** Copy for the overridden badge. */
  overriddenLabel: string
  /** Copy for the reset control. */
  resetLabel: string
  /** Copy shown in place of the hint while the draft is invalid. */
  invalidLabel: string
  /** Stage draft text. */
  onEdit: (text: string) => void
  /** Stage a clear so the field re-inherits the composition layer. */
  onReset: () => void
}

/** A staged text field: label, override badge with reset, control, and hint. */
function ValueField(props: FieldControlProps) {
  return (
    <div className="siwc-field">
      <div className="siwc-head">
        <label className="siwc-label" htmlFor={props.id}>{props.label}</label>
        {props.state.overridden
          ? (
            <span className="siwc-badges">
              <span className="siwc-badge">{props.overriddenLabel}</span>
              <button type="button" className="siwc-reset" disabled={props.disabled} onClick={props.onReset}>
                {props.resetLabel}
              </button>
            </span>
          )
          : null}
      </div>
      <input
        id={props.id}
        className="siwc-input"
        type="text"
        {...props.state.invalid ? { 'aria-invalid': true } : {}}
        value={props.state.text}
        disabled={props.disabled}
        onChange={event => { props.onEdit(event.target.value) }}
      />
      <p className={props.state.invalid ? 'siwc-invalid' : 'siwc-hint'}>
        {props.state.invalid ? props.invalidLabel : props.hint}
      </p>
    </div>
  )
}

/** A staged select field: the accepted options plus the composition default. */
function SelectField(props: FieldControlProps & {
  /** Copy for the composition-default option. */
  defaultLabel: string
  /** The values this field accepts. */
  options: readonly string[]
  /** Optional display labels keyed by option value. */
  optionLabels?: Readonly<Record<string, string>>
}) {
  const text = props.state.text
  return (
    <div className="siwc-field">
      <div className="siwc-head">
        <label className="siwc-label" htmlFor={props.id}>{props.label}</label>
        {props.state.overridden
          ? (
            <span className="siwc-badges">
              <span className="siwc-badge">{props.overriddenLabel}</span>
              <button type="button" className="siwc-reset" disabled={props.disabled} onClick={props.onReset}>
                {props.resetLabel}
              </button>
            </span>
          )
          : null}
      </div>
      <select
        id={props.id}
        className="siwc-select"
        value={text}
        disabled={props.disabled}
        {...props.state.invalid ? { 'aria-invalid': true } : {}}
        onChange={event => { props.onEdit(event.target.value) }}
      >
        <option value="">{props.defaultLabel}</option>
        {props.options.map(option => <option key={option} value={option}>{props.optionLabels?.[option] ?? option}</option>)}
        {text !== '' && !props.options.includes(text)
          ? <option value={text}>{text}</option>
          : null}
      </select>
      <p className={props.state.invalid ? 'siwc-invalid' : 'siwc-hint'}>
        {props.state.invalid ? props.invalidLabel : props.hint}
      </p>
    </div>
  )
}

/** A staged boolean toggle field. */
function BooleanField(props: FieldControlProps) {
  const checked = props.state.text === 'true'
  return (
    <div className="siwc-field">
      <div className="siwc-head">
        <label className="siwc-label siwc-toggle" htmlFor={props.id}>
          <input
            id={props.id}
            type="checkbox"
            checked={checked}
            disabled={props.disabled}
            onChange={event => { props.onEdit(event.target.checked ? 'true' : 'false') }}
          />
          <span>{props.label}</span>
        </label>
        {props.state.overridden
          ? (
            <span className="siwc-badges">
              <span className="siwc-badge">{props.overriddenLabel}</span>
              <button type="button" className="siwc-reset" disabled={props.disabled} onClick={props.onReset}>
                {props.resetLabel}
              </button>
            </span>
          )
          : null}
      </div>
      <p className={props.state.invalid ? 'siwc-invalid' : 'siwc-hint'}>
        {props.state.invalid ? props.invalidLabel : props.hint}
      </p>
    </div>
  )
}

/** A staged JSON textarea field with validation and reset. */
function TextareaField(props: FieldControlProps) {
  return (
    <div className="siwc-field">
      <div className="siwc-head">
        <label className="siwc-label" htmlFor={props.id}>{props.label}</label>
        {props.state.overridden
          ? (
            <span className="siwc-badges">
              <span className="siwc-badge">{props.overriddenLabel}</span>
              <button type="button" className="siwc-reset" disabled={props.disabled} onClick={props.onReset}>
                {props.resetLabel}
              </button>
            </span>
          )
          : null}
      </div>
      <textarea
        id={props.id}
        className="siwc-textarea"
        rows={4}
        {...props.state.invalid ? { 'aria-invalid': true } : {}}
        value={props.state.text}
        disabled={props.disabled}
        onChange={event => { props.onEdit(event.target.value) }}
      />
      <p className={props.state.invalid ? 'siwc-invalid' : 'siwc-hint'}>
        {props.state.invalid ? props.invalidLabel : props.hint}
      </p>
    </div>
  )
}

function formatBucketSummary(t: T, bucket: { usedPercent?: number; windowMinutes?: number; resetAfterSeconds?: number; resetAt?: string }): string {
  const parts: string[] = []
  if (bucket.usedPercent !== undefined) parts.push(t('usageWindowUsed', { pct: Math.round(bucket.usedPercent) }))
  if (bucket.windowMinutes !== undefined) parts.push(t('usageWindowMinutes', { minutes: bucket.windowMinutes }))
  if (bucket.resetAfterSeconds !== undefined) parts.push(t('usageWindowReset', { seconds: bucket.resetAfterSeconds }))
  else if (bucket.resetAt !== undefined) parts.push(bucket.resetAt)
  return parts.join(' · ') || '—'
}

function UsageWindowPanel({ t, window: win }: { t: T; window: NonNullable<NonNullable<import('#siwc-lib/account-types').SiwcAccountStatus['account']>['usageWindow']> }) {
  const headerEntries = Object.entries(win.headers)
  return (
    <div className="siwc-usage-window">
      <div className="siwc-usage-window-head">
        <strong>{t('usageWindowTitle')}</strong>
        <span>{t('usageWindowCaptured', { time: new Date(win.capturedAt).toLocaleString() })}</span>
      </div>
      <div className="siwc-usage-window-grid">
        {win.primary ? <div><span>{t('usageWindowPrimary')}</span> · <span>{formatBucketSummary(t, win.primary)}</span></div> : null}
        {win.secondary ? <div><span>{t('usageWindowSecondary')}</span> · <span>{formatBucketSummary(t, win.secondary)}</span></div> : null}
        {!win.primary && !win.secondary && headerEntries.length > 0
          ? headerEntries.map(([k, v]) => <div key={k}><code>{k}</code> <span>{v}</span></div>)
          : null}
      </div>
    </div>
  )
}
