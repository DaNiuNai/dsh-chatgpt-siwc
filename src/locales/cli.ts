/**
 * Copy for the `dsh-chatgpt-siwc` CLI (`src/bin.ts`), English and
 * Simplified Chinese, plus the CLI's language selection. JSON output, error
 * codes, command names, flags and URLs are never translated.
 *
 * @module dsh-chatgpt-siwc/locales/cli
 */

import { asLocale, compileMatcher, formatMessage, localeFromEnv, type Dictionaries, type Locale, type MessageParams } from '#siwc-lib/i18n'

export const cliEn = {
  loginPlanGranted: 'You can now choose a ChatGPT model in DSH.',
  loginPlanNotGranted: 'Check this app’s access and usage limit in ChatGPT settings.',
  firstSignIn: 'ChatGPT created a connection for DSH on this device.',
  notSignedIn: 'Run dsh-chatgpt-siwc login to sign in.',
  registrationOnly: 'ChatGPT created a connection, but sign-in is incomplete. Run login again with the same account file. Use --new only for a separate connection.',
  statusPlanGranted: 'Plan access granted.',
  statusPlanNotGranted: 'Sign in again and allow this app to use your ChatGPT plan.',
  signedOutRevoked: 'Signed out. OpenAI ended this session.',
  signedOutRevokedEmail: 'Signed out of {email}. OpenAI ended this session.',
  signedOutLocal: 'Signed out on this device. OpenAI hasn’t confirmed that the session ended. Check the connection in ChatGPT settings.',
  usage: 'dsh-chatgpt-siwc <command> [options]',
  usageLogin: '  login     [--name <app name>] [--client-id <oaiapp_…>] [--new] [--no-browser] [--store <path>]\n            Sign in and allow access to your ChatGPT plan.',
  usageDoctor: '  doctor    [--store <path>]  Check the installation, account file and sign-in port. Prints JSON without tokens.',
  usageDiscover: '  discover  [--refresh] [--json] [--store <path>]  Check sign-in and models. Use --refresh to update the list.',
  usageStatus: '  status    [--store <path>]  Check your account and plan access.',
  usageModels: '  models    [--store <path>]  Update and list models and reasoning levels.',
  usageLogout: '  logout    [--purge] [--store <path>]  Sign out. Add --purge to remove the local account record too.',
  usageLang: '  --lang <zh|en>  Choose Chinese or English. Defaults to the system language.',
  badLang: '“{value}” is not supported. Use --lang zh or --lang en.',
  discoverStore: 'Account file · {path}',
} as const

/** Every key the CLI's own dictionary carries. */
export type CliMessageKey = keyof typeof cliEn

export const cliZh: Record<CliMessageKey, string> = {
  loginPlanGranted: '现在可以在 DSH 中选择 ChatGPT 模型了。',
  loginPlanNotGranted: '请在 ChatGPT 设置中检查此应用的套餐权限和用量上限。',
  firstSignIn: 'ChatGPT 已为这台设备上的 DSH 建立连接。',
  notSignedIn: '尚未登录。请运行 dsh-chatgpt-siwc login。',
  registrationOnly: '应用已注册，登录未完成。ChatGPT 已保存这条连接，请使用同一账户文件再次运行 login。只有需要另建连接时才加 --new。',
  statusPlanGranted: '已授权使用套餐。',
  statusPlanNotGranted: '尚未授权使用套餐。请重新登录并允许使用套餐。',
  signedOutRevoked: '已退出登录，OpenAI 已结束本次会话。',
  signedOutRevokedEmail: '账户 {email} 已退出登录，OpenAI 已结束本次会话。',
  signedOutLocal: '已在本机退出登录。尚未确认 OpenAI 是否已结束会话，请在 ChatGPT 设置中检查登录连接。',
  usage: 'dsh-chatgpt-siwc <命令> [选项]',
  usageLogin: '  login     [--name <应用名称>] [--client-id <oaiapp_…>] [--new] [--no-browser] [--store <路径>]\n            登录 ChatGPT 并允许使用套餐。',
  usageDoctor: '  doctor    [--store <路径>]  检查安装、账户文件和登录端口。输出不含令牌的 JSON。',
  usageDiscover: '  discover  [--refresh] [--json] [--store <路径>]  查看登录状态和模型。加 --refresh 可更新列表。',
  usageStatus: '  status    [--store <路径>]  查看账户和套餐授权状态。',
  usageModels: '  models    [--store <路径>]  更新并列出模型和推理强度。',
  usageLogout: '  logout    [--purge] [--store <路径>]  退出登录。加 --purge 会一并删除该账户的本地记录。',
  usageLang: '  --lang <zh|en>  选择中文或英文。默认跟随系统语言。',
  badLang: '不支持“{value}”。请使用 --lang zh 或 --lang en。',
  discoverStore: '账户文件 · {path}',
}

/** Both CLI dictionaries. */
export const cliMessages: Dictionaries<CliMessageKey> = { en: cliEn, zh: cliZh }

/**
 * Progress lines the sign-in flow reports (minted in English by
 * `src/oauth.ts`). The CLI re-renders recognized lines; anything else —
 * notably the authorization URL itself — is printed unchanged.
 */
export const reporterEn = {
  openThisUrl: 'If the sign-in page doesn’t open, open this link in your browser.',
  refuseNonHttps: 'Can’t open the sign-in link. It must use HTTPS.',
  listening: 'Waiting for ChatGPT to confirm sign-in on this device (127.0.0.1, path {path}).',
  signedIn: 'Signed in.',
  signedInAs: 'Signed in as {email}.',
  planGranted: 'Plan access granted. Chats count toward your ChatGPT plan limits.',
  planNotGranted: 'You’re signed in. To start chatting, sign in again and allow plan access.',
} as const

/** Every recognized sign-in progress line. */
export type ReporterLineKey = keyof typeof reporterEn

export const reporterZh: Record<ReporterLineKey, string> = {
  openThisUrl: '如果登录页没有自动打开，请在浏览器中打开下方链接。',
  refuseNonHttps: '无法打开登录链接。请使用 HTTPS 链接。',
  listening: '正在等待 ChatGPT 确认登录（本机 127.0.0.1，路径 {path}）。',
  signedIn: '已登录。',
  signedInAs: '已登录账户 {email}。',
  planGranted: '已授权使用套餐。对话会消耗你的 ChatGPT 套餐额度。',
  planNotGranted: '尚未授权使用套餐。请重新登录并允许使用套餐，然后再开始对话。',
}

/** Both reporter-line dictionaries. */
export const reporterMessages: Dictionaries<ReporterLineKey> = { en: reporterEn, zh: reporterZh }

const reporterMatcher = compileMatcher<ReporterLineKey>(reporterEn)

/** Render a CLI message. */
export function cliText(key: CliMessageKey, locale: Locale, params?: MessageParams): string {
  return formatMessage(cliMessages[locale][key], params)
}

/** Re-render one sign-in progress line in `locale`; unrecognized lines pass through. */
export function localizeReporterLine(line: string, locale: Locale): string {
  if (locale === 'en') return line
  const found = reporterMatcher.match(line)
  return found === undefined ? line : formatMessage(reporterMessages[locale][found.key], found.params)
}

/** The full usage text, one line per entry. */
export function usageLines(locale: Locale): string[] {
  return (['usage', 'usageLogin', 'usageStatus', 'usageModels', 'usageLogout', 'usageDoctor', 'usageDiscover', 'usageLang'] as const)
    .map(key => cliText(key, locale))
}

/** The CLI's language decision and its arguments with `--lang` removed. */
export interface CliLanguage {
  locale: Locale
  args: string[]
  /** Set when `--lang` carried an unsupported value (the locale then comes from the environment). */
  invalid?: string
}

/**
 * Decide the CLI language: an explicit `--lang zh|en` (or `--lang=…`) wins;
 * otherwise POSIX `LC_ALL` → `LC_MESSAGES` → `LANG` (`zh_*` → `zh`); else `en`.
 * @param argv - the arguments after the executable name.
 * @param env - the process environment.
 */
export function resolveCliLanguage(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): CliLanguage {
  const args: string[] = []
  let explicit: string | undefined
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === '--lang') { explicit = argv[i + 1] ?? ''; i++; continue }
    if (arg.startsWith('--lang=')) { explicit = arg.slice('--lang='.length); continue }
    args.push(arg)
  }
  const fromEnv = localeFromEnv(env)
  if (explicit === undefined) return { locale: fromEnv, args }
  const normalized = explicit.trim().toLowerCase()
  const chosen = normalized === 'zh' || normalized === 'en' ? normalized : asLocale(normalized)
  return chosen === undefined
    ? { locale: fromEnv, args, invalid: explicit }
    : { locale: chosen, args }
}
