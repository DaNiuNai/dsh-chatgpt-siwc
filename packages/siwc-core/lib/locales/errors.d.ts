/**
 * User-facing errors shared by the browser, sign-in pages and CLI.
 * Machine codes stay separate. Keep this module free of Node APIs.
 */
import { type Dictionaries } from '../i18n.ts';
export declare const errorEn: {
    readonly controlPlaneTimeout: "ChatGPT didn’t respond in time. Check your connection and try again. Your saved account is unchanged.";
    readonly storeLocked: "The account file is locked. Close all DSH and SIWC processes. Confirm the process holding the lock has stopped. If the lock remains, delete only the matching .lock file and retry. Never delete or share the account file.";
    readonly storePermissions: "Other users may be able to access {path}. This file contains ChatGPT credentials. Use `chmod 600` on the file to restrict access to its owner.";
    readonly storeFormat: "The account file at {path} must contain a JSON object. Check the file or the configured path.";
    readonly planUsageLimitExceeded: "You’ve reached the limit for this app or your ChatGPT plan. Check both limits in ChatGPT settings at {url}";
    readonly planUsageUnavailable: "Your ChatGPT plan is temporarily unavailable. Check your plan at {url}";
    readonly planNotEntitled: "This account can’t use its plan in other apps. Sign in with an eligible ChatGPT Plus or Pro account.";
    readonly planNotGranted: "This app needs permission to use your ChatGPT plan. Sign in again and allow plan access.";
    readonly planRefused: "ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url}";
    readonly planRefusedWithDetail: "ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url} — {detail}";
    readonly planRequestFailed: "Couldn’t use your ChatGPT plan for this request. Try again later.";
    readonly planTokenRefused: "ChatGPT didn’t accept your sign-in. Run `dsh-chatgpt-siwc login` to sign in again.";
    readonly planNotGrantedForApp: "You’re signed in, but this app needs permission to use your plan. Check its access and usage limit in ChatGPT settings, then sign in again.";
    readonly notSignedIn: "Sign in to ChatGPT first. Run `dsh-chatgpt-siwc login` or `/chatgpt login`.";
    readonly signInMissing: "Sign in to ChatGPT in the plugin settings or run `dsh-chatgpt-siwc login`, then try again.";
    readonly sessionExpired: "Your ChatGPT session ended. Sign in again.";
    readonly noRefreshToken: "Can’t renew this session. Sign in again.";
    readonly loginInProgress: "Finish the current ChatGPT sign-in or cancel it before trying again.";
    readonly loginInProgressShort: "Sign-in is already in progress. Check your browser.";
    readonly loginCouldNotStart: "Couldn’t start ChatGPT sign-in. Try again.";
    readonly signOutStillInProgress: "Wait for sign-out to finish before signing in again.";
    readonly signOutAlreadyInProgress: "Already signing out of ChatGPT. Please wait.";
    readonly accountRequestFailed: "Couldn’t complete this account action. Try again.";
    readonly signInFailedCode: "ChatGPT sign-in failed ({code}). Try again.";
    readonly signInFailedHost: "Couldn’t sign in to ChatGPT on this device. Try again.";
    readonly manualCallbackInvalid: "Copy the full address starting with http://127.0.0.1: from the browser after approval. Use the address from this sign-in attempt.";
    readonly manualCallbackFailed: "Couldn’t finish sign-in with that address. Check that you copied the full address or start again.";
    readonly callbackStateMismatch: "This link doesn’t match the current sign-in. The approval code was not used.";
    readonly authorizationFailed: "ChatGPT couldn’t authorize this app ({error}).";
    readonly callbackNoCode: "ChatGPT didn’t send a sign-in code.";
    readonly attemptAlreadyCompleted: "This sign-in link is no longer active. Start a new sign-in.";
    readonly signInDeadline: "Sign-in timed out. Please try again.";
    readonly signInEnded: "This sign-in ended before it could finish.";
    readonly callbackTimeout: "Timed out waiting for approval. Sign in again.";
    readonly signInAborted: "Sign-in cancelled.";
    readonly listenerNoPort: "Couldn’t open a local port for sign-in. Try again.";
    readonly tokenRefused: "ChatGPT rejected the request for access ({detail}).";
    readonly tokenHttpError: "OpenAI rejected the token request (HTTP {status}).";
    readonly tokenRequestDenied: "OpenAI rejected the token request (HTTP {status}, {code}).";
    readonly tokenRegionUnsupported: "OpenAI rejected the request because the country or region is unsupported (HTTP {status}, {code}). Check the location of the device running DSH.";
    readonly tokenGrantInvalid: "The authorization has expired or is invalid. Start sign-in again (HTTP {status}, {code}).";
    readonly tokenNoAccessToken: "ChatGPT didn’t send the access credentials. Sign in again.";
    readonly tokenNoIdToken: "ChatGPT didn’t send the information needed to verify your identity.";
    readonly connectionChanged: "The selected connection changed. Refresh the account status before trying again.";
    readonly connectionExists: "ChatGPT returned a connection already saved on this device. Check the account and try again.";
    readonly connectionPlanMissing: "The new connection needs permission to use your ChatGPT plan. Your previous connection is unchanged.";
    readonly connectionIncomplete: "The new connection could not be saved for later use. Your previous connection is unchanged.";
    readonly unknownAccount: "No local account matches app ID {clientId}. Check the ID or sign in again.";
    readonly clientIdMismatch: "This sign-in is for a different app. Start again from the plugin.";
    readonly registrationIncomplete: "ChatGPT didn’t return an app ID. Please try again.";
    readonly registrationMalformed: "ChatGPT returned an invalid app ID. Try again.";
    readonly identityMismatch: "Sign in with the ChatGPT account you selected.";
    readonly refreshMismatch: "The renewed session belongs to a different account. Sign in again.";
    readonly refreshNotReady: "ChatGPT can’t renew your session yet. Try again shortly.";
    readonly jwtSegmentNotObject: "Part of the sign-in information has an invalid format.";
    readonly idTokenNotJwt: "ChatGPT returned invalid sign-in information.";
    readonly jwksFetchFailed: "Couldn’t get the keys to verify your identity (HTTP {status}). Check your connection.";
    readonly jwksNoKeys: "ChatGPT returned no keys to verify your identity.";
    readonly idTokenAlg: "Can’t verify the signature. It uses {alg} and requires RS256.";
    readonly idTokenNoKid: "The sign-in information doesn’t specify a verification key.";
    readonly idTokenUnknownKid: "Couldn’t find verification key {kid}.";
    readonly idTokenSignature: "Couldn’t verify the signature on your sign-in information.";
    readonly idTokenIssuer: "Sign-in information came from {issuer}. Expected {expected}.";
    readonly idTokenAudience: "These sign-in details were issued for another app.";
    readonly idTokenAzp: "The app ID on the authorization doesn’t match this app.";
    readonly idTokenExpired: "Your sign-in information expired. Sign in again.";
    readonly idTokenNotYetValid: "Your sign-in information is not valid yet. Check your device’s clock.";
    readonly idTokenFuture: "The sign-in time is ahead of this device’s clock. Check the date and time.";
    readonly idTokenNonce: "This identity check belongs to a different sign-in attempt.";
    readonly idTokenNoSubject: "ChatGPT didn’t provide an account ID.";
    readonly modelCatalogHttp: "Couldn’t load the model list (HTTP {status}). Try again later.";
    readonly modelCatalogNotObject: "ChatGPT returned an unreadable model list. Try again later.";
    readonly modelCatalogNoRows: "ChatGPT didn’t return a model list. Try again later.";
    readonly catalogAccountChanged: "Your account changed. Refresh the model list again.";
    readonly usageAccountChanged: "Your account changed, so usage for this reply wasn’t saved.";
    readonly usageWindowAccountChanged: "Your account changed, so the latest usage limits weren’t saved.";
    readonly configProviderEmpty: "Enter a provider name.";
    readonly configAppNameEmpty: "Enter an app name.";
    readonly configUnsupportedEffort: "Reasoning level “{effort}” isn’t supported. Choose another level.";
    readonly configModelEmpty: "Enter a model ID in modelOverrides.";
    readonly configModelContext: "Set contextWindow for “{model}” to a whole number above 0.";
    readonly configModelEffort: "Choose a supported reasoning level for “{model}”. “{effort}” isn’t available.";
    readonly configUnsupportedServiceTier: "Unknown response speed “{tier}”. Use default or priority.";
    readonly configContextBudget: "Set the context limit to a whole number above 0.";
    readonly configIncludeHiddenModels: "Set includeHiddenModels to true or false.";
    readonly configIdleTimeout: "Set the response timeout in milliseconds to a whole number above 0.";
    readonly configApiBaseInvalid: "Use a full API address on https://api.openai.com or a local address for testing.";
    readonly configApiBaseCredentials: "Remove the username, password, query (?) and fragment (#) from the API address.";
    readonly configApiBaseOrigin: "Can’t send credentials to {origin}. Use {allowed} or a local test server.";
    readonly configApiRequestOrigin: "Request blocked because the destination differs from the configured API address.";
    readonly registrationRollbackFailed: "Couldn’t change or restore the provider name. Save a valid name to reconnect.";
    readonly unsupportedContent: "Message not sent. ChatGPT can’t accept {kind} here ({where}).";
    readonly providerReportedError: "ChatGPT couldn’t complete your request.";
    readonly providerRateLimited: "Too many requests. Wait a moment and try again.";
    readonly providerHttp: "ChatGPT couldn’t complete your request (HTTP {status}).";
    readonly streamNoTerminal: "The connection closed before ChatGPT finished replying. Please try again.";
    readonly contextExceeded: "This conversation is too long for the model. Shorten the message or start a new chat.";
    readonly quotaExceeded: "This account has no usage left. Check your plan or balance.";
    readonly callAborted: "Request cancelled.";
};
export type ErrorMessageKey = keyof typeof errorEn;
export declare const errorZh: Record<ErrorMessageKey, string>;
/** Both error dictionaries. */
export declare const errorMessages: Dictionaries<ErrorMessageKey>;
/**
 * Recover the message key and parameters from an English error message
 * produced by one of this plugin's modules.
 * @returns the key and parameters, or `undefined` for unrecognized text
 *   (provider-supplied detail, foreign errors).
 */
export declare function matchErrorMessage(text: string): {
    key: ErrorMessageKey;
    params: Record<string, string>;
} | undefined;
