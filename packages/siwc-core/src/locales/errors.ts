/**
 * User-facing errors shared by the browser, sign-in pages and CLI.
 * Machine codes stay separate. Keep this module free of Node APIs.
 */
import { compileMatcher, type Dictionaries } from '../i18n.ts'

export const errorEn = {
  controlPlaneTimeout: 'ChatGPT didn’t respond in time. Check your connection and try again. Your saved account is unchanged.',
  storeLocked: 'The account file is locked. Close all DSH and SIWC processes. Confirm the process holding the lock has stopped. If the lock remains, delete only the matching .lock file and retry. Never delete or share the account file.',
  storePermissions: 'Other users may be able to access {path}. This file contains ChatGPT credentials. Use `chmod 600` on the file to restrict access to its owner.',
  storeFormat: 'The account file at {path} must contain a JSON object. Check the file or the configured path.',

  planUsageLimitExceeded: 'You’ve reached the limit for this app or your ChatGPT plan. Check both limits in ChatGPT settings at {url}',
  planUsageUnavailable: 'Your ChatGPT plan is temporarily unavailable. Check your plan at {url}',
  planNotEntitled: 'This account can’t use its plan in other apps. Sign in with an eligible ChatGPT Plus or Pro account.',
  planNotGranted: 'This app needs permission to use your ChatGPT plan. Sign in again and allow plan access.',
  planRefused: 'ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url}',
  planRefusedWithDetail: 'ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url} — {detail}',
  planRequestFailed: 'Couldn’t use your ChatGPT plan for this request. Try again later.',
  planTokenRefused: 'ChatGPT didn’t accept your sign-in. Run `dsh-chatgpt-siwc login` to sign in again.',
  planNotGrantedForApp: 'You’re signed in, but this app needs permission to use your plan. Check its access and usage limit in ChatGPT settings, then sign in again.',

  notSignedIn: 'Sign in to ChatGPT first. Run `dsh-chatgpt-siwc login` or `/chatgpt login`.',
  signInMissing: 'Sign in to ChatGPT in the plugin settings or run `dsh-chatgpt-siwc login`, then try again.',
  sessionExpired: 'Your ChatGPT session ended. Sign in again.',
  noRefreshToken: 'Can’t renew this session. Sign in again.',
  loginInProgress: 'Finish the current ChatGPT sign-in or cancel it before trying again.',
  loginInProgressShort: 'Sign-in is already in progress. Check your browser.',
  loginCouldNotStart: 'Couldn’t start ChatGPT sign-in. Try again.',
  signOutStillInProgress: 'Wait for sign-out to finish before signing in again.',
  signOutAlreadyInProgress: 'Already signing out of ChatGPT. Please wait.',
  accountRequestFailed: 'Couldn’t complete this account action. Try again.',
  signInFailedCode: 'ChatGPT sign-in failed ({code}). Try again.',
  signInFailedHost: 'Couldn’t sign in to ChatGPT on this device. Try again.',

  manualCallbackInvalid: 'Copy the full address starting with http://127.0.0.1: from the browser after approval. Use the address from this sign-in attempt.',
  manualCallbackFailed: 'Couldn’t finish sign-in with that address. Check that you copied the full address or start again.',
  callbackStateMismatch: 'This link doesn’t match the current sign-in. The approval code was not used.',
  authorizationFailed: 'ChatGPT couldn’t authorize this app ({error}).',
  callbackNoCode: 'ChatGPT didn’t send a sign-in code.',
  attemptAlreadyCompleted: 'This sign-in link is no longer active. Start a new sign-in.',
  signInDeadline: 'Sign-in timed out. Please try again.',
  signInEnded: 'This sign-in ended before it could finish.',
  callbackTimeout: 'Timed out waiting for approval. Sign in again.',
  signInAborted: 'Sign-in cancelled.',
  listenerNoPort: 'Couldn’t open a local port for sign-in. Try again.',

  tokenRefused: 'ChatGPT rejected the request for access ({detail}).',
  tokenHttpError: 'OpenAI rejected the token request (HTTP {status}).',
  tokenRequestDenied: 'OpenAI rejected the token request (HTTP {status}, {code}).',
  tokenRegionUnsupported: 'OpenAI rejected the request because the country or region is unsupported (HTTP {status}, {code}). Check the location of the device running DSH.',
  tokenGrantInvalid: 'The authorization has expired or is invalid. Start sign-in again (HTTP {status}, {code}).',
  tokenNoAccessToken: 'ChatGPT didn’t send the access credentials. Sign in again.',
  tokenNoIdToken: 'ChatGPT didn’t send the information needed to verify your identity.',
  unknownAccount: 'No local account matches app ID {clientId}. Check the ID or sign in again.',
  clientIdMismatch: 'This sign-in is for a different app. Start again from the plugin.',
  registrationIncomplete: 'ChatGPT didn’t return an app ID. Please try again.',
  registrationMalformed: 'ChatGPT returned an invalid app ID. Try again.',
  identityMismatch: 'Sign in with the ChatGPT account you selected.',
  refreshMismatch: 'The renewed session belongs to a different account. Sign in again.',
  refreshNotReady: 'ChatGPT can’t renew your session yet. Try again shortly.',

  jwtSegmentNotObject: 'Part of the sign-in information has an invalid format.',
  idTokenNotJwt: 'ChatGPT returned invalid sign-in information.',
  jwksFetchFailed: 'Couldn’t get the keys to verify your identity (HTTP {status}). Check your connection.',
  jwksNoKeys: 'ChatGPT returned no keys to verify your identity.',
  idTokenAlg: 'Can’t verify the signature. It uses {alg} and requires RS256.',
  idTokenNoKid: 'The sign-in information doesn’t specify a verification key.',
  idTokenUnknownKid: 'Couldn’t find verification key {kid}.',
  idTokenSignature: 'Couldn’t verify the signature on your sign-in information.',
  idTokenIssuer: 'Sign-in information came from {issuer}. Expected {expected}.',
  idTokenAudience: 'These sign-in details were issued for another app.',
  idTokenAzp: 'The app ID on the authorization doesn’t match this app.',
  idTokenExpired: 'Your sign-in information expired. Sign in again.',
  idTokenNotYetValid: 'Your sign-in information is not valid yet. Check your device’s clock.',
  idTokenFuture: 'The sign-in time is ahead of this device’s clock. Check the date and time.',
  idTokenNonce: 'This identity check belongs to a different sign-in attempt.',
  idTokenNoSubject: 'ChatGPT didn’t provide an account ID.',

  modelCatalogHttp: 'Couldn’t load the model list (HTTP {status}). Try again later.',
  modelCatalogNotObject: 'ChatGPT returned an unreadable model list. Try again later.',
  modelCatalogNoRows: 'ChatGPT didn’t return a model list. Try again later.',
  catalogAccountChanged: 'Your account changed. Refresh the model list again.',
  usageAccountChanged: 'Your account changed, so usage for this reply wasn’t saved.',
  usageWindowAccountChanged: 'Your account changed, so the latest usage limits weren’t saved.',

  configProviderEmpty: 'Enter a provider name.',
  configAppNameEmpty: 'Enter an app name.',
  configUnsupportedEffort: 'Reasoning level “{effort}” isn’t supported. Choose another level.',
  configModelEmpty: 'Enter a model ID in modelOverrides.',
  configModelContext: 'Set contextWindow for “{model}” to a whole number above 0.',
  configModelEffort: 'Choose a supported reasoning level for “{model}”. “{effort}” isn’t available.',
  configUnsupportedServiceTier: 'Unknown response speed “{tier}”. Use default or priority.',
  configContextBudget: 'Set the context limit to a whole number above 0.',
  configIncludeHiddenModels: 'Set includeHiddenModels to true or false.',
  configIdleTimeout: 'Set the response timeout in milliseconds to a whole number above 0.',
  configApiBaseInvalid: 'Use a full API address on https://api.openai.com or a local address for testing.',
  configApiBaseCredentials: 'Remove the username, password, query (?) and fragment (#) from the API address.',
  configApiBaseOrigin: 'Can’t send credentials to {origin}. Use {allowed} or a local test server.',
  configApiRequestOrigin: 'Request blocked because the destination differs from the configured API address.',
  registrationRollbackFailed: 'Couldn’t change or restore the provider name. Save a valid name to reconnect.',

  unsupportedContent: 'Message not sent. ChatGPT can’t accept {kind} here ({where}).',
  providerReportedError: 'ChatGPT couldn’t complete your request.',
  providerRateLimited: 'Too many requests. Wait a moment and try again.',
  providerHttp: 'ChatGPT couldn’t complete your request (HTTP {status}).',
  streamNoTerminal: 'The connection closed before ChatGPT finished replying. Please try again.',
  contextExceeded: 'This conversation is too long for the model. Shorten the message or start a new chat.',
  quotaExceeded: 'This account has no usage left. Check your plan or balance.',
  callAborted: 'Request cancelled.',
} as const

export type ErrorMessageKey = keyof typeof errorEn

export const errorZh: Record<ErrorMessageKey, string> = {
  controlPlaneTimeout: '连接 ChatGPT 超时。请检查网络后重试。已保存的账户信息没有变化。',
  storeLocked: '账户文件已锁定。请先关闭所有 DSH 和 SIWC 进程。确认占用文件的进程已退出后，只删除账户文件旁对应的 .lock 文件，再重试。请勿删除或分享账户文件。',
  storePermissions: '其他用户可能有权访问 {path}。此文件包含 ChatGPT 登录凭证，请用 `chmod 600` 将权限改为仅文件所有者可读写。',
  storeFormat: '账户文件 {path} 应包含一个 JSON 对象，请检查文件内容或路径。',

  planUsageLimitExceeded: '此应用或你的 ChatGPT 套餐已达到用量上限。请前往 {url} 查看两项额度。',
  planUsageUnavailable: '暂时无法使用 ChatGPT 套餐。请前往 {url} 查看套餐状态。',
  planNotEntitled: '此账户无法在其他应用中使用套餐。请使用符合条件的 ChatGPT Plus 或 Pro 账户登录。',
  planNotGranted: '插件还没有使用 ChatGPT 套餐的权限。请重新登录，并允许插件使用套餐。',
  planRefused: 'ChatGPT 拒绝了套餐使用请求（{code}）。请前往 {url} 查看套餐状态和此应用的用量上限。',
  planRefusedWithDetail: 'ChatGPT 拒绝了套餐使用请求（{code}）。请前往 {url} 查看套餐状态和此应用的用量上限。详细信息为 {detail}',
  planRequestFailed: '本次请求无法使用 ChatGPT 套餐，请稍后重试。',
  planTokenRefused: 'ChatGPT 未接受当前登录凭证。请运行 `dsh-chatgpt-siwc login` 重新登录。',
  planNotGrantedForApp: '已登录，尚未授权使用套餐。请在 ChatGPT 设置中检查此应用的权限和用量上限，然后重新登录。',

  notSignedIn: '请先登录 ChatGPT。可以运行 `dsh-chatgpt-siwc login` 或 `/chatgpt login`。',
  signInMissing: '请在插件设置中登录 ChatGPT，或运行 `dsh-chatgpt-siwc login`，然后重试。',
  sessionExpired: 'ChatGPT 登录已失效，请重新登录。',
  noRefreshToken: '无法自动续期，请重新登录。',
  loginInProgress: '请先完成或取消当前的 ChatGPT 登录，再重试。',
  loginInProgressShort: '正在登录，请查看浏览器。',
  loginCouldNotStart: '无法打开 ChatGPT 登录页面，请重试。',
  signOutStillInProgress: '正在退出登录，请稍后再登录。',
  signOutAlreadyInProgress: '正在退出 ChatGPT，请稍候。',
  accountRequestFailed: '账户操作失败，请重试。',
  signInFailedCode: 'ChatGPT 登录失败（{code}），请重试。',
  signInFailedHost: '在这台设备上登录 ChatGPT 失败，请重试。',

  manualCallbackInvalid: '请粘贴本次授权后浏览器地址栏里的完整网址，网址应以 http://127.0.0.1: 开头。',
  manualCallbackFailed: '无法用这个网址完成登录。请检查网址是否完整，或重新登录。',
  callbackStateMismatch: '这个链接与本次登录不匹配，插件没有使用其中的授权码。',
  authorizationFailed: 'ChatGPT 授权失败（{error}）。',
  callbackNoCode: '没有收到 ChatGPT 的授权码。',
  attemptAlreadyCompleted: '这个登录链接已失效，请重新登录。',
  signInDeadline: '登录超时，请重试。',
  signInEnded: '本次登录已中断。',
  callbackTimeout: '等待授权超时，请重新登录。',
  signInAborted: '已取消登录。',
  listenerNoPort: '无法打开本地登录端口，请重试。',

  tokenRefused: 'ChatGPT 拒绝了访问请求（{detail}）。',
  tokenHttpError: 'OpenAI 拒绝了令牌请求（HTTP {status}）。',
  tokenRequestDenied: 'OpenAI 拒绝了令牌请求（HTTP {status}，{code}）。',
  tokenRegionUnsupported: 'OpenAI 因国家或地区不受支持而拒绝了请求（HTTP {status}，{code}）。请确认运行 DSH 的设备所在地区是否受支持。',
  tokenGrantInvalid: '授权已过期或无效，请重新登录（HTTP {status}，{code}）。',
  tokenNoAccessToken: '没有收到 ChatGPT 的访问凭证，请重新登录。',
  tokenNoIdToken: 'ChatGPT 没有返回验证身份所需的信息。',
  unknownAccount: '本机没有与应用 ID {clientId} 对应的账户。请检查 ID 或重新登录。',
  clientIdMismatch: '本次授权对应的是另一个应用。请从插件页面重新登录。',
  registrationIncomplete: '未收到 ChatGPT 分配的应用 ID，请重试。',
  registrationMalformed: 'ChatGPT 返回的应用 ID 无效，请重试。',
  identityMismatch: '登录的 ChatGPT 账户与所选账户不同，请使用所选账户重新登录。',
  refreshMismatch: '自动续期时账户不匹配，请重新登录。',
  refreshNotReady: 'ChatGPT 暂时无法为登录续期，请稍后重试。',

  jwtSegmentNotObject: '部分登录信息格式有误，无法验证身份。',
  idTokenNotJwt: 'ChatGPT 返回的身份凭证格式有误。',
  jwksFetchFailed: '无法获取验证身份所需的密钥（HTTP {status}），请检查网络。',
  jwksNoKeys: 'ChatGPT 没有返回验证身份所需的密钥。',
  idTokenAlg: '无法验证身份签名。收到的签名算法为 {alg}，需要 RS256。',
  idTokenNoKid: '登录信息缺少验证密钥的编号。',
  idTokenUnknownKid: '找不到编号为 {kid} 的验证密钥。',
  idTokenSignature: '登录信息的签名验证失败。',
  idTokenIssuer: '登录信息来自 {issuer}，应由 {expected} 签发。',
  idTokenAudience: '这份登录凭证是为其他应用签发的。',
  idTokenAzp: '授权信息中的应用 ID 与本应用不符。',
  idTokenExpired: '登录凭证已过期，请重新登录。',
  idTokenNotYetValid: '登录凭证尚未生效，请检查设备时间。',
  idTokenFuture: '登录凭证的签发时间晚于本机时间，请检查设备的日期和时间。',
  idTokenNonce: '身份验证信息与本次登录不匹配。',
  idTokenNoSubject: 'ChatGPT 没有提供账户 ID。',

  modelCatalogHttp: '无法获取模型列表（HTTP {status}），请稍后重试。',
  modelCatalogNotObject: '无法读取 ChatGPT 返回的模型列表，请稍后重试。',
  modelCatalogNoRows: 'ChatGPT 没有返回模型列表，请稍后重试。',
  catalogAccountChanged: '账户已切换，请再次刷新模型列表。',
  usageAccountChanged: '账户已切换，本次回复的用量未保存。',
  usageWindowAccountChanged: '账户已切换，最新的套餐用量信息未保存。',

  configProviderEmpty: '请填写模型服务名称。',
  configAppNameEmpty: '请填写应用名称。',
  configUnsupportedEffort: '不支持“{effort}”推理强度，请选择其他强度。',
  configModelEmpty: '请在 modelOverrides 中填写模型 ID。',
  configModelContext: '请把“{model}”的 contextWindow 设为大于 0 的整数。',
  configModelEffort: '“{model}”的推理强度“{effort}”无效，请换一个支持的强度。',
  configUnsupportedServiceTier: '不支持回复速度“{tier}”。请选择标准（default）或快速（priority）。',
  configContextBudget: '上下文长度上限必须是大于 0 的整数。',
  configIncludeHiddenModels: '请将 includeHiddenModels 设为 true 或 false。',
  configIdleTimeout: '请用大于 0 的整数设置回复超时时间，单位为毫秒。',
  configApiBaseInvalid: '请填写 https://api.openai.com 下的完整 API 地址。本地测试可用本机地址。',
  configApiBaseCredentials: '请从 API 地址中去掉用户名、密码、查询参数（?）和片段（#）。',
  configApiBaseOrigin: '无法将凭证发送到 {origin}。请使用 {allowed} 或本机测试地址。',
  configApiRequestOrigin: '请求目标与设置的 API 地址不符，已阻止发送。',
  registrationRollbackFailed: '模型服务更名失败，原名称也无法恢复。请填写有效的服务名称并保存。',

  unsupportedContent: '消息未发送。ChatGPT 不支持在此处（{where}）使用 {kind} 类型的内容。',
  providerReportedError: 'ChatGPT 未能完成请求。',
  providerRateLimited: '请求过于频繁，请稍后重试。',
  providerHttp: 'ChatGPT 请求失败（HTTP {status}）。',
  streamNoTerminal: '连接中断，ChatGPT 还没回复完，请重试。',
  contextExceeded: '对话超出模型的长度上限。请缩短消息或新建对话。',
  quotaExceeded: '当前账户的额度已用完，请检查套餐或余额。',
  callAborted: '已取消请求。',
}

/** Match the original English diagnostics from OAuth, JWT, settings and DSH.
 * Keep log text independent of the wording shown to users in either language.
 */
const diagnosticEn = {
  controlPlaneTimeout: 'ChatGPT connection timed out. Check your network and retry; the saved account was not changed.',

  storeLocked: 'The account store is busy or has an orphan writer lock. Stop every DSH and SIWC process, confirm the lock owner is no longer running, then remove only the adjacent .lock file and retry. Never delete or share the account file.',
  storePermissions: 'dsh-chatgpt-siwc: credential store {path} is readable by other users; run `chmod 600` on it (it holds your ChatGPT OAuth tokens)',
  storeFormat: 'dsh-chatgpt-siwc: credential store at {path} is not a JSON object',
  planTokenRefused: 'the ChatGPT plan token was refused. Run `dsh-chatgpt-siwc login` to sign in again.',
  planNotGrantedForApp: "this ChatGPT account is signed in, but plan usage was not granted for this app. Check the app's plan access and per-app cap in ChatGPT settings (Manage usage), then sign in again.",

  // Sign-in state.
  notSignedIn: 'Not signed in with ChatGPT. Run `dsh-chatgpt-siwc login` or `/chatgpt login` first.',
  signInMissing: 'ChatGPT sign-in is missing or no longer valid. Run `dsh-chatgpt-siwc login` (or sign in from the harness settings) and try again.',
  sessionExpired: 'ChatGPT session expired or was disconnected. Sign in again.',
  noRefreshToken: 'no refresh token stored; sign in again',
  loginInProgress: 'a ChatGPT sign-in is already in progress',
  loginCouldNotStart: 'ChatGPT sign-in could not start',
  signOutStillInProgress: 'ChatGPT sign-out is still in progress',
  signOutAlreadyInProgress: 'ChatGPT sign-out is already in progress',

  // Loopback callback.
  callbackStateMismatch: 'Sign-in callback state did not match this attempt. Nothing was exchanged.',
  authorizationFailed: 'Authorization failed: {error}',
  callbackNoCode: 'Authorization callback carried no code.',
  attemptAlreadyCompleted: 'This sign-in attempt already completed. Start the sign-in again for a new one.',
  signInDeadline: 'The sign-in did not complete in time. Run the sign-in again.',
  signInEnded: 'The sign-in attempt ended. Run the sign-in again to retry.',
  callbackTimeout: 'sign-in callback did not arrive in time',
  signInAborted: 'sign-in aborted',
  listenerNoPort: 'loopback listener has no port',

  // Token exchange and registration.
  tokenRefused: 'token endpoint refused the request: {detail}',
  tokenNoAccessToken: 'token endpoint returned no access token',
  tokenNoIdToken: 'token response carried no ID token; identity cannot be validated',
  unknownAccount: 'no registration for client id {clientId}',
  clientIdMismatch: 'callback returned a different client id than the selected account',
  registrationIncomplete: 'registration callback returned no issued client id',
  identityMismatch: 'signed-in identity does not match the selected account',

  // ID-token verification.
  jwtSegmentNotObject: 'JWT segment is not a JSON object',
  idTokenNotJwt: 'ID token is not a JWT',
  jwksFetchFailed: 'JWKS fetch failed (HTTP {status})',
  jwksNoKeys: 'JWKS document has no keys',
  idTokenAlg: 'ID token alg is {alg}, expected RS256',
  idTokenNoKid: 'ID token has no kid',
  idTokenUnknownKid: 'no JWKS key for kid {kid}',
  idTokenSignature: 'ID token signature does not verify',
  idTokenIssuer: 'ID token issuer {issuer} is not {expected}',
  idTokenAudience: 'ID token audience does not match the issued client id',
  idTokenAzp: 'ID token azp does not match the issued client id',
  idTokenExpired: 'ID token is expired',
  idTokenNotYetValid: 'ID token is not yet valid',
  idTokenNonce: 'ID token nonce does not match this sign-in attempt',
  idTokenNoSubject: 'ID token has no subject',

  // Model catalog.
  modelCatalogHttp: 'model catalog request failed (HTTP {status})',
  modelCatalogNotObject: 'model catalog response is not an object',
  modelCatalogNoRows: 'model catalog response contains neither models nor data',

  // Configuration.
  configProviderEmpty: 'provider route name must not be empty',
  configAppNameEmpty: 'app name must not be empty',
  configUnsupportedEffort: 'unsupported reasoning effort "{effort}"',
  configUnsupportedServiceTier: 'unsupported service tier "{tier}"',
  configContextBudget: 'context budget must be a positive integer',
  configIncludeHiddenModels: 'includeHiddenModels must be a boolean',
  configIdleTimeout: 'stream idle timeout must be a positive integer in milliseconds',
  configApiBaseInvalid: 'API base URL must be an absolute URL on https://api.openai.com (or a loopback host for local testing)',
  configApiBaseCredentials: 'API base URL must not carry credentials, a query, or a fragment',
  configApiBaseOrigin: 'API base URL origin {origin} is not allowed; the ChatGPT plan token is only sent to {allowed} (or a loopback host for local testing)',
  configApiRequestOrigin: 'API request URL left the configured API origin',
  registrationRollbackFailed: 'provider rename and rollback failed; the inconsistent route was removed. Save a valid provider route to restore it.',

  // Provider / stream.
  unsupportedContent: 'ChatGPT plan route does not accept {kind} input ({where}); the request was not sent.',
  providerReportedError: 'the provider reported an error',
  providerRateLimited: 'rate limited by the provider',
  providerHttp: 'the provider answered HTTP {status}',
  streamNoTerminal: 'the Responses stream ended without a terminal event',
  callAborted: 'the call was aborted',
  signInFailedCode: '{code}: ChatGPT sign-in could not be completed. Try again.',
  signInFailedHost: 'ChatGPT sign-in could not be completed on this host. Try again.',
  registrationMalformed: 'registration callback returned a malformed client id',
  refreshMismatch: 'refreshed identity does not match the selected account',
  refreshNotReady: 'ChatGPT is not ready to renew this connection yet. Try again shortly.',
  idTokenFuture: "ID token was issued in the future; check this computer's clock",
  configModelEmpty: 'model override id must not be empty',
  configModelContext: 'model override contextWindow for "{model}" must be a positive integer',
  configModelEffort: 'unsupported reasoning effort "{effort}" in model override for "{model}"',
} satisfies Partial<Record<ErrorMessageKey, string>>

/** Both error dictionaries. */
export const errorMessages: Dictionaries<ErrorMessageKey> = { en: errorEn, zh: errorZh }

const matcher = compileMatcher<ErrorMessageKey>(errorEn)
const diagnostics = compileMatcher(diagnosticEn)

/**
 * Recover the message key and parameters from an English error message
 * produced by one of this plugin's modules.
 * @returns the key and parameters, or `undefined` for unrecognized text
 *   (provider-supplied detail, foreign errors).
 */
export function matchErrorMessage(text: string): { key: ErrorMessageKey; params: Record<string, string> } | undefined {
  return matcher.match(text) ?? diagnostics.match(text)
}
