/**
 * Copy for the loopback sign-in pages (`src/pages.ts`), English and
 * Simplified Chinese. Values are static, trusted text inserted into HTML
 * as-is; only interpolated values (email, error text) are escaped.
 *
 * @module dsh-chatgpt-siwc/locales/pages
 */
import type { Dictionaries } from '#siwc-lib/i18n';
export declare const pageEn: {
    readonly titleSuffix: "DeepSeek Harness";
    readonly waitingTitle: "Signing in";
    readonly waitingHeading: "Signing in with ChatGPT";
    readonly waitingAria: "Waiting";
    readonly waitingBody: "Finish signing in on the OpenAI page. This tab will update automatically.";
    readonly waitingPassword: "Your ChatGPT password stays private. DeepSeek Harness can’t see it.";
    readonly successTitle: "Signed in";
    readonly successHeading: "You're signed in";
    readonly planActiveLead: "Plan access granted.";
    readonly planActiveBody: " Chats through this plugin count toward your ChatGPT plan limits.";
    readonly planMissing: "This app still needs permission to use your ChatGPT plan. Sign in again and allow plan access to start chatting.";
    readonly firstTimeHint: "Open Usage in ChatGPT settings to check your usage or set a limit for this app.";
    readonly previousSessionRevoked: "DSH cleared the old credentials. OpenAI confirmed the previous session ended.";
    readonly previousSessionUnconfirmed: "DSH cleared the old credentials, but OpenAI hasn’t confirmed the previous session ended. Check your login connections in ChatGPT settings.";
    readonly successClose: "You can close this tab and return to DeepSeek Harness.";
    readonly errorTitle: "Sign-in failed";
    readonly errorHeading: "Sign-in didn't complete";
    readonly errorRetry: "Check the error and the connection on the device running DSH. Return to the ChatGPT account panel to try again with a new sign-in link.";
};
/** Every key the sign-in pages' dictionary carries. */
export type PageMessageKey = keyof typeof pageEn;
export declare const pageZh: Record<PageMessageKey, string>;
/** Both page dictionaries. */
export declare const pageMessages: Dictionaries<PageMessageKey>;
