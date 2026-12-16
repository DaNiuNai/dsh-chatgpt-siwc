/**
 * The official Sign in with ChatGPT open-source flow, end to end:
 *
 * 1. Dynamic registration — first sign-in for an account starts with
 *    `client_id=dynamic_agent_client`, this host's stable
 *    `ext_agent_host_id`, and `agent_name_hint`. The callback returns
 *    the issued `oaiapp_…` client id; that id (never the placeholder)
 *    is saved with the account and used for the code exchange and all
 *    later refreshes and reauthorizations.
 * 2. Authorization-code + PKCE (S256) against a loopback listener on
 *    `127.0.0.1` (path `/auth/callback`; `localhost` is not accepted).
 *    Fresh `state` and `nonce` per attempt.
 * 3. Code exchange at the token endpoint with the issued client id,
 *    the PKCE verifier, the exact same redirect URI, and
 *    `resource=https://api.openai.com/v1`. No client secret.
 * 4. ID-token verification (JWKS, issuer, audience, nonce), then the
 *    granted scopes decide whether plan usage is enabled — identity
 *    alone never does.
 * 5. Refresh: standard OAuth refresh near expiry, serialized per
 *    account, rotating tokens replaced together. Revocation on
 *    sign-out uses the discovery document's `revocation_endpoint`.
 *
 * Endpoints are read from the OIDC discovery document, with the
 * documented production values as fallback. A document that does not name
 * the pinned issuer, or that places any endpoint off the issuer origin, is
 * not used. Control-plane requests refuse redirects.
 *
 * @module dsh-chatgpt-siwc/oauth
 */
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { get as httpGet, createServer } from 'node:http';
import { resolve as resolvePath } from 'node:path';
import { tokenApiUrl } from "./api-origin.js";
import { ALL_SCOPES, API_BASE_URL, CALLBACK_DEADLINE_MS, CALLBACK_PATH, DISCOVERY_URL, DYNAMIC_CLIENT_ID, FALLBACK_ENDPOINTS, HTTP_TIMEOUT_MS, ISSUER, PLAN_SCOPE, PREFERRED_CALLBACK_PORT, REFRESH_SKEW_MS, RESOURCE, RESPONSES_EFFORTS, } from '#siwc-lib/constants';
import { SiwcError, TokenEndpointError, describeSubscriptionError, requiresReauthentication } from '#siwc-lib/errors';
import { verifyIdToken } from "./jwt.js";
import { errorPage, pageLocale, successPage, waitingPage } from "./pages.js";
import { formatMessage } from '#siwc-lib/i18n';
import { reporterEn } from "./locales/cli.js";
import { applyTokens, clearTokenFields, isSignedIn, planGranted } from "./store.js";
let discoveryCache;
const DISCOVERY_TTL_MS = 60 * 60 * 1000;
/** Resolve the live endpoints from the discovery document (cached), falling back to the documented values. */
export async function discoverEndpoints(overrides) {
    if (overrides?.endpoints !== undefined)
        return overrides.endpoints;
    const fetchFn = timedFetch(overrides?.fetchFn ?? fetch, undefined, overrides?.httpTimeoutMs);
    const now = Date.now();
    if (discoveryCache !== undefined && now - discoveryCache.fetchedAt < DISCOVERY_TTL_MS) {
        return discoveryCache.endpoints;
    }
    try {
        const response = await fetchFn(DISCOVERY_URL);
        if (!response.ok)
            throw new Error(`HTTP ${response.status}`);
        const doc = (await response.json());
        // The document must name this issuer, and every endpoint it supplies must
        // live on the issuer's own origin: a tampered or misrouted document can
        // never move the code/refresh-token exchange, the JWKS, or revocation
        // elsewhere. A document that fails either check is not used at all.
        if (doc['issuer'] !== ISSUER)
            throw new Error('discovery issuer mismatch');
        const endpoints = {
            authorizationEndpoint: issuerEndpoint(doc['authorization_endpoint'], FALLBACK_ENDPOINTS.authorizationEndpoint),
            tokenEndpoint: issuerEndpoint(doc['token_endpoint'], FALLBACK_ENDPOINTS.tokenEndpoint),
            jwksUri: issuerEndpoint(doc['jwks_uri'], FALLBACK_ENDPOINTS.jwksUri),
            ...(doc['revocation_endpoint'] === undefined
                ? {}
                : { revocationEndpoint: issuerEndpoint(doc['revocation_endpoint'], undefined) }),
        };
        discoveryCache = { endpoints, fetchedAt: now };
        return endpoints;
    }
    catch {
        return { ...FALLBACK_ENDPOINTS };
    }
}
const ISSUER_ORIGIN = new URL(ISSUER).origin;
/** An absent endpoint takes its documented fallback; a present one must be an issuer-origin URL. */
function issuerEndpoint(value, fallback) {
    if (value === undefined || value === null || value === '') {
        if (fallback === undefined)
            throw new Error('discovery endpoint missing');
        return fallback;
    }
    if (typeof value !== 'string')
        throw new Error('discovery endpoint is not a string');
    const url = new URL(value);
    if (url.origin !== ISSUER_ORIGIN || url.username !== '' || url.password !== '') {
        throw new Error('discovery endpoint is not on the issuer origin');
    }
    return value;
}
function base64url(bytes) {
    return bytes.toString('base64url');
}
/** Caller cancellation combined with the control-plane per-call timeout. */
function boundedSignal(signal) {
    return AbortSignal.any([...signal === undefined ? [] : [signal], AbortSignal.timeout(HTTP_TIMEOUT_MS)]);
}
/** One fetch bound to caller cancellation and the control-plane timeout. */
function timedFetch(fetchFn, signal, timeoutMs = HTTP_TIMEOUT_MS) {
    if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > HTTP_TIMEOUT_MS)
        throw new RangeError('invalid control-plane deadline');
    return async (input, init) => {
        const caller = init?.signal ?? signal;
        const deadline = AbortSignal.timeout(timeoutMs);
        try {
            return await fetchFn(input, { ...init, signal: AbortSignal.any([...(caller ? [caller] : []), deadline]) });
        }
        catch (error) {
            if (deadline.aborted && !caller?.aborted)
                throw new SiwcError('ChatGPT connection timed out. Check your network and retry; the saved account was not changed.', 'NETWORK_TIMEOUT');
            throw error;
        }
    };
}
/** Open an https URL in the desktop browser; failures are reported, never fatal. */
export function openUrlInBrowser(url, reporter) {
    if (!url.startsWith('https://')) {
        reporter?.line(reporterEn.refuseNonHttps);
        return;
    }
    if (reporter?.openUrl !== undefined) {
        try {
            reporter.openUrl(url);
        }
        catch { /* the URL is also printed */ }
        return;
    }
    const command = process.platform === 'darwin' ? 'open'
        : process.platform === 'win32' ? 'rundll32.exe' : 'xdg-open';
    const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', url] : [url];
    try {
        const child = spawn(command, args, { stdio: 'ignore', detached: true });
        child.once('error', () => { });
        child.unref();
    }
    catch { /* manual URL already printed */ }
}
/** Build the authorization URL for one attempt. Exported for tests and diagnostics. */
export function buildAuthorizeUrl(input) {
    const { endpoints, pending, hostId, agentNameHint } = input;
    const url = new URL(endpoints.authorizationEndpoint);
    const params = url.searchParams;
    params.set('client_id', pending.requestedClientId);
    if (pending.existing === undefined) {
        // First registration only: the hint names the agent being created.
        if (pending.requestedClientId === DYNAMIC_CLIENT_ID)
            params.set('agent_name_hint', agentNameHint);
    }
    params.set('ext_agent_host_id', hostId);
    params.set('response_type', 'code');
    params.set('redirect_uri', pending.redirectUri);
    params.set('scope', ALL_SCOPES.join(' '));
    params.set('resource', RESOURCE);
    params.set('state', pending.state);
    params.set('nonce', pending.nonce);
    params.set('code_challenge_method', 'S256');
    params.set('code_challenge', base64url(createHash('sha256').update(pending.verifier).digest()));
    if (pending.existing !== undefined) {
        if (pending.existing.id_token !== undefined)
            params.set('id_token_hint', pending.existing.id_token);
        if (pending.existing.email !== undefined)
            params.set('login_hint', pending.existing.email);
    }
    return url.toString();
}
const MANUAL_CALLBACK_MAX_URL_LENGTH = 16_384;
/**
 * Validate a callback URL pasted from the browser against the attempt that
 * produced the authorization URL. Only the exact loopback listener chosen for
 * this attempt is accepted, and only a callback carrying this attempt's state
 * plus an authorization result is returned.
 *
 * The host relays the returned URL to its own loopback listener, so a browser
 * on another machine (or one that cannot reach the local callback) can finish
 * the same OAuth exchange by pasting its address bar here.
 * @param authorizationUrl - the attempt's public authorization URL (no id_token_hint).
 * @param callbackUrl - the full URL from the browser address bar after sign-in.
 * @returns the validated loopback callback URL for the host to deliver.
 * @throws {SiwcError} `MANUAL_CALLBACK_INVALID` when the URL is malformed or belongs to another attempt.
 */
export function manualCallbackUrl(authorizationUrl, callbackUrl) {
    const fail = () => { throw SiwcError.fromKey('manualCallbackInvalid', 'MANUAL_CALLBACK_INVALID'); };
    if (typeof authorizationUrl !== 'string' || typeof callbackUrl !== 'string')
        fail();
    const trimmed = callbackUrl.trim();
    if (trimmed.length === 0 || trimmed.length > MANUAL_CALLBACK_MAX_URL_LENGTH)
        fail();
    let authorization;
    let pasted;
    try {
        authorization = new URL(authorizationUrl);
        pasted = new URL(trimmed);
    }
    catch {
        fail();
    }
    const redirectUri = authorization.searchParams.get('redirect_uri');
    if (redirectUri === null)
        return fail();
    let expected;
    try {
        expected = new URL(redirectUri);
    }
    catch {
        fail();
    }
    if (pasted.protocol !== 'http:'
        || pasted.username !== ''
        || pasted.password !== ''
        || pasted.hostname !== '127.0.0.1'
        || pasted.hostname !== expected.hostname
        || pasted.port !== expected.port
        || pasted.pathname !== expected.pathname
        || pasted.hash !== '')
        fail();
    const expectedState = authorization.searchParams.get('state');
    const callbackStates = pasted.searchParams.getAll('state');
    if (expectedState === null
        || expectedState.length === 0
        || callbackStates.length !== 1
        || callbackStates[0] !== expectedState)
        fail();
    const code = pasted.searchParams.get('code');
    if ((code === null || code.length === 0) && pasted.searchParams.get('error') === null)
        fail();
    return pasted;
}
const MANUAL_CALLBACK_DELIVERY_TIMEOUT_MS = 120_000;
/**
 * Deliver an already-validated callback URL to this host's loopback listener
 * with a direct loopback HTTP GET. The process-wide fetch transport is not used
 * on purpose: a deployment may route fetch through an outbound proxy, while an
 * authorization code must never leave the loopback interface. Resolves after
 * the listener closes its held callback response (the exchange and account save
 * have settled), and rejects on a transport error or timeout.
 */
export function deliverLoopbackCallback(target, timeoutMs = MANUAL_CALLBACK_DELIVERY_TIMEOUT_MS) {
    return new Promise((resolve, reject) => {
        const request = httpGet(target, (response) => {
            response.resume();
            response.once('end', () => resolve());
            response.once('error', reject);
        });
        request.setTimeout(timeoutMs, () => {
            request.destroy(new Error('manual callback relay timed out'));
        });
        request.once('error', reject);
    });
}
async function postTokenForm(endpoints, form, fetchFn) {
    const response = await fetchFn(endpoints.tokenEndpoint, {
        method: 'POST',
        // A 307/308 would replay the code or refresh token to another origin.
        redirect: 'error',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(form).toString(),
    });
    const text = await response.text();
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch {
        parsed = undefined;
    }
    if (!response.ok)
        throw new TokenEndpointError(response.status, parsed);
    const tokens = parsed;
    if (typeof tokens?.access_token !== 'string' || tokens.access_token.length === 0) {
        throw new SiwcError('token endpoint returned no access token', 'TOKEN_EXCHANGE_FAILED');
    }
    return tokens;
}
/**
 * Run one interactive sign-in: loopback listener first, browser second,
 * validated callback last. Resolves only after the credential record is
 * stored; the pending attempt is kept separate from any active account
 * until its identity is validated.
 */
export async function login(options) {
    const { store, reporter } = options;
    const previous = options.newConnectionFor === undefined ? undefined : await store.active();
    if (options.newConnectionFor !== undefined && (!previous || previous.client_id !== options.newConnectionFor || options.clientId !== undefined))
        throw SiwcError.fromKey('connectionChanged', 'CONNECTION_CHANGED');
    const fetchFn = timedFetch(options.overrides?.fetchFn ?? fetch, options.signal, options.overrides?.httpTimeoutMs);
    const endpoints = await discoverEndpoints({ ...options.overrides, fetchFn });
    const hostId = await store.hostId();
    const existing = options.clientId === undefined ? undefined : await store.account(options.clientId);
    if (options.clientId !== undefined && existing === undefined) {
        throw new SiwcError(`no registration for client id ${options.clientId}`, 'UNKNOWN_ACCOUNT');
    }
    const pending = {
        state: base64url(randomBytes(32)),
        nonce: base64url(randomBytes(32)),
        verifier: base64url(randomBytes(64)),
        redirectUri: '', // set once the listener picks its port
        requestedClientId: existing?.client_id ?? DYNAMIC_CLIENT_ID,
        ...(existing === undefined ? {} : { existing }),
    };
    const mark = (stage) => { try {
        reporter?.stage?.(stage);
    }
    catch { /* progress only */ } };
    mark('listening');
    const callback = await startCallbackServer(pending, reporter);
    pending.redirectUri = `http://127.0.0.1:${callback.port}${CALLBACK_PATH}`;
    const authorizeUrl = buildAuthorizeUrl({ endpoints, pending, hostId, agentNameHint: options.agentNameHint });
    reporter?.line(reporterEn.openThisUrl);
    // Reauthorization URLs can contain the stored ID token as an optional
    // id_token_hint. Keep that credential in the browser handoff only.
    const printableUrl = new URL(authorizeUrl);
    printableUrl.searchParams.delete('id_token_hint');
    reporter?.line(printableUrl.toString());
    // Hand the browser the printable URL: id_token_hint is a credential and must
    // never enter browser-launch argv (visible to other local processes via ps /
    // /proc). login_hint (the account email) still pre-selects the account.
    if (options.openBrowser !== false)
        openUrlInBrowser(printableUrl.toString(), reporter);
    mark('authorize');
    try {
        const result = await callback.wait(options.signal);
        mark('callback');
        // The loopback tab is held open, so every post-callback failure below
        // still renders its outcome there before the attempt closes.
        let record;
        let plan;
        let firstTime;
        let previousSessionRevoked;
        try {
            // A different issued client id on a reauthorization callback is a
            // different registration — never overwrite the selected account.
            const issuedClientId = result.clientId ?? pending.requestedClientId;
            if (existing !== undefined && issuedClientId !== existing.client_id) {
                throw new SiwcError('callback returned a different client id than the selected account', 'CLIENT_ID_MISMATCH');
            }
            if (existing === undefined && issuedClientId === DYNAMIC_CLIENT_ID) {
                throw new SiwcError('registration callback returned no issued client id', 'REGISTRATION_INCOMPLETE');
            }
            if (!/^[A-Za-z0-9_-]{1,200}$/u.test(issuedClientId)) {
                throw new SiwcError('registration callback returned a malformed client id', 'REGISTRATION_INCOMPLETE');
            }
            // Keep the issued ID before spending the code. During explicit recovery,
            // never switch away from the original connection until the new one works.
            if (existing === undefined) {
                await store.saveRegistration({
                    client_id: issuedClientId, ext_agent_host_id: hostId,
                    ...(previous ? { keepActive: true } : {}),
                });
                mark('registered');
            }
            mark('exchange');
            const tokens = await postTokenForm(endpoints, {
                grant_type: 'authorization_code',
                client_id: issuedClientId,
                code: result.code,
                code_verifier: pending.verifier,
                redirect_uri: pending.redirectUri,
                resource: RESOURCE,
            }, fetchFn);
            if (typeof tokens.id_token !== 'string' || !tokens.id_token) {
                throw new SiwcError('token response carried no ID token; identity cannot be validated', 'TOKEN_EXCHANGE_FAILED');
            }
            mark('verify');
            const identity = await verifyIdToken(tokens.id_token, {
                jwksUri: endpoints.jwksUri,
                issuer: ISSUER,
                audience: issuedClientId,
                nonce: pending.nonce,
                fetchFn,
            });
            // A registration kept before a failed exchange has no subject yet.
            if (existing !== undefined && existing.subject !== '' && identity.subject !== existing.subject) {
                throw new SiwcError('signed-in identity does not match the selected account', 'IDENTITY_MISMATCH');
            }
            const granted = (tokens.scope ?? result.scope ?? '').split(/\s+/u);
            record = {
                ...(existing ?? {}),
                email: identity.email ?? existing?.email,
                name: identity.name ?? existing?.name,
                picture: identity.picture ?? existing?.picture,
                issuer: ISSUER,
                subject: identity.subject,
                client_id: issuedClientId,
                ext_agent_host_id: hostId,
                scopes: [],
                saved_at: new Date().toISOString(),
            };
            applyTokens(record, tokens);
            if (tokens.scope === undefined && record.scopes.length === 0 && granted.length > 0) {
                record.scopes = granted.filter(s => s.length > 0);
            }
            options.signal?.throwIfAborted();
            plan = planGranted(record);
            if (previous && !plan)
                throw SiwcError.fromKey('connectionPlanMissing', 'CONNECTION_PLAN_MISSING');
            if (previous && !isSignedIn(record))
                throw SiwcError.fromKey('connectionIncomplete', 'CONNECTION_INCOMPLETE');
            mark('save');
            if (previous) {
                const oldRefreshToken = await switchConnection(store, previous, record, options.signal);
                if (oldRefreshToken) {
                    mark('revoking');
                    previousSessionRevoked = await revokeSession(endpoints, previous.client_id, oldRefreshToken, fetchFn);
                }
            }
            else {
                await store.saveSignIn(record);
            }
            firstTime = existing === undefined && !(await store.welcomed().catch(() => false));
            await store.markWelcomed().catch(() => undefined);
        }
        catch (error) {
            callback.finish({ ok: false, message: error instanceof Error ? error.message : String(error) });
            throw error;
        }
        mark('done');
        callback.finish({
            ok: true,
            ...(record.email === undefined ? {} : { email: record.email }),
            plan,
            firstTime,
            previousSessionRevoked,
        });
        reporter?.line(record.email === undefined ? reporterEn.signedIn : formatMessage(reporterEn.signedInAs, { email: record.email }));
        reporter?.line(plan ? reporterEn.planGranted : reporterEn.planNotGranted);
        return { account: record, planGranted: plan, firstRegistration: existing === undefined,
            ...(previousSessionRevoked === undefined ? {} : { previousSessionRevoked }) };
    }
    finally {
        callback.close();
    }
}
/** Switch and clear the previous credentials in one write. Re-read under the
 * writer lock so revocation targets the latest refresh token, even after rotation. */
async function switchConnection(store, previous, next, signal) {
    return store.modify(doc => {
        signal?.throwIfAborted();
        const current = doc.activeClientId === undefined ? Object.values(doc.accounts)[0] : doc.accounts[doc.activeClientId];
        const pending = doc.accounts[next.client_id];
        if (!current || current.client_id !== previous.client_id || current.subject !== previous.subject
            || isSignedIn(current) !== isSignedIn(previous)
            || current.client_id === next.client_id || pending?.subject !== '' || isSignedIn(pending)) {
            throw SiwcError.fromKey('connectionChanged', 'CONNECTION_CHANGED');
        }
        const refreshToken = current.refresh_token;
        clearTokenFields(current);
        doc.accounts[next.client_id] = next;
        doc.activeClientId = next.client_id;
        return refreshToken;
    });
}
function startCallbackServer(pending, reporter) {
    return new Promise((resolvePromise, rejectPromise) => {
        let settled = false;
        let held;
        let heldLocale = 'en';
        let deadline;
        let arrivalDeadline;
        let resolveWait;
        let rejectWait;
        const waitPromise = new Promise((res, rej) => {
            resolveWait = res;
            rejectWait = rej;
        });
        // Avoid an unhandled rejection if the caller aborts before awaiting.
        waitPromise.catch(() => { });
        /** Render the validated outcome into the held callback page; idempotent. */
        const finish = (outcome) => {
            if (deadline !== undefined) {
                clearTimeout(deadline);
                deadline = undefined;
            }
            if (arrivalDeadline !== undefined) {
                clearTimeout(arrivalDeadline);
                arrivalDeadline = undefined;
            }
            const response = held;
            if (response === undefined)
                return;
            held = undefined;
            if (outcome.ok) {
                response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                response.end(successPage(outcome.email, outcome.plan, outcome.firstTime, heldLocale, outcome.previousSessionRevoked));
            }
            else {
                response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
                response.end(errorPage(outcome.message, heldLocale));
            }
        };
        const server = createServer((request, response) => {
            const url = new URL(request.url ?? '/', 'http://127.0.0.1');
            const locale = pageLocale(request.headers['accept-language']);
            if (url.pathname === '/') {
                response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
                response.end(waitingPage(locale));
                return;
            }
            if (url.pathname !== CALLBACK_PATH) {
                response.writeHead(404, { 'content-type': 'text/plain' });
                response.end('not found');
                return;
            }
            const fail = (message) => {
                response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
                response.end(errorPage(message, locale));
                if (!settled) {
                    settled = true;
                    rejectWait(new SiwcError(message, 'AUTHORIZATION_FAILED'));
                }
            };
            if (url.searchParams.get('state') !== pending.state) {
                // A mismatched state is not this attempt's callback (a stale tab, a
                // port scanner, or a different concurrent sign-in). Render the notice
                // but keep listening for the legitimate callback — never settle on it.
                response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
                response.end(errorPage('Sign-in callback state did not match this attempt. Nothing was exchanged.', locale));
                return;
            }
            const error = url.searchParams.get('error');
            if (error !== null) {
                fail(error === 'access_denied'
                    ? describeSubscriptionError('subscription_sharing_plan_not_granted')
                    : `Authorization failed: ${error}`);
                return;
            }
            const code = url.searchParams.get('code');
            if (code === null || code.length === 0) {
                fail('Authorization callback carried no code.');
                return;
            }
            if (settled) {
                response.writeHead(400, { 'content-type': 'text/html; charset=utf-8' });
                response.end(errorPage('This sign-in attempt already completed. Start the sign-in again for a new one.', locale));
                return;
            }
            // Hold the response: the tab renders the validated outcome, not the
            // code's arrival. login() finishes it (or the deadline below does), so a
            // completed sign-in never leaves the browser on a stale page.
            settled = true;
            if (arrivalDeadline !== undefined) {
                clearTimeout(arrivalDeadline);
                arrivalDeadline = undefined;
            }
            held = response;
            heldLocale = locale;
            deadline = setTimeout(() => {
                finish({ ok: false, message: 'The sign-in did not complete in time. Run the sign-in again.' });
            }, CALLBACK_DEADLINE_MS);
            deadline.unref();
            resolveWait({
                code,
                ...(url.searchParams.get('client_id') !== null
                    ? { clientId: url.searchParams.get('client_id') }
                    : {}),
                ...(url.searchParams.get('scope') !== null
                    ? { scope: url.searchParams.get('scope') }
                    : {}),
            });
        });
        const onListen = () => {
            const address = server.address();
            if (address === null || typeof address === 'string') {
                rejectPromise(new SiwcError('loopback listener has no port', 'LISTENER_FAILED'));
                return;
            }
            arrivalDeadline = setTimeout(() => {
                arrivalDeadline = undefined;
                if (!settled) {
                    settled = true;
                    rejectWait(new SiwcError('sign-in callback did not arrive in time', 'CALLBACK_TIMEOUT'));
                }
            }, CALLBACK_DEADLINE_MS);
            arrivalDeadline.unref();
            resolvePromise({
                port: address.port,
                wait: async (signal) => {
                    if (signal !== undefined) {
                        if (signal.aborted)
                            throw new SiwcError('sign-in aborted', 'ABORTED');
                        const onAbort = () => {
                            if (!settled) {
                                settled = true;
                                if (arrivalDeadline !== undefined) {
                                    clearTimeout(arrivalDeadline);
                                    arrivalDeadline = undefined;
                                }
                                rejectWait(new SiwcError('sign-in aborted', 'ABORTED'));
                            }
                        };
                        signal.addEventListener('abort', onAbort, { once: true });
                        try {
                            return await waitPromise;
                        }
                        finally {
                            signal.removeEventListener('abort', onAbort);
                        }
                    }
                    return waitPromise;
                },
                finish,
                close: () => {
                    if (arrivalDeadline !== undefined) {
                        clearTimeout(arrivalDeadline);
                        arrivalDeadline = undefined;
                    }
                    if (held !== undefined) {
                        finish({ ok: false, message: 'The sign-in attempt ended. Run the sign-in again to retry.' });
                    }
                    server.close();
                    server.closeAllConnections();
                },
            });
        };
        server.once('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                // Preferred port busy (another local tool's flow, a stale listener):
                // only the port may vary, so retry on an ephemeral one.
                server.listen(0, '127.0.0.1', onListen);
            }
            else {
                rejectPromise(error);
            }
        });
        server.listen(PREFERRED_CALLBACK_PORT, '127.0.0.1', onListen);
        reporter?.line(formatMessage(reporterEn.listening, { path: CALLBACK_PATH }));
    });
}
const refreshInFlight = new Map();
/** Whether an access token is expired or inside the refresh skew window. */
function accessTokenStale(account) {
    return account.expires_at === undefined || account.expires_at - Date.now() <= REFRESH_SKEW_MS;
}
/**
 * Refresh one account's access token without ever spending one rotating
 * refresh token twice:
 *
 * - In process, concurrent callers for the same store file and client id
 *   share one in-flight refresh (single flight).
 * - Across processes, the exchange runs inside the accounts file's writer
 *   lock. Under the lock the record is re-read; when another process already
 *   rotated it after `observed` was read (refresh or access token changed),
 *   or the access token is fresh again and the call is not forced, that
 *   committed token is returned and no exchange happens. Otherwise the stored
 *   refresh token is exchanged and the rotated set is committed atomically
 *   before the lock is released.
 *
 * The lock hold is bounded: discovery runs before the lock, and the in-lock
 * round trips (the token exchange, plus a JWKS fetch when the refreshed ID
 * token is re-verified on a cache miss) are each bounded by `HTTP_TIMEOUT_MS`;
 * `STORE_LOCK_WAIT_MS` covers them. A failed exchange, or a refreshed ID token
 * that is invalid or names a different subject, commits nothing (the previous
 * set stays intact), except a refresh token the issuer refuses with a
 * documented terminal code (`requiresReauthentication`), whose tokens are
 * cleared under the same lock while the registration is kept.
 */
export async function refreshAccount(store, clientId, overrides, options) {
    const key = `${resolvePath(store.path)}\0${clientId}`;
    const inFlight = refreshInFlight.get(key);
    if (inFlight !== undefined)
        return inFlight;
    const promise = (async () => {
        const observed = options?.observed ?? await store.account(clientId);
        if (observed === undefined || observed.refresh_token === undefined) {
            throw new SiwcError('no refresh token stored; sign in again', 'REAUTH_REQUIRED');
        }
        const force = options?.force !== false;
        // Network discovery stays outside the lock; only the exchange is inside.
        const endpoints = await discoverEndpoints(overrides);
        const fetchFn = timedFetch(overrides?.fetchFn ?? fetch, undefined, overrides?.httpTimeoutMs);
        const outcome = await store.transact(async (doc) => {
            const current = doc.accounts[clientId];
            if (current === undefined || current.refresh_token === undefined) {
                return { value: { kind: 'reauth' }, write: false };
            }
            const rotatedElsewhere = current.refresh_token !== observed.refresh_token
                || current.access_token !== observed.access_token;
            if (rotatedElsewhere || (!force && !accessTokenStale(current))) {
                return { value: { kind: 'account', account: current }, write: false };
            }
            // Honor the issuer's earliest_refresh_at on a non-forced refresh: never
            // spend the rotating refresh token before the issuer allows it. A forced
            // refresh (e.g. after a 401) bypasses the gate.
            if (!force) {
                const earliest = current.earliest_refresh_at;
                if (earliest !== undefined && Number.isFinite(earliest) && earliest > Date.now()) {
                    if (current.expires_at !== undefined && current.expires_at <= Date.now()) {
                        // Already expired but the issuer says not yet: a retryable pacing
                        // condition, not a terminal failure. Nothing commits.
                        throw new SiwcError('ChatGPT is not ready to renew this connection yet. Try again shortly.', 'REFRESH_NOT_READY', { retryAfterMs: earliest - Date.now() });
                    }
                    // Inside the skew window but still valid: keep the current token.
                    return { value: { kind: 'account', account: current }, write: false };
                }
            }
            let tokens;
            try {
                tokens = await postTokenForm(endpoints, {
                    grant_type: 'refresh_token',
                    client_id: current.client_id,
                    refresh_token: current.refresh_token,
                    resource: RESOURCE,
                }, fetchFn);
            }
            catch (error) {
                if (error instanceof SiwcError && requiresReauthentication(error.code)) {
                    // A refresh token OpenAI will not take again ends the renewable
                    // session: clear the tokens, keep the registration.
                    clearTokenFields(current);
                    return { value: { kind: 'reauth', cause: error }, write: true };
                }
                throw error;
            }
            // Re-verify the refreshed ID token when the issuer returns one, and
            // assert it names the same account. Verification reuses the sign-in
            // machinery (JWKS signature, issuer, audience = this client id, expiry);
            // there is no nonce on a refresh. A mismatch or invalid token throws
            // here, inside the lock, so nothing commits and the stored set survives.
            if (tokens.id_token !== undefined) {
                const identity = await verifyIdToken(tokens.id_token, {
                    jwksUri: endpoints.jwksUri,
                    issuer: ISSUER,
                    audience: current.client_id,
                    fetchFn,
                });
                if (current.subject !== '' && identity.subject !== current.subject) {
                    throw new SiwcError('refreshed identity does not match the selected account', 'IDENTITY_MISMATCH');
                }
            }
            applyTokens(current, tokens);
            return { value: { kind: 'account', account: current }, write: true };
        });
        if (outcome.kind === 'reauth') {
            throw new SiwcError(outcome.cause === undefined
                ? 'no refresh token stored; sign in again'
                : 'ChatGPT session expired or was disconnected. Sign in again.', 'REAUTH_REQUIRED', outcome.cause === undefined ? undefined : { cause: outcome.cause });
        }
        return outcome.account;
    })();
    refreshInFlight.set(key, promise);
    try {
        return await promise;
    }
    finally {
        refreshInFlight.delete(key);
    }
}
/**
 * The access token for the active (or named) account, refreshing first
 * when it is expired or inside the skew window. Throws
 * `REAUTH_REQUIRED` / `MISSING_CREDENTIAL` SiwcErrors the adapter maps
 * onto harness error codes.
 */
export async function ensureAccessToken(store, options) {
    let account = options?.clientId === undefined
        ? await store.active()
        : await store.account(options.clientId);
    if (!isSignedIn(account)) {
        throw new SiwcError('Not signed in with ChatGPT. Run `dsh-chatgpt-siwc login` or `/chatgpt login` first.', 'MISSING_CREDENTIAL');
    }
    if (!planGranted(account)) {
        throw new SiwcError(describeSubscriptionError('subscription_sharing_plan_not_granted'), 'PLAN_NOT_GRANTED');
    }
    const force = options?.forceRefresh === true;
    if (force || accessTokenStale(account)) {
        account = await refreshAccount(store, account.client_id, options?.overrides, { force, observed: account });
    }
    return { account, accessToken: account.access_token };
}
/** Only revoke the specified session. Never look up or modify the active account here. */
async function revokeSession(endpoints, clientId, refreshToken, fetchFn) {
    if (!endpoints.revocationEndpoint)
        return false;
    for (let attempt = 0; attempt < 3; attempt++) {
        try {
            const response = await fetchFn(endpoints.revocationEndpoint, {
                method: 'POST',
                redirect: 'error',
                headers: { 'content-type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                    token: refreshToken, token_type_hint: 'refresh_token', client_id: clientId,
                }).toString(),
            });
            if (response.status === 200)
                return true;
            if (response.status < 500)
                return false;
        }
        catch {
            // A network failure leaves remote revocation unconfirmed.
        }
        if (attempt < 2)
            await new Promise(r => setTimeout(r, 250 * (attempt + 1)));
    }
    return false;
}
/**
 * Sign out: revoke the renewable session (refresh token) at the
 * discovery document's revocation endpoint, then clear local tokens.
 * The registration survives unless `purge` is set. Revocation retries
 * transient failures; an unconfirmed revocation is reported, and the
 * user can check the connection in ChatGPT settings.
 */
export async function logout(store, options) {
    const account = options?.clientId === undefined
        ? await store.active()
        : await store.account(options.clientId);
    if (account === undefined)
        return { revoked: false };
    let revoked = false;
    if (account.refresh_token !== undefined) {
        const endpoints = await discoverEndpoints(options?.overrides);
        const fetchFn = timedFetch(options?.overrides?.fetchFn ?? fetch, undefined, options?.overrides?.httpTimeoutMs);
        revoked = await revokeSession(endpoints, account.client_id, account.refresh_token, fetchFn);
    }
    if (options?.purge === true)
        await store.remove(account.client_id);
    else
        await store.clearTokens(account.client_id);
    return { revoked, ...(account.email === undefined ? {} : { email: account.email }) };
}
export function modelCatalogEndpoint(base = API_BASE_URL) {
    return tokenApiUrl(base || API_BASE_URL, '/models');
}
/**
 * The signed-in account's model catalog from `GET /v1/models` — this
 * flow's response is `{models: [{slug, display_name, visibility}]}`
 * or the standard public API `data[]` shape. For the SIWC catalog, only `visibility: "list"` entries
 * belong in a picker; server order is preserved. With `etag`, the request
 * revalidates via `If-None-Match`; a 304 returns `notModified` without rows.
 */
export async function fetchModels(accessToken, overrides) {
    const fetchFn = overrides?.fetchFn ?? fetch;
    // Origin gate before the bearer token is attached (api-origin.ts).
    const url = modelCatalogEndpoint(overrides?.apiBaseUrl);
    const response = await fetchFn(url, {
        headers: {
            authorization: `Bearer ${accessToken}`,
            ...(overrides?.etag !== undefined ? { 'if-none-match': overrides.etag } : {}),
        },
        redirect: 'error',
        signal: boundedSignal(overrides?.signal),
    });
    if (response.status === 304) {
        return { models: [], etag: response.headers.get('etag') ?? overrides?.etag, notModified: true };
    }
    if (!response.ok) {
        throw new SiwcError(`model catalog request failed (HTTP ${response.status})`, `HTTP_${response.status}`);
    }
    const body = await response.json();
    if (typeof body !== 'object' || body === null)
        throw new SiwcError('model catalog response is not an object', 'INVALID_MODEL_CATALOG');
    const catalog = body;
    const rows = Array.isArray(catalog['models']) ? catalog['models'] : Array.isArray(catalog['data']) ? catalog['data'] : undefined;
    if (rows === undefined)
        throw new SiwcError('model catalog response contains neither models nor data', 'INVALID_MODEL_CATALOG');
    const subscription = Array.isArray(catalog['models']);
    const models = rows.flatMap((entry) => {
        if (typeof entry !== 'object' || entry === null)
            return [];
        const model = entry;
        if (model['supported_in_api'] === false)
            return [];
        const slug = subscription ? model['slug'] : model['id'];
        if (typeof slug !== 'string' || slug.length === 0)
            return [];
        const levels = model['supported_reasoning_levels'];
        const efforts = Array.isArray(levels)
            ? RESPONSES_EFFORTS.filter(effort => levels.some(level => level === effort || (typeof level === 'object' && level !== null && level.effort === effort)))
            : undefined;
        const defaultEffort = efforts?.find(effort => effort === model['default_reasoning_level']);
        const summaries = model['supports_reasoning_summaries'];
        const summaryParameter = model['supports_reasoning_summary_parameter'];
        const summary = summaries === false || summaryParameter === false ? false
            : summaries === true && summaryParameter === true ? true : undefined;
        // Disclosed capacity facts persist only when the listing actually sends
        // them well-formed; the raw row keeps every unknown field for future use.
        const contextWindow = model['context_window'];
        const maxContextWindow = model['max_context_window'];
        const modalities = Array.isArray(model['input_modalities'])
            ? model['input_modalities'].filter((modality) => typeof modality === 'string' && modality.length > 0)
            : undefined;
        const verbosity = model['support_verbosity'];
        const defaultVerbosity = model['default_verbosity'];
        const priority = model['priority'];
        const visibility = typeof model['visibility'] === 'string' && model['visibility'].length > 0 ? model['visibility'] : undefined;
        const description = typeof model['description'] === 'string' && model['description'].trim().length > 0 ? model['description'].trim() : undefined;
        let effortDescriptions;
        if (Array.isArray(levels)) {
            const entries = [];
            for (const level of levels) {
                if (typeof level === 'object' && level !== null) {
                    const lvl = level;
                    const effortId = lvl['effort'];
                    const effortDesc = lvl['description'];
                    if (typeof effortId === 'string'
                        && RESPONSES_EFFORTS.includes(effortId)
                        && typeof effortDesc === 'string'
                        && effortDesc.trim().length > 0) {
                        entries.push([effortId, effortDesc.trim()]);
                    }
                }
            }
            if (entries.length > 0)
                effortDescriptions = Object.fromEntries(entries);
        }
        let serviceTiers;
        const rawTiers = model['service_tiers'];
        if (Array.isArray(rawTiers)) {
            const parsed = [];
            for (const item of rawTiers) {
                if (typeof item === 'string' && item.length > 0) {
                    parsed.push({ id: item });
                }
                else if (typeof item === 'object' && item !== null) {
                    const tier = item;
                    if (typeof tier['id'] === 'string' && tier['id'].length > 0) {
                        parsed.push({
                            id: tier['id'],
                            ...(typeof tier['name'] === 'string' && tier['name'].length > 0 ? { name: tier['name'] } : {}),
                            ...(typeof tier['description'] === 'string' && tier['description'].length > 0 ? { description: tier['description'] } : {}),
                        });
                    }
                }
            }
            if (parsed.length > 0)
                serviceTiers = parsed;
        }
        return [{
                slug,
                displayName: typeof model['display_name'] === 'string' ? model['display_name'] : slug,
                ...(efforts === undefined ? {} : { reasoningEfforts: [...efforts] }),
                ...(defaultEffort === undefined ? {} : { defaultReasoningEffort: defaultEffort }),
                ...(summary === undefined ? {} : { supportsReasoningSummary: summary }),
                ...(typeof contextWindow === 'number' && Number.isSafeInteger(contextWindow) && contextWindow > 0 ? { contextWindow } : {}),
                ...(typeof maxContextWindow === 'number' && Number.isSafeInteger(maxContextWindow) && maxContextWindow > 0 ? { maxContextWindow } : {}),
                ...(modalities === undefined || modalities.length === 0 ? {} : { inputModalities: modalities }),
                ...(typeof verbosity === 'boolean' ? { supportsVerbosity: verbosity } : {}),
                ...(typeof defaultVerbosity === 'string' && defaultVerbosity.length > 0 ? { defaultVerbosity } : {}),
                ...(description === undefined ? {} : { description }),
                ...(effortDescriptions === undefined ? {} : { effortDescriptions }),
                ...(serviceTiers === undefined ? {} : { serviceTiers }),
                ...(visibility === undefined ? {} : { visibility }),
                ...(typeof priority === 'number' && Number.isFinite(priority) ? { priority } : {}),
                raw: { ...model },
            }];
    });
    return { models, etag: response.headers.get('etag') ?? undefined, notModified: false };
}
export { PLAN_SCOPE };
//# sourceMappingURL=oauth.js.map