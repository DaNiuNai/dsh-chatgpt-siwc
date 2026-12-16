/**
 * Copy for the ChatGPT SIWC card, in the two locales the harness ships.
 *
 * The card's own copy plus the plugin's error vocabulary (from
 * `../locales/errors.ts`), each error key prefixed `err` (`planNotGranted`
 * → `errPlanNotGranted`), so an account error renders through `ctx.locale`
 * in the active language. Both dictionaries are registered together as
 * `ctx.locale.register(NS, { zh, en })`; templates use the host's `{name}`
 * placeholders.
 *
 * @module dsh-chatgpt-siwc/client/locales
 */

import { errorEn, errorZh, type ErrorMessageKey } from '#siwc-lib/locales/errors'

/** The card dictionary key an error message key renders under. */
export type SiwcErrorLocaleKey = `err${Capitalize<ErrorMessageKey>}`

/** Map an error message key to its card dictionary key. */
export function errorLocaleKey(key: ErrorMessageKey): SiwcErrorLocaleKey {
  return `err${key.charAt(0).toUpperCase()}${key.slice(1)}` as SiwcErrorLocaleKey
}

function prefixErrors(dictionary: Readonly<Record<ErrorMessageKey, string>>): Record<SiwcErrorLocaleKey, string> {
  const out = {} as Record<SiwcErrorLocaleKey, string>
  for (const key of Object.keys(dictionary) as ErrorMessageKey[]) out[errorLocaleKey(key)] = dictionary[key]
  return out
}

/** The card's own English copy. */
export const cardEn = {
  title: 'Sign in with ChatGPT',
  summary: 'Sign in and allow plan access to use ChatGPT models in DeepSeek Harness.',
  unavailable: 'DSH can’t show the settings for this plugin.',
  readOnly: 'These settings are read-only here. Edit your DSH profile to change them.',
  save: 'Save settings',
  saving: 'Saving…',
  saveFailed: 'Couldn’t save settings. Your edits are still here. Try saving again.',
  overridden: 'Custom',
  reset: 'Reset',
  invalidText: 'Check this value or reset the field.',
  providerLabel: 'Provider name',
  providerHint: 'DSH uses this name to find the plugin. Keep the default unless your configuration uses a different name.',
  agentNameHintLabel: 'App name',
  agentNameHintHint: 'ChatGPT shows this name when you first approve access. Use the same name on each device.',
  effortLabel: 'Default reasoning effort',
  effortHint: 'Choose how much the model thinks before replying. A setting in the chat takes priority. Levels vary by model.',
  effortDefault: 'Model default',
  effortNone: 'None',
  effortMinimal: 'Minimal',
  effortLow: 'Low',
  effortMedium: 'Medium',
  effortHigh: 'High',
  effortXHigh: 'Extra high',
  effortMax: 'Max',
  effortUltra: 'Ultra',
  placementLabel: 'System prompt placement',
  placementHint: 'Auto puts reusable prompts in the first developer message on GPT-6.2 and later for prompt caching. Changing placement can cause a cache miss.',
  placementAuto: 'Automatic',
  placementInstructions: 'Top-level instructions',
  placementDeveloper: 'First developer message',
  serviceTierLabel: 'Response speed',
  serviceTierHint: 'Fast mode may use up your plan allowance sooner. Only some models support it, and faster replies aren’t guaranteed.',
  serviceTierDefault: 'Use DSH settings',
  serviceTierOptionDefault: 'Standard',
  serviceTierOptionPriority: 'Fast',
  contextBudgetLabel: 'Context limit (tokens)',
  contextBudgetHint: 'Limit how much of a chat a model can use at once. Leave blank for the model’s own limit.',
  invalidContextBudget: 'Enter a whole number greater than 0 or leave this blank.',
  includeHiddenModelsLabel: 'Show hidden chat models',
  includeHiddenModelsHint: 'Adds hidden chat models to the picker. To show utility models too, list them in the settings below.',
  modelOverridesLabel: 'Settings by model (JSON)',
  modelOverridesHint: 'Set the context limit or add missing reasoning levels. Replace MODEL_ID with a model ID. Leave blank to clear. {"MODEL_ID": {"contextWindow": 32000, "efforts": ["low", "high"]}}',
  invalidModelOverrides: 'Check the JSON for each model ID. Use a positive whole number for contextWindow and a list of supported levels for efforts.',
  apiBaseUrlLabel: 'API address',
  apiBaseUrlHint: 'Leave blank for https://api.openai.com/v1. For local tests, use only a server you trust.',
  storePathLabel: 'Account file path',
  storePathHint: 'Keep this file private. Leave blank to save sign-in details in the DSH home folder.',
  signInTitle: 'How to sign in',
  signInBody: 'Use the button under ChatGPT account below or run dsh-chatgpt-siwc login in a terminal.',
  manageUsage: 'Manage plan usage',

  localBurn: '{requests} requests · {input} uncached input tokens · {cached} cached input tokens · {output} output tokens.',
  cacheHitRate: 'Cache hit rate {pct}%.',
  localBurnNote: 'These totals cover this plugin on this device. Check ChatGPT for your remaining allowance.',
  catalogTitle: 'Model list',
  catalogUpdatedAt: 'Updated {time}',
  refreshCatalog: 'Refresh models',
  catalogEmpty: 'Select “Refresh models” to load the models for this account.',
  catalogColModel: 'Model',
  catalogColContext: 'Context (tokens)',
  catalogColMaxContext: 'Reported maximum',
  catalogColEfforts: 'Reasoning effort',
  catalogColTier: 'Features',
  catalogFastBadge: 'Supports Fast',
  catalogHiddenBadge: 'Hidden',
  usageWindowTitle: 'Last reported usage and limits',
  usageWindowCaptured: 'As of {time}',
  usageWindowPrimary: 'Primary limit',
  usageWindowSecondary: 'Secondary limit',
  usageWindowUsed: '{pct}% used',
  usageWindowMinutes: '{minutes} min period',
  usageWindowReset: '{seconds} s until reset when recorded',

  manualSignInTitle: 'Still waiting after approval?',
  manualSignInBody: 'Open the sign-in link in a browser if needed. After approval, copy the full address from your browser and paste it below.',
  signInUrlLabel: 'Sign-in link',
  copySignInUrl: 'Copy sign-in link',
  copiedSignInUrl: 'Copied',
  copySignInUrlFailed: 'Select the link and copy it manually.',
  manualCallbackLabel: 'Address after approval',
  manualCallbackPlaceholder: 'http://127.0.0.1:1455/auth/callback?code=…&state=…',
  manualCallbackHint: 'Use the full address starting with http://127.0.0.1: even if the page won’t load. Keep it private.',
  completeSignIn: 'Complete sign-in',

  signInFailed: 'Sign-in failed. Please try again.',
  failedAt: 'Sign-in stopped at “{stage}”',
  stageListening: 'Start local sign-in',
  stageAuthorize: 'Wait for ChatGPT approval',
  stageCallback: 'Receive approval',
  stageRegistered: 'Register app',
  stageExchange: 'Get access to ChatGPT',
  stageVerify: 'Verify identity',
  stageSave: 'Save account',
  stageDone: 'Finish sign-in',
  accountTitle: 'ChatGPT account',
  accountDescription: 'Allow this plugin to use your ChatGPT plan when you sign in. Chats count toward your plan limits.',
  connected: 'Signed in',
  disconnected: 'Signed out',
  loading: 'Checking account…',
  planReady: 'Plan access granted',
  planMissing: 'Plan access needed. Select “Sign in again” and allow this app to use your plan.',
  waitingForSignIn: 'Finish signing in and approve plan access in your browser.',
  openSignIn: 'Open sign-in page',
  cancelSignIn: 'Cancel sign-in',
  refresh: 'Refresh status',
  working: 'Working…',
  signIn: 'Sign in with ChatGPT',
  reauthorize: 'Sign in again',
  signOut: 'Sign out',
  signOutConfirmTitle: 'Sign out of this plugin?',
  signOutConfirmBody: 'The plugin will clear your local sign-in and ask OpenAI to end this session. You’ll need to sign in again to use your plan.',
  keepConnected: 'Stay signed in',
  tokenRefreshes: 'Current access token expires',
} as const

/** The card's own keys (without the error vocabulary). */
export type SiwcCardOwnKey = keyof typeof cardEn

/** Every key this card's dictionary carries. */
export type SiwcCardLocaleKey = SiwcCardOwnKey | SiwcErrorLocaleKey

/** The card's own Simplified Chinese copy. */
export const cardZh: Record<SiwcCardOwnKey, string> = {
  title: '使用 ChatGPT 登录',
  summary: '登录并允许使用套餐后，就能在 DeepSeek Harness 里选择 ChatGPT 模型。',
  unavailable: '当前 DSH 无法显示插件设置。',
  readOnly: '这里的设置只能查看。请在 DSH 配置文件中修改。',
  save: '保存设置',
  saving: '正在保存…',
  saveFailed: '保存失败。已保留你在本页的修改，请重新保存。',
  overridden: '已自定义',
  reset: '重置',
  invalidText: '请检查填写的内容，或点击“重置”。',
  providerLabel: '模型服务名称',
  providerHint: 'DSH 通过这个名称找到插件。一般保留默认值即可。',
  agentNameHintLabel: '应用名称',
  agentNameHintHint: '首次授权时，ChatGPT 会显示这个名称。建议在各台设备上使用同一个名称。',
  effortLabel: '默认推理强度',
  effortHint: '控制模型回答前的思考程度。可选强度因模型而异，对话中单独选择的强度优先。',
  effortDefault: '使用模型默认值',
  effortNone: '关闭推理',
  effortMinimal: '最低',
  effortLow: '低',
  effortMedium: '中',
  effortHigh: '高',
  effortXHigh: '特高',
  effortMax: '最大',
  effortUltra: '极高（Ultra）',
  placementLabel: '系统提示位置',
  placementHint: '自动模式会在 GPT-6.2 及之后的模型上把可复用的系统提示放入首条开发者消息，以便缓存。切换位置可能导致一次缓存未命中。',
  placementAuto: '自动',
  placementInstructions: '顶层指令（instructions）',
  placementDeveloper: '首条开发者消息（developer）',
  serviceTierLabel: '回复速度',
  serviceTierHint: '快速模式只在模型支持时请求加速。实际速度可能不变，套餐额度可能消耗得更快。',
  serviceTierDefault: '跟随 DSH 设置',
  serviceTierOptionDefault: '标准',
  serviceTierOptionPriority: '快速',
  contextBudgetLabel: '上下文长度上限（token）',
  contextBudgetHint: '限制模型一次能参考多少对话内容。留空使用模型默认值，实际长度不会超过模型上限。',
  invalidContextBudget: '请输入大于 0 的整数，或留空。',
  includeHiddenModelsLabel: '显示隐藏的聊天模型',
  includeHiddenModelsHint: '在模型选择器中显示默认隐藏的聊天模型。要显示工具模型，还需在下方单独设置。',
  modelOverridesLabel: '单个模型的设置（JSON）',
  modelOverridesHint: '可以限制上下文长度，或补充模型未列出的推理强度。请将 MODEL_ID 换成模型 ID。留空可清除设置。 {"MODEL_ID": {"contextWindow": 32000, "efforts": ["low", "high"]}}',
  invalidModelOverrides: '请检查每个模型 ID 下的 JSON。contextWindow 要填正整数，efforts 要填支持的推理强度列表。',
  apiBaseUrlLabel: 'API 地址',
  apiBaseUrlHint: '留空使用 https://api.openai.com/v1。本地测试时，只填写可信的本机地址。',
  storePathLabel: '账户文件路径',
  storePathHint: '此文件保存登录信息，请勿分享。留空使用 DSH 主目录下的默认位置。',
  signInTitle: '登录方式',
  signInBody: '在下方“ChatGPT 账户”中登录，也可以在终端运行 dsh-chatgpt-siwc login。',
  manageUsage: '管理套餐用量',

  localBurn: '共 {requests} 次请求 · 新输入 {input} token · 复用缓存 {cached} token · 输出 {output} token。',
  cacheHitRate: '缓存命中率 {pct}%。',
  localBurnNote: '这里只统计本机插件用量。剩余额度请到 ChatGPT 查看。',
  catalogTitle: '模型列表',
  catalogUpdatedAt: '更新于 {time}',
  refreshCatalog: '刷新模型列表',
  catalogEmpty: '点击“刷新模型列表”，查看这个账户有哪些模型。',
  catalogColModel: '模型',
  catalogColContext: '上下文长度（token）',
  catalogColMaxContext: '最大上下文长度',
  catalogColEfforts: '推理强度',
  catalogColTier: '模型特点',
  catalogFastBadge: '支持快速模式',
  catalogHiddenBadge: '默认隐藏',
  usageWindowTitle: '上次记录的用量和限额',
  usageWindowCaptured: '记录于 {time}',
  usageWindowPrimary: '主要额度',
  usageWindowSecondary: '次要额度',
  usageWindowUsed: '已用 {pct}%',
  usageWindowMinutes: '周期 {minutes} 分钟',
  usageWindowReset: '记录时距重置还有 {seconds} 秒',

  manualSignInTitle: '授权后还在等待？',
  manualSignInBody: '如果还没登录，请在浏览器中打开下方链接并授权。授权后，复制浏览器地址栏中的完整网址，粘贴到下方。',
  signInUrlLabel: '登录链接',
  copySignInUrl: '复制登录链接',
  copiedSignInUrl: '已复制',
  copySignInUrlFailed: '复制失败。请选中链接后手动复制。',
  manualCallbackLabel: '授权后的网址',
  manualCallbackPlaceholder: 'http://127.0.0.1:1455/auth/callback?code=…&state=…',
  manualCallbackHint: '即使页面打不开，也请复制以 http://127.0.0.1: 开头的完整网址。请勿分享。',
  completeSignIn: '完成登录',

  signInFailed: '登录失败，请重试。',
  failedAt: '登录在“{stage}”这一步中断',
  stageListening: '准备本地登录',
  stageAuthorize: '等待 ChatGPT 授权',
  stageCallback: '接收授权结果',
  stageRegistered: '注册应用',
  stageExchange: '获取 ChatGPT 访问权限',
  stageVerify: '验证身份',
  stageSave: '保存账户',
  stageDone: '完成登录',
  accountTitle: 'ChatGPT 账户',
  accountDescription: '登录时请允许插件使用 ChatGPT 套餐。对话会消耗套餐额度。',
  connected: '已登录',
  disconnected: '未登录',
  loading: '正在检查账户…',
  planReady: '已授权使用套餐',
  planMissing: '尚未授权使用套餐。请点击“重新登录”，并允许插件使用套餐。',
  waitingForSignIn: '请在浏览器中登录，并允许插件使用套餐。',
  openSignIn: '打开登录页面',
  cancelSignIn: '取消登录',
  refresh: '刷新状态',
  working: '处理中…',
  signIn: '使用 ChatGPT 登录',
  reauthorize: '重新登录',
  signOut: '退出登录',
  signOutConfirmTitle: '要退出插件中的 ChatGPT 账户吗？',
  signOutConfirmBody: '插件会清除本机的登录凭证，并请求 OpenAI 结束本次登录。下次使用套餐时需要重新登录。',
  keepConnected: '保持登录',
  tokenRefreshes: '当前登录凭证有效期至',
}

/** The registered English dictionary. */
export const en: Record<SiwcCardLocaleKey, string> = { ...cardEn, ...prefixErrors(errorEn) }

/** The registered Simplified Chinese dictionary. */
export const zh: Record<SiwcCardLocaleKey, string> = { ...cardZh, ...prefixErrors(errorZh) }
