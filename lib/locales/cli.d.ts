/**
 * Copy for the `dsh-chatgpt-siwc` CLI (`src/bin.ts`), English and
 * Simplified Chinese, plus the CLI's language selection. JSON output, error
 * codes, command names, flags and URLs are never translated.
 *
 * @module dsh-chatgpt-siwc/locales/cli
 */
import { type Dictionaries, type Locale, type MessageParams } from '#siwc-lib/i18n';
export declare const cliEn: {
    readonly loginPlanGranted: "You can now choose a ChatGPT model in DSH.";
    readonly loginPlanNotGranted: "Check this app’s access and usage limit in ChatGPT settings.";
    readonly firstSignIn: "ChatGPT created a connection for DSH on this device.";
    readonly notSignedIn: "Run dsh-chatgpt-siwc login to sign in.";
    readonly registrationOnly: "ChatGPT created a connection, but sign-in is incomplete. Run login again with the same account file. Use --new only for a separate connection.";
    readonly statusPlanGranted: "Plan access granted.";
    readonly statusPlanNotGranted: "Sign in again and allow this app to use your ChatGPT plan.";
    readonly signedOutRevoked: "Signed out. OpenAI ended this session.";
    readonly signedOutRevokedEmail: "Signed out of {email}. OpenAI ended this session.";
    readonly signedOutLocal: "Signed out on this device. OpenAI hasn’t confirmed that the session ended. Check the connection in ChatGPT settings.";
    readonly usage: "dsh-chatgpt-siwc <command> [options]";
    readonly usageLogin: "  login     [--name <app name>] [--client-id <oaiapp_…>] [--new] [--no-browser] [--store <path>]\n            Sign in and allow access to your ChatGPT plan.";
    readonly usageDoctor: "  doctor    [--store <path>]  Check the installation, account file and sign-in port. Prints JSON without tokens.";
    readonly usageDiscover: "  discover  [--refresh] [--json] [--store <path>]  Check sign-in and models. Use --refresh to update the list.";
    readonly usageStatus: "  status    [--store <path>]  Check your account and plan access.";
    readonly usageModels: "  models    [--store <path>]  Update and list models and reasoning levels.";
    readonly usageLogout: "  logout    [--purge] [--store <path>]  Sign out. Add --purge to remove the local account record too.";
    readonly usageLang: "  --lang <zh|en>  Choose Chinese or English. Defaults to the system language.";
    readonly badLang: "“{value}” is not supported. Use --lang zh or --lang en.";
    readonly discoverStore: "Account file · {path}";
};
/** Every key the CLI's own dictionary carries. */
export type CliMessageKey = keyof typeof cliEn;
export declare const cliZh: Record<CliMessageKey, string>;
/** Both CLI dictionaries. */
export declare const cliMessages: Dictionaries<CliMessageKey>;
/**
 * Progress lines the sign-in flow reports (minted in English by
 * `src/oauth.ts`). The CLI re-renders recognized lines; anything else —
 * notably the authorization URL itself — is printed unchanged.
 */
export declare const reporterEn: {
    readonly openThisUrl: "If the sign-in page doesn’t open, open this link in your browser.";
    readonly refuseNonHttps: "Can’t open the sign-in link. It must use HTTPS.";
    readonly listening: "Waiting for ChatGPT to confirm sign-in on this device (127.0.0.1, path {path}).";
    readonly signedIn: "Signed in.";
    readonly signedInAs: "Signed in as {email}.";
    readonly planGranted: "Plan access granted. Chats count toward your ChatGPT plan limits.";
    readonly planNotGranted: "You’re signed in. To start chatting, sign in again and allow plan access.";
};
/** Every recognized sign-in progress line. */
export type ReporterLineKey = keyof typeof reporterEn;
export declare const reporterZh: Record<ReporterLineKey, string>;
/** Both reporter-line dictionaries. */
export declare const reporterMessages: Dictionaries<ReporterLineKey>;
/** Render a CLI message. */
export declare function cliText(key: CliMessageKey, locale: Locale, params?: MessageParams): string;
/** Re-render one sign-in progress line in `locale`; unrecognized lines pass through. */
export declare function localizeReporterLine(line: string, locale: Locale): string;
/** The full usage text, one line per entry. */
export declare function usageLines(locale: Locale): string[];
/** The CLI's language decision and its arguments with `--lang` removed. */
export interface CliLanguage {
    locale: Locale;
    args: string[];
    /** Set when `--lang` carried an unsupported value (the locale then comes from the environment). */
    invalid?: string;
}
/**
 * Decide the CLI language: an explicit `--lang zh|en` (or `--lang=…`) wins;
 * otherwise POSIX `LC_ALL` → `LC_MESSAGES` → `LANG` (`zh_*` → `zh`); else `en`.
 * @param argv - the arguments after the executable name.
 * @param env - the process environment.
 */
export declare function resolveCliLanguage(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): CliLanguage;
