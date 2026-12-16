/**
 * Copy for the loopback sign-in pages (`src/pages.ts`), English and
 * Simplified Chinese. Values are static, trusted text inserted into HTML
 * as-is; only interpolated values (email, error text) are escaped.
 *
 * @module dsh-chatgpt-siwc/locales/pages
 */

import type { Dictionaries } from '#siwc-lib/i18n'

export const pageEn = {
  titleSuffix: 'DeepSeek Harness',
  waitingTitle: 'Signing in',
  waitingHeading: 'Signing in with ChatGPT',
  waitingAria: 'Waiting',
  waitingBody: 'Finish signing in on the OpenAI page. This tab will update automatically.',
  waitingPassword: 'Your ChatGPT password stays private. DeepSeek Harness can’t see it.',
  successTitle: 'Signed in',
  successHeading: "You're signed in",
  planActiveLead: 'Plan access granted.',
  planActiveBody: ' Chats through this plugin count toward your ChatGPT plan limits.',
  planMissing: 'This app still needs permission to use your ChatGPT plan. Sign in again and allow plan access to start chatting.',
  firstTimeHint: 'Open Usage in ChatGPT settings to check your usage or set a limit for this app.',
  previousSessionRevoked: 'DSH cleared the old credentials. OpenAI confirmed the previous session ended.',
  previousSessionUnconfirmed: 'DSH cleared the old credentials, but OpenAI hasn’t confirmed the previous session ended. Check your login connections in ChatGPT settings.',
  successClose: 'You can close this tab and return to DeepSeek Harness.',
  errorTitle: 'Sign-in failed',
  errorHeading: "Sign-in didn't complete",
  errorRetry: 'Check the error and the connection on the device running DSH. Return to the ChatGPT account panel to try again with a new sign-in link.',
} as const

/** Every key the sign-in pages' dictionary carries. */
export type PageMessageKey = keyof typeof pageEn

export const pageZh: Record<PageMessageKey, string> = {
  titleSuffix: 'DeepSeek Harness',
  waitingTitle: '正在登录',
  waitingHeading: '正在使用 ChatGPT 登录',
  waitingAria: '等待中',
  waitingBody: '请在 OpenAI 页面完成登录。本页会自动更新。',
  waitingPassword: 'DeepSeek Harness 看不到你的 ChatGPT 密码。',
  successTitle: '已登录',
  successHeading: '登录成功',
  planActiveLead: '已授权使用套餐。',
  planActiveBody: '通过此插件对话会消耗你的 ChatGPT 套餐额度。',
  planMissing: '插件还没有使用套餐的权限。请重新登录并允许使用 ChatGPT 套餐，然后再开始对话。',
  firstTimeHint: '你可以在 ChatGPT 设置的“用量”中查看已用额度，或为此应用设置上限。',
  previousSessionRevoked: 'DSH 已清除本机旧凭证，OpenAI 已确认结束旧会话。',
  previousSessionUnconfirmed: 'DSH 已清除本机旧凭证。OpenAI 尚未确认结束旧会话，请在 ChatGPT 设置中检查登录连接。',
  successClose: '现在可以关闭此标签页，返回 DeepSeek Harness。',
  errorTitle: '登录失败',
  errorHeading: '登录未完成',
  errorRetry: '请先检查错误提示和运行 DSH 的设备网络，再回到 DSH 的“ChatGPT 账户”获取新的登录链接。',
}

/** Both page dictionaries. */
export const pageMessages: Dictionaries<PageMessageKey> = { en: pageEn, zh: pageZh }
