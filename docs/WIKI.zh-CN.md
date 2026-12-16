<!--
wiki:
  lang: zh-CN
  translation_of: WIKI.md
  source_sha256: adbb6b519ae722de6bc8611460c81c1ffb97ce1d3222ea0bdbda62487a3430c6   # full-bytes sha256 of WIKI.md at translation time; mismatch = stale
  source_commit: e1b88ea
  publish_as: Home-zh-CN.md
  release_note: 2.1.0 已发布（tag v2.1.0，npm latest）。2.2.0 新增 serviceTier、contextBudget、modelOverrides 钳位、includeHiddenModels、共享 mergeCatalogModels、设置卡片目录与遥测面板、被动用量窗口响应头采集，以及实时 DSH 会话与 priority/切换探针实测数据。
Translate prose and table text. Keep code, commands, paths, keys, and numbers unchanged.
If source_sha256 no longer matches WIKI.md, put the stale banner at the top until re-translated.
-->
<!-- STALE BANNER (use only when stale): > 本页翻译落后于英文版，以 [English](WIKI.md) 为准。 -->


# dsh-chatgpt-siwc

[English](WIKI.md) | **简体中文**

这个 DeepSeek Harness（DSH）插件通过官方 Sign in with ChatGPT（SIWC）流程使用你的 ChatGPT 套餐。插件动态注册 OAuth 应用，再用签发的访问令牌调用公开 Responses API。模型和推理力度来自账户目录。历史会话的整体命中率与[指令缓存探针](#指令缓存探针)衡量的是不同的问题。

| | |
| --- | --- |
| 状态 | 2.2.0 已准备发布（2026-12-02），构建于已发布的 2.1.0（`v2.1.0`）之上；见“状态与路线图” |
| 语言 / 运行时 | TypeScript，Node `^22.19.0 \|\| >=24.0.0`，DSH 宿主 `^0.2.2-rc.1 \|\| ^0.3.0-rc.2`（`package.json`） |
| 许可 | MIT |
| 最新发布 | [v2.1.0](https://github.com/calisweetleaf/dsh-siwc-native/releases/tag/v2.1.0)；2.2.0 是已准备的后续版本 |
| npm | [dsh-chatgpt-siwc](https://www.npmjs.com/package/dsh-chatgpt-siwc)——`latest` 为 `2.1.0`（捆绑 `siwc-core`）；`2.2.0` 已准备 |
| 仓库 | [calisweetleaf/dsh-siwc-native](https://github.com/calisweetleaf/dsh-siwc-native) |

## 目录

按问题查找对应章节。

1. [为什么要做](#为什么要做)
2. [工作原理](#工作原理)
3. [组件](#组件)
4. [安装](#安装)
5. [使用](#使用)
6. [配置](#配置)
7. [结果与证据](#结果与证据)
8. [API 参考](#api-参考)
9. [状态与路线图](#状态与路线图)
10. [参与贡献](#参与贡献)
11. [更新日志](#更新日志)
12. [许可与引用](#许可与引用)
13. [术语表](#术语表)

## 为什么要做

DSH 是一个宿主框架，不提供模型。要在 DSH 里用 ChatGPT 模型，你需要一个提供方：一边讲宿主的 LLM 契约，一边讲 OpenAI 的 API——用的是用户已经付费的账户。官方 SIWC 流程正是为此存在的（动态 OAuth 注册，再调用公开 Responses API），但显而易见的接法都在花钱或正确性上走了捷径。

这个插件正是针对这些故障模式而建的：

| 问题 | 常见做法 | dsh-chatgpt-siwc 的做法 | 证据 |
| --- | --- | --- | --- |
| 会话标识不一致 | 每轮生成新键 | 让 `session-id` 请求头与 `prompt_cache_key` 共用稳定的值 | `packages/siwc-core/src/core/engine/client.ts` 中的 `buildRequestInit` 和 `tests/prompt-cache.test.mjs` |
| 系统提示每轮重写自己，缓存全废 | 把每条系统消息都折进 `instructions` | 声明 `systemPromptUpdate: 'in-history'`；只合并开头连续的系统消息，后续更新在原位转换为 developer 消息 | `src/adapter.ts`（`resolveModel`）；`src/serialize.ts`；`tests/prompt-cache.test.mjs`（“keeps a mid-conversation system prompt in place instead of rewriting instructions”） |
| 每次工具往返后模型都从头重新推理 | `store: false` 且不重放 | 请求 `reasoning.encrypted_content`，把已完成的推理项在工具调用前重放，按账户 + 模型做键 | `src/serialize.ts`（`replayKey`、`replayBlocksFor`）；`tests/prompt-cache.test.mjs`（“round-trips encrypted reasoning through the host assembler and replays it before the tool call”） |
| 静态模型列表过时；瘦刷新抹掉能力字段 | 写死模型和力度，或刷新时直接覆盖目录 | 实时 `GET /v1/models` 并按 slug 合并（`mergeCatalogModels`），保留已有能力与本地 `unsupportedServiceTiers`，支持离线回退与读取时可见性/工具模型过滤 | `packages/siwc-core/src/catalog.ts`；`src/oauth.ts`（`fetchModels`）；`src/index.ts`（`registerModelDiscovery`） |
| 登录不等于授权 | 登录成功就当作可以花钱 | 授予的 `chatgpt.tokens.use.direct` 作用域才是用量开关；只登录什么也启用不了 | `src/oauth.ts`；`src/store.ts`；`README.md`（“Boundaries”） |
| 别的插件借用 Codex 认证或共享 token | 用 `~/.codex/auth.json`、共享 token 服务、sub2api | 只走 SIWC 公开流程；一个账户的 client id 永远只和该账户的 token 一起走；不共享、不碰 Codex 端点 | `src/oauth.ts`；`src/api-origin.ts`；`README.md`（“Boundaries”） |

## 工作原理

```text
DSH 循环 -> adapter.stream() -> serializeRequest() -> POST /v1/responses（store:false，stream:true）
  -> SSE 流 -> adapter 翻译成块 -> 宿主块（文本 / 推理 / 工具调用 / 用量）
  -> 下一轮重放历史 + 加密推理，同一个 session-id 请求头
```

```mermaid
flowchart LR
    Loop[DSH 循环] --> Adapter[ChatGptSiwcAdapter]
    Adapter --> Ser[serializeRequest]
    Ser --> API[POST /v1/responses]
    API --> SSE[SSE 流]
    SSE --> Adapter
    Adapter --> Loop
```

### 核心思想

核心请求构建器只发送套餐路由支持的字段。当 `serviceTier` 为默认值或模型不支持优先模式时，插件会省略 `service_tier`。以下规则有助于保持请求前缀稳定。

```text
prompt_cache_key = sessionId                     （超过 64 字符时取 sha256）
session-id 请求头  = prompt_cache_key
replay key         = sha256(client_id, subject, model)[:32]
合并提示           = options.system + 开头连续的系统消息（以空行分隔）
```

其中：

- `sessionId` 来自宿主的 `GenerateOptions.sessionId`。
- `prompt_cache_key` 在会话内保持稳定。[OpenAI 文档](https://developers.openai.com/api/docs/guides/prompt-caching/#cache-location)说明 GPT-5.6 起由服务端自动路由，不同的键可分开统计缓存。
- `session-id` 是携带相同值的 HTTP 请求头，无法保证缓存命中。
- `replay key`：存储的推理项在重放前必须匹配的身份——账户 + 模型，绝不包含 token 或邮箱。
- `in-history`：适配器声明的 `systemPromptUpdate`，告诉 DSH 把变化的系统提示追加到历史里，而不是重写消息 0——重写会让整个已缓存前缀失效。

模型目录、`serviceTier`、`contextBudget`、`modelOverrides`、`includeHiddenModels` 或用量遥测中的任何信息都不会进入 `instructions` 或 `input`。

登录的一半和模型调用的一半是分开的路径。登录是交互式 OAuth（动态注册、PKCE、本地回环回调、JWKS 验证 ID 令牌、跨进程锁下刷新）；模型调用从不碰登录流程，只用已存账户的访问令牌。

### 指令缓存探针

[OpenAI 缓存指南](https://developers.openai.com/api/docs/guides/prompt-caching/#how-prefix-matching-works)说明，从 GPT-6.2 起，顶层 `instructions` 排在 `input` 之后，超出了可缓存断点。即使指纹不变，这部分也按未缓存输入处理。长期指令放入首条 `developer` 消息后可参与前缀匹配。[SIWC 限制](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations/)允许这两种方式，拒绝显式 `role: "system"`。两种指令的[优先级](https://developers.openai.com/api/docs/guides/text)都高于用户消息。

插件设置中的「系统提示位置」（`instructionsPlacement`）支持三种策略。实现见 `src/serialize.ts` 和 `packages/siwc-core/src/core/wire/request.ts`。

- `auto` 为默认值。按标准 `gpt-主版本.次版本` 模型 ID 比较数字版本，支持模型后缀。GPT-6.2 起，开头连续的系统消息以空行合并，作为首条 `developer` 消息发送一次。旧模型和无法识别的 ID 保留顶层字段。
- DSH 的 `options.system` 用于单次调用。自动模式下它若非空，整段提示仍放在顶层，保持 `options.system` 在前、开头系统消息在后的顺序。
- `instructions` 强制使用顶层字段，可用于回退。`developer` 强制整段提示放入首条开发者消息，包括单次指令。两种设置均不改变中途更新的位置。升级或切换位置会改变已有会话的前缀，可能引发一次冷启动。

可选的 `ChatGptSiwcAdapter` 回调 `prefixLog` 按账号、模型和会话比较相邻请求，提供 `previousInputTokens`、`cachedTokens`、`cacheGap`、`previousInputReuseRate`、`cacheWriteTokens`、`firstDiff` 与 `instructionsPlacement`。回调的 `promptCacheKey` 为摘要。请求体和请求头仍使用原会话键。未启用回调时不跟踪。`cacheWriteTokens` 已包含在总输入中，不重复计入 DSH 用量。

在源码仓库运行 `node scripts/probe-prompt-cache.mjs`。默认使用模拟 SSE 和内存账号，逐轮检查请求结构、前缀、工具和加密推理回放。离线模式的 `check_passed` 只检查预设响应的处理过程，不测量模型表现、缓存用量或延迟。回归测试见 `tests/prompt-cache.test.mjs`。

**真实测试会消耗 ChatGPT 套餐额度。** 仅在账号持有人授权后运行 `node scripts/probe-prompt-cache.mjs --live --confirm-plan-usage`。脚本只读默认 DSH 账户文件中当前选定的账号，要求令牌仍处于有效期且无需刷新。它不写回用量或凭据，遇到 HTTP 错误即停，不重试。完整运行向 OpenAI 发送 40 次请求。尚无这项对照实验的真实结果。

| 组别 | 静态指令位置 | 估算 token 数 |
| --- | --- | ---: |
| A | 顶层 `instructions` | 1,287 |
| B | 首条 `developer`，与 A 文本相同，省略顶层字段 | 1,287 |
| C | 两处均省略 | 0 |
| D（五组） | 顶层 `instructions` | 128、512、1,024、2,048、4,096 |

A 和 D 组选择 `instructions`，B 组直接使用生产默认的 `auto`。每组使用独立会话键，组内连续追加 5 次。各组采用 `gpt-6.3-astra`、`low`、相同工具及约 2,048 个英文单词的固定用户前缀。首尾两轮测试冲突指令，中间三轮检查函数调用、工具结果和跨轮回忆。工具只返回固定测试值。长度按常用词粗估，可用首轮总输入与 C 组之差校验，差值包含消息格式开销。

真实模式向标准输出逐行写入 JSON。总输入取自 `response.completed.usage.input_tokens`，缓存读取和可选写入取自 `input_tokens_details`。未提供的写入量为 `null`。首轮没有前值，相关指标为 `null`。首个文本、推理或工具参数增量的等待时间以毫秒记录。输出省略凭据、会话键、消息和工具原文。

```text
uncached_tokens           = input_tokens - cached_tokens
cache_gap                 = previous_input_tokens - cached_tokens
cache_hit_rate            = cached_tokens / input_tokens
previous_input_reuse_rate = cached_tokens / previous_input_tokens
```

完整实测的汇总写入标准错误流。比较 A、B、C 后四轮的 `median_gap`。D 组以 `first_input_delta_vs_c` 为自变量、差值中位数为因变量，给出线性拟合的斜率 `d_slope` 和决定系数 `d_r_squared`。完全未命中时斜率也可能接近 1，解读前先检查零命中、前缀差异和行为失败。差值无法单独解释每个 token 的来源或推算订阅额度节省比例。

## 组件

### 可移植引擎——`packages/siwc-core`

- **用途：**插件中不含宿主的一半：语义请求 IR、稳定的流事件模型与 Responses SSE 翻译器、思考平滑器、错误/i18n 闭包、账户/store/oauth 类型契约、目录合并与过滤辅助函数（`siwc-core/catalog`）、引擎客户端与账户会话，以及 Responses 线上协议构建器。
- **位置：**`packages/siwc-core/src/`（以私有 workspace 包 `siwc-core` 发布，捆绑进插件 tarball）。
- **输入 / 输出：**输入普通 TypeScript 值，输出普通 TypeScript 值。没有宿主类型，没有 Node 内置模块，没有 I/O。
- **关键行为：**
  - **零宿主导入、零 `node:*` 导入**，由 `tests/architecture.test.ts` 对照空白名单强制执行。
  - 宿主**按引用**注入真实的平台机制（store/oauth 函数、`dsh-llm` 错误谓词、`node:crypto` 哈希器），而不是由核心重新实现它们。
  - 无依赖的纯 TS SHA-256 默认实现与 `node:crypto` 字节一致（`tests/core-hasher.test.ts`），所以 `prompt_cache_key` 和重放键在不同运行时之间保持稳定。
  - `siwc-core/catalog` 提供 `mergeCatalogModels`、`filterVisibleCatalogModels`、`resolveEffectiveContextWindow` 与 `UTILITY_MODEL_SLUGS`，`siwc-core/account-types` 提供 `toSafeCatalogModel`，确保 `CatalogModel.raw` / `base_instructions` 绝不跨越 RPC 边界。
  - Golden fixture 钉住线上字节和流块（`tests/golden-capture.test.ts`，40 个 fixture），保证 `'default'` 请求跨版本字节一致。

### 适配器——`src/adapter.ts`

- **用途：**宿主 `LlmAdapter`：派发 Responses 请求，执行 `serviceTier` 能力门控与回退，被动采集用量窗口响应头，并把 SSE 流翻译成宿主块。
- **位置：**`src/adapter.ts`（`ChatGptSiwcAdapter`）
- **输入 / 输出：**输入 `GenerateOptions`，输出宿主块的异步流（文本、推理、工具调用、用量）；错误为 `LlmError`。
- **关键行为：**
  - 有会话 id 时发与 `prompt_cache_key` 相等的 `session-id` 请求头；没有会话时不发（`tests/prompt-cache.test.mjs`）。
  - **速度（`serviceTier`）：** 仅当配置为 `'priority'` **且**模型缓存的 `serviceTiers` 包含 `'priority'` **且** `'priority'` 不在 `unsupportedServiceTiers` 中时，才发送 `service_tier: 'priority'`。当收到点名 `service_tier` 的 HTTP `400` 时（排在 `401` 令牌刷新重试之后），排空响应体，将该 slug 的 `'priority'` 持久化进 `unsupportedServiceTiers`，去掉 `service_tier` 并重试一次。
  - **上下文预算与丰富元数据：** `listModels()` 和 `resolveModel()` 传递 `description`、按力度的 `effortDescriptions` 以及钳位后的 `context.contextWindow`（优先级：`modelOverrides[slug].contextWindow` > `contextBudget` > 目录 `contextWindow`，绝不超过目录公开的 `contextWindow`；`maxContextWindow` 仅作目录事实记录，绝不暴露到选择器）。
  - **被动用量窗口响应头：** 在 `/v1/responses` 响应上检查 `x-codex-primary-*`、`x-codex-secondary-*` 和 `x-ratelimit-*` 响应头（排除密钥形态值与 `x-codex-turn-state`），存入 `lastUsageWindow` 与 `store.recordUsageWindow()`。
  - 省略不可用的用量字段（条件展开）——宿主的流累加器会拒绝包含 `undefined` 的自有属性（`mapUsage`）。
  - 原样保留所选的推理力度；显式单次请求的无效力度在上游/验证时失败（`UNSUPPORTED_REASONING_EFFORT`），而模型不支持的默认力度则被省略。
  - 用与流空闲看门狗相同的预算限定等待 HTTP 响应头的时间。响应头之前的失败是 `TIMEOUT`（具名，带预算）或 `TRANSPORT`，且**绝不重试**——一个从未返回响应头的 POST 可能已经花掉了套餐用量（`tests/admission-deadline.test.ts`）。

```ts
...(body.prompt_cache_key !== undefined ? { 'session-id': body.prompt_cache_key } : {}),
```

### 序列化器——`src/serialize.ts`

- **用途：**构造 `POST /v1/responses` 的请求体，用省略强制执行套餐契约。
- **位置：**`src/serialize.ts`（`serializeRequest`、`promptCacheKey`、`replayKey`），基于核心线上协议构建器 `siwc-core/core/wire/request`（`buildResponsesRequest`）
- **输入 / 输出：**输入 `GenerateOptions` + `{ reasoningEffort?, reasoningSummary?, replayKey?, serviceTier?, instructionsPlacement? }`，输出 `ResponsesRequest`。
- **关键行为：**
  - 永远 `store: false`、`stream: true`。绝不发送 `max_output_tokens`、`temperature`、`top_p`、`prompt_cache_retention`、`truncation`、`metadata`、`user`。
  - 合并后依据 `instructionsPlacement` 选择首条开发者消息或顶层指令。后续更新在原位转为 `developer` 消息。参见[指令缓存探针](#指令缓存探针)。
  - 推理重放：力度不是 `none` 时请求 `include: ['reasoning.encrypted_content']`；已完成的推理项只在重放键匹配时才在工具调用前重新插入。
  - **图片与文件输入：** `siwc-core/core/wire/request`（`buildResponsesRequest`）在原位渲染已解析的表面 `input_image` `data:` URL（`SiwcInlineImage`），并拒绝裸图片引用、文件以及工具结果内的附件（`UNSUPPORTED_CONTENT`，`tests/core-image-carriage.test.ts`）。DSH 宿主映射器（`src/serialize.ts`）声明 `SERIALIZABLE_INPUT_MODALITIES = ['text', 'image']`；对目录声明支持 `image` 输入的模型，适配器从宿主附件服务读取每张表面用户图片（`readImageRequest`，回退 `readImage`；`src/images.ts`），按文件头校验 PNG/JPEG/WEBP/GIF，单张上限 20 MiB、单次请求 base64 合计上限 64 MiB（超出 → `IMAGE_OFFLOAD_REQUIRED`），并序列化为宿主句柄文本 + `input_image`。其他模型、已卸载图片、文件与工具结果内附件保持宿主文本（`textOnlyImageText` / `offloadedImageText` / `fileHandleText`；`tests/image-input.test.ts`、`tests/unsupported-content.test.ts`）。

```ts
serializeRequest(options, { reasoningEffort: 'high' })
// -> { model, instructions?, input, tools?, reasoning: { effort: 'high', summary: 'auto' },
//      include: ['reasoning.encrypted_content'], prompt_cache_key, store: false, stream: true }
```

### OAuth 与账户——`src/oauth.ts`、`src/jwt.ts`、`src/store.ts`

- **用途：**SIWC 发现、动态注册、PKCE、回调、令牌刷新、目录解析与账户持久化。
- **位置：**`src/oauth.ts`（`login`、`refreshAccount`、`fetchModels`、`modelCatalogEndpoint`）、`src/jwt.ts`、`src/store.ts`（`AccountsStore`）
- **输入 / 输出：**输入 OIDC 发现文档 + 用户授权，输出账户记录（client id、令牌、授予的作用域、合并后的模型索引、可选 `usageWindow`），存放在 `chatgpt-siwc/accounts.json`（`0600`，目录 `0700`）+ 非机密的 `host.json`。
- **关键行为：**
  - 动态注册以 `client_id=dynamic_agent_client` 和宿主稳定的 `ext_agent_host_id` 开始；签发的 `oaiapp_…` client id 在兑换 code 之前就保存，所以重试会重新连接同一个应用，而不是在你的 ChatGPT 账户上再注册一个。
  - 在 token 端点用 `resource=https://api.openai.com/v1` 兑换 code，无 client secret；用 JWKS、签发方、受众、nonce 验证 ID 令牌。
  - 刷新在账户文件写锁内、重新读取记录后执行，并复用另一个进程已提交的轮换，而不是再次花掉刷新令牌。
  - `fetchModels()` 仅在 `supported_in_api === false` 时丢弃条目，保留 `visibility`、`description`、`effortDescriptions`、`maxContextWindow`（仅记录事实）和 `serviceTiers`。三个目录写入路径（`SiwcClient.rebuildCatalog()`、`dsh-chatgpt-siwc models`、`refreshDirect()`）全部通过 `mergeCatalogModels` 按 slug 合并。
  - 计划令牌只附加到 `https://api.openai.com` 或本地回环宿主（`src/api-origin.ts`），在配置时和每次 bearer 请求前都会检查。

### 模型发现——`src/oauth.ts` + `src/index.ts`

- **用途：**选择器显示账户实际能用的模型，实时获取，没有静态列表。
- **位置：**`src/oauth.ts`（`fetchModels`）、`src/index.ts`（`registerModelDiscovery`）
- **输入 / 输出：**输入计划令牌 + 端点，输出经过过滤的 `{ id, name, contextWindow?, inputModalities }` 目录，按账户缓存，遇到网络错误或超时时回退到 `adapter.cachedDiscoveryModels()`。
- **关键行为：**
  - 接受两种目录形态（订阅可见性目录和公开 API 数据数组目录）；遇到未知形态会报目录错误，而不是编造一个空结果。
  - 读取时可见性过滤（`filterVisibleCatalogModels`）默认隐藏 `visibility: 'hide'` 的模型；开启 `includeHiddenModels: true` 后会包含隐藏对话模型，但非对话工具 slug（`codex-auto-review`、`gpt-reserve`）除非显式列在 `modelOverrides` 中否则仍保持排除。
  - `ultra` 只在模型声明时出现——已在界面上为 GPT-6.1 Terra 验证（见“结果与证据”）。实时 Ultra 推理尚未测试。

### 发现与 CLI——`src/discover.ts`、`src/bin.ts`、`src/doctor.ts`

- **用途：**在模型调用路径之外提供插件就绪状态、登录、模型索引和诊断——既通过 CLI 服务于用户，也通过 `siwc_discover` 工具服务于 DSH。按设计不含 token 与邮箱/PII。
- **位置：**`src/discover.ts`（`discoverSiwc`、`createSiwcDiscoveryTool`、`SIWC_DISCOVERY_TOOL_NAME`）、`src/bin.ts`、`src/doctor.ts`
- **输入 / 输出：**输入命令或工具参数（`action`、`refresh`、`lang`），输出人类可读文本或结构化 JSON（`plugin`、`auth`、`models`、`capabilities`、`diagnostics`、`summary`）；没有任何命令或工具输出会打印 token。
- **关键行为：**
  - `login [--no-browser] [--new]`、`doctor`、`discover [--refresh] [--json]`、`status`、`models`、`logout [--purge]`、`help`。
  - `capabilities` 由 `SERIALIZABLE_INPUT_MODALITIES` 与模型目录共同派生：`surfaceImageInput: true`；仅当已知目录中没有声明图片输入的模型时 `textOnlyInput: true`；`fileInput: false`、`toolResultAttachmentInput: false`。每个 `models.items[]` 条目带有 `imageInput`。
  - `siwc_discover` 在 `src/index.ts` 中通过 `ctx.inject(['tools'], ...)` 可选注册（保持 `inject = ['llm']` 不变，确保缺少 `tools` 时绝不阻塞插件加载）；只要 `refresh !== true`，`isConcurrencySafe` 即返回 `true`。
  - `src/discover.ts` 不含任何 `@deepseek-ai/*`、`react` 或 `dsh-*` 导入，因此 `tests/architecture.test.ts` 中的 `HOST_ALLOWLIST` 保持不变。
  - 人类可读输出为英文或简体中文（`--lang zh|en`，否则按 `LC_ALL` → `LC_MESSAGES` → `LANG`）；JSON、错误码、模型 slug 和 URL 永远不翻译。

```bash
dsh-chatgpt-siwc doctor
dsh-chatgpt-siwc discover --json
dsh-chatgpt-siwc status --lang zh
```

### 设置卡片（浏览器一半）——`src/client/`、`locale/`

- **用途：**DSH 网页客户端里的插件卡片：暂存配置（`serviceTier`、`contextBudget`、`includeHiddenModels`、`modelOverrides` 以及路由/力度/存储配置）、连接状态、套餐权限、缓存模型目录表、缓存命中遥测与被动用量窗口显示。
- **位置：**`src/client/`（`card.tsx`、`card-form.ts`、`controller.ts`、`account-controller.ts`、`account-remote.ts`、`locales.ts`）、`package.json`（`icon`、`dsh`）、`locale/en.json`、`locale/zh.json`、`docs/DETAIL.md`、`docs/DETAIL.zh.md`
- **输入 / 输出：**输入宿主语言 + `siwcAccount` Typert 远程，输出渲染出的卡片；远程使用严格 `zod` 编解码器，并通过 `SafeCatalogModel[]` 投影剥离 `raw` 和 `base_instructions`。
- **关键行为：**
  - `SiwcConfigForm` 暴露 `serviceTier`（附带 `'priority'` 2 倍消耗提示）、`contextBudget`、`includeHiddenModels` 与带校验的 `modelOverrides` JSON 编辑器。
  - `SiwcAccountPanel` 展示本地**缓存命中率 %**（`cacheReadTokens / (inputTokens + cacheReadTokens)`）、带**刷新目录**按钮（`@Remote refreshCatalog()`）的账户级**缓存模型目录**表，以及**观测到的用量窗口**区块（`usageWindow` 为 `null` 时完全隐藏）。
  - `zh` 和 `en` 词典携带相同的键集合（类型强制）；卡片用当前宿主语言渲染错误。
  - `package.json` 声明了 `icon: "./visual/icon.svg"`、`dsh.manifestVersion: 1`、`dsh.bundle.listedByDefault: true`、`dsh.bundle.patch`、`dsh.client` 和 `exports["./discover"]`，供插件管理器发现。
  - 每个语言的 `meta.detail` 指向一个打包好的 Markdown 文档（英文 `docs/DETAIL.md`、中文 `docs/DETAIL.zh.md`）——DSH 插件详情面板要求这样。

## 安装

**从 GitHub 安装**

在 DSH 中打开「插件」→「添加插件」，粘贴下面这行，点击「安装」。

```text
github:DaNiuNai/dsh-chatgpt-siwc
```

启用插件，按提示重启 DSH。打开插件卡片，点击「使用 ChatGPT 登录」并授权套餐访问。

已在 DSH `0.3.0-rc.2` 和 `0.2.2-rc.5` 上验证。运行 DSH `0.3.0-rc.2` 需要 Node.js `^24.22.3 || >=26.13.1`。只输入 `dsh-chatgpt-siwc` 会安装 npm 上的[上游版本](https://www.npmjs.com/package/dsh-chatgpt-siwc)。

也可以在终端把本仓库的版本安装到 `web` 配置中。

```bash
dsh plugin --profile web add github:DaNiuNai/dsh-chatgpt-siwc
```

仓库已包含编译好的插件和 `siwc-core`，安装时无需本地构建。若出现 `spawn pnpm ENOENT`，请确保 DSH 能调用 `pnpm`。

如需在 DSH 0.2 上回退到适配前的版本 [v2.3.1-local.1](https://github.com/DaNiuNai/dsh-chatgpt-siwc/tree/v2.3.1-local.1)，安装时使用 `github:DaNiuNai/dsh-chatgpt-siwc#v2.3.1-local.1`。

在本仓库中构建插件并运行兼容性测试。

```bash
git clone https://github.com/DaNiuNai/dsh-chatgpt-siwc.git
cd dsh-chatgpt-siwc
npm install
npm run typecheck
npm test
```

## 使用

### 快速上手

1. 按上面安装，DSH 要求时重启。
2. 打开插件卡片并使用 ChatGPT 登录——或在终端运行 `dsh-chatgpt-siwc login`。
3. 在 DSH 里选模型。首次加载选择器时会拉取账户目录；之后加载读本地索引。
4. 开始对话。在卡片用量行查看**缓存命中率 %**和每次请求的 `cacheReadTokens`。

### 常见任务

| 你想做 | 运行 / 调用 | 说明 |
| --- | --- | --- |
| 登录 | 卡片 → **使用 ChatGPT 登录**，或 `dsh-chatgpt-siwc login` | 交互式；浏览器和 DSH 必须在同一台机器上 |
| 检查是否已登录 | `dsh-chatgpt-siwc status` | 不含 token 的账户公开视图 |
| 重建模型索引 | 卡片 → **刷新目录**，或 `dsh-chatgpt-siwc models` | 按 slug 合并能力；打印可见模型 ID、名称、声明的力度 ID；不打印凭证 |
| 检查加载的是哪个构建 | `dsh-chatgpt-siwc doctor` | 每次安装后首先检查；同时打印加载路径 |
| 检查就绪状态与缓存模型 | `dsh-chatgpt-siwc discover` 或工具 `siwc_discover` | 不含 token 与 PII 的摘要/JSON；传入 `--refresh` / `refresh: true` 可刷新 `/v1/models` |
| 启用快速层级（`priority`） | 卡片 → **服务层级**（`priority`），或配置 `serviceTier: 'priority'` | 仅在目录声明 `priority` 时发送；遇到 `400 service_tier` 时回退一次；更快消耗套餐额度 |
| 限制上下文窗口或显示隐藏模型 | 卡片 → **上下文预算** / **包含隐藏的目录模型** / **单模型覆盖配置** | 钳位至不超过目录 `context_window`；工具模型除非在覆盖项中指定否则仍排除 |
| 退出登录 | 卡片 → 断开连接，或 `dsh-chatgpt-siwc logout` | 在发现文档的撤销端点撤销，再清除本地令牌；`--purge` 删除账户记录 |
| 看登录停在哪一步 | 卡片错误行或宿主日志 | 说出步骤 + 机器码（例如 *exchanging the approval for access*） |
| 改推理力度 | 在 DSH 里选，或在配置里设 `reasoningEffort` | 显式单次请求的无效力度保持严格拒绝；模型不支持的默认力度会被省略 |

## 配置

| 键 | 默认值 | 作用 | 定义位置 |
| --- | --- | --- | --- |
| `provider` | `siwc-dsh-core` | 插件注册的提供方路由 id；改名会原子化地重新注册路由 | `cordis.patch.yml`；`src/index.ts` |
| `agentNameHint` | `DSH SIWC` | 动态注册时向 ChatGPT 显示的名字 | `cordis.patch.yml`；`src/index.ts` |
| `apiBaseUrl` | `https://api.openai.com` | 只接受 `https://api.openai.com` 或本地回环宿主 | `src/index.ts`；`src/api-origin.ts` |
| `reasoningEffort` | 未设置 | 设置且模型支持时作为 Responses 的 `reasoning.effort` 发送 | `src/index.ts`；`src/serialize.ts`（`EFFORT_MAP` 原样保留所选力度） |
| `instructionsPlacement` | `auto` | 系统提示位置，可选 `auto`、`instructions` 或 `developer` | `src/index.ts` 和 `src/serialize.ts` |
| `serviceTier` | `'default'` | `'default'` 省略 `service_tier`；`'priority'` 在模型声明支持时请求快速层级 | `src/index.ts`；`src/adapter.ts`；`packages/siwc-core/src/core/wire/request.ts` |
| `contextBudget` | 未设置 | 可选全局正整数 token 上限，钳位至不超过模型目录 `contextWindow` | `src/index.ts`；`packages/siwc-core/src/catalog.ts` |
| `includeHiddenModels` | `false` | 在发现/选择器中显示 `visibility: 'hide'` 的对话模型；除非在 `modelOverrides` 中指定否则排除工具模型 | `src/index.ts`；`packages/siwc-core/src/catalog.ts` |
| `modelOverrides` | 未设置 | 单模型 `{ contextWindow?, efforts? }`；优先级高于 `contextBudget`，仍钳位至目录 `contextWindow` | `src/index.ts`；`src/adapter.ts`；`packages/siwc-core/src/catalog.ts` |
| `storePath` | 宿主目录下的 `chatgpt-siwc/accounts.json` | 账户文件覆盖 | `src/index.ts`；`src/store.ts` |
| `streamIdleTimeoutMs` | `300000` | Responses 流的字节空闲看门狗，同时也是等待 HTTP 响应头的同一预算；接受心跳流量 | `src/adapter.ts`（`streamIdleTimeoutSource`、`300_000` 回退值）；`src/index.ts` |

配置字段是易变的：提交的改动无需重启即生效。人类可读 CLI 输出的语言不是配置键：`--lang zh|en`，否则按 `LC_ALL` → `LC_MESSAGES` → `LANG`（`zh_*` 选中文）。

## 结果与证据

只报告实测结果。尚未测量的都明确标注——这里没有任何没有出处的数字。

| 指标 | 数值 | 环境 | 复现 |
| --- | --- | --- | --- |
| 实时 DSH 会话提示缓存命中率（本插件） | **10,353,568** tokens 时 **98%**；**17,641,483** tokens 时 **96.8%**（**17,071,616** 命中缓存；记录的未命中数 491,419 对不上：命中 + 未命中 = 17,563,035，比总量少 78,448。这一差额原因不明；仓库中没有逐请求日志，无法追溯。） | 在 `api.openai.com/v1/responses` 上运行 `dsh-chatgpt-siwc` 的实时 DSH 会话实测（同任务 Codex CLI A/B 对比另行独立进行） | 读取实时 DSH 会话中的 `usage.cacheReadTokens` 与 `usage.inputTokens + usage.cacheReadTokens` |
| 实时 `service_tier: 'priority'` 单轮探针 | HTTP `200`，`1,391 ms`；`response.created` `service_tier: 'auto'`，`response.completed` `service_tier: 'default'`；`11` 输入、`0` 缓存、`5` 输出 tokens；响应头 `x-codex-safety-buffering-enabled: true`、`x-codex-safety-buffering-faster-model: gpt-6-luna`、`x-codex-turn-state` 存在 | `2.2.0` 实时探针，`gpt-6.2-astra`（目录 `service_tiers: priority`），`2026-12-02T23:43Z` | `scripts/probe-v220.mjs` |
| 实时会话中途切换冷缓存测量 | Turn 1（`gpt-6.2-astra`、`default`）：`4,135` 输入 / `0` 缓存（`2,075 ms`）。Turn 2（`gpt-6.2-astra`、`default`）：`4,159` 输入 / `2,176` 缓存（**52.32%** 热命中，`1,458 ms`）。Turn 3（`gpt-6.2-astra`，切至 `priority`）：`4,183` 输入 / `0` 缓存（**冷缓存**，`1,842 ms`，完成态 `default`）。Turn 4（`gpt-6.2-sol`、`default`）：`4,207` 输入 / `0` 缓存（**冷缓存**，`1,212 ms`） | `2.2.0` 四轮探针，`23,546` 字符静态前缀（`10,661` 系统 + `12,885` 用户），间隔 `10s`，固定 `session-id` / `prompt_cache_key`，`2026-12-02T23:43Z` | `scripts/probe-v220.mjs` |
| 提示缓存亲和性，独立基准 | 仅请求体 `prompt_cache_key`：6/6 次缓存为 0.00。加 `session_id` 请求头：6/6 次为 0.91–0.98，两个模型 | Kogen Bench 回合 `chatgpt-session-cache-1`，`api.openai.com/v1/responses` 上的合成 8 轮对话 | [bench.kogen.dev](https://bench.kogen.dev/rounds/chatgpt-session-cache-1/) |
| 2.1.0 基线测试与打包 | 604 / 604 通过，34 个文件；`npm pack` 165 个文件（打包 `335.3 kB`，解包 `1.3 MB`，其中 68 个在 `node_modules/siwc-core` 下） | `v2.1.0`（`e1b88ea`），Node 24.22.1，`2026-12-02`；已通过独立 `DSH_HOME` 安装验证 | `npm ci && npm test && npm pack` |
| CI | main `02013f2` 上成功，Node 22 + 24 | GitHub Actions，push 事件，`2026-11-10T10:10:28Z`，`.github/workflows/ci.yml` | [Actions 运行记录](https://github.com/calisweetleaf/dsh-siwc-native/actions) |
| 选择器里的 Ultra | 原生力度选择器为 GPT-6.1 Terra 显示了 Ultra | 2026-11-09 的实时 DSH 界面检查 | v0.2.1-rc.3 发布说明 |
| 实时 Ultra 推理 | **未测试** | — | — |

## API 参考

公开接口是 Cordis 注册、CLI 和序列化器。未列出的都是内部实现，可能会变。

### Cordis 打包注册

`package.json`（`dsh.bundle.patch`）指向 `cordis.patch.yml`，它插入一行：

```yaml
- insert:
    - id: dsh-chatgpt-siwc
      name: dsh-chatgpt-siwc
      config:
        provider: siwc-dsh-core
        agentNameHint: DSH SIWC
```

补丁行 id 永远等于 npm 包名。安装和 Cordis 配置是两个独立的操作；把它们混为一谈是本仓库自己历史里记录的架构错误。

### CLI——`dsh-chatgpt-siwc`

```bash
dsh-chatgpt-siwc login [--no-browser] [--new]
dsh-chatgpt-siwc doctor
dsh-chatgpt-siwc discover [--refresh] [--json]
dsh-chatgpt-siwc status
dsh-chatgpt-siwc models
dsh-chatgpt-siwc logout [--purge]
dsh-chatgpt-siwc help
```

| 命令 | 含义 |
| --- | --- |
| `login` | 交互式 SIWC 登录；除非 `--new`，否则复用本机的注册；`--no-browser` 改为打印 URL |
| `doctor` | 不含 token 的 JSON 诊断：已加载的构建 + 路径、账户文件、注册、锁、端口 |
| `discover` | 不含 token 与 PII 的摘要/JSON（`--json`、`--refresh`、`--store <path>`、`--lang zh|en`） |
| `status` | 不含 token 的账户公开视图 |
| `models` | 重建并按 slug 合并账户索引；打印可见模型 ID、名称、声明的力度 ID |
| `logout` | 撤销，再清除本地令牌；`--purge` 删除账户记录 |

返回人类可读文本或 JSON。绝不打印 token。`--lang zh|en` 选择人类可读语言。

同时作为 DSH 工具 `siwc_discover` 暴露（通过 `ctx.inject(['tools'], ...)` 以及 `dsh-chatgpt-siwc/discover` 导出的 `discoverSiwc`、`createSiwcDiscoveryTool`、`SIWC_DISCOVERY_TOOL_NAME`），接受 `{ action?: 'all' | 'status' | 'models', refresh?: boolean, lang?: 'en' | 'zh' }`。

### `serializeRequest(options, defaults?)`

```ts
serializeRequest(
  options: GenerateOptions,
  defaults?: {
    reasoningEffort?: string
    reasoningSummary?: boolean
    instructionsPlacement?: InstructionsPlacement
    replayKey?: string
    serviceTier?: 'default' | 'priority'
  },
): ResponsesRequest
```

| 参数 | 类型 | 默认值 | 含义 |
| --- | --- | --- | --- |
| `options` | `GenerateOptions` | — | 宿主生成选项：`system`、`messages`、`tools`、`sessionId`、`model` |
| `defaults.reasoningEffort` | `string` | 未设置 | 所选的 Responses 力度，原样保留 |
| `defaults.reasoningSummary` | `boolean` | 除非力度为 `none`，否则为 `true` | 是否请求 `reasoning.summary: 'auto'` |
| `defaults.replayKey` | `string` | 未设置 | `replayKey(clientId, subject, model)`；只有存储项的键匹配时才重放推理 |
| `defaults.instructionsPlacement` | `InstructionsPlacement` | `auto` | 控制合并后提示的放置位置 |
| `defaults.serviceTier` | `'default' \| 'priority'` | `'default'` | 仅在 `'priority'` 时发出 `service_tier: 'priority'`；其余情况省略 |

返回 `POST /v1/responses` 的请求体（`model`、`instructions?`、`input`、`tools?`、`reasoning?`、`include?`、`prompt_cache_key?`、`service_tier?`、`store: false`、`stream: true`）。不受支持的图片 / 文件输入会以 `LlmError`（码 `UNSUPPORTED_CONTENT`）抛出。定义在 `src/serialize.ts`。

### `promptCacheKey(sessionId)` / `replayKey(clientId, subject, model)`

```ts
promptCacheKey(sessionId: string): string  // 会话 id 原样；超过 64 字符时取 sha256
replayKey(clientId: string, subject: string, model: string): string  // sha256([clientId, subject, model]).slice(0, 32)
```

两个值都不含 token 或邮箱。定义在 `src/serialize.ts`；哈希本身来自 `siwc-core/hasher`（可移植 SHA-256，或宿主注入的 `node:crypto`）。

### 可移植核心导出（`siwc-core`）

引擎可以按自己的子路径单独导入。它被捆绑在插件内部，所以这些子路径从已安装的包内部解析，而不是从使用者的根目录解析。

```ts
import { SiwcClient } from 'siwc-core/core/engine/client'
import { mergeCatalogModels, filterVisibleCatalogModels, resolveEffectiveContextWindow } from 'siwc-core/catalog'
import { buildResponsesRequest } from 'siwc-core/core/wire/request'
import { ResponsesTranslator } from 'siwc-core/core/stream/translator'
import { SiwcError, localizeError } from 'siwc-core/errors'
import { setHasher } from 'siwc-core/hasher'
```

| 子路径 | 内容 |
| --- | --- |
| `siwc-core` | Barrel：公开的引擎接口 |
| `siwc-core/catalog` | `mergeCatalogModels`、`filterVisibleCatalogModels`、`resolveEffectiveContextWindow`、`UTILITY_MODEL_SLUGS` |
| `siwc-core/core/ir` | 语义请求 IR（`SiwcInputPart`、`SiwcInlineImage`、assistant 部件、`SiwcRequest.serviceTier`）——仅类型 |
| `siwc-core/core/wire/request` | `buildResponsesRequest`：IR → `POST /v1/responses` 请求体，用省略强制执行套餐契约 |
| `siwc-core/core/stream/translator` | `ResponsesTranslator`：Responses SSE → 稳定的流事件 |
| `siwc-core/core/stream/events` | 稳定的流事件模型 |
| `siwc-core/core/engine/client` | `SiwcClient`：准入、认证重试、请求初始化构造、用量记账、目录合并与预算钳位 |
| `siwc-core/core/account/session` | 账户会话辅助函数（`getStatus()` 安全目录/用量窗口投影、`refreshCatalog()`） |
| `siwc-core/thinking` | 思考平滑器 |
| `siwc-core/errors`、`siwc-core/i18n`、`siwc-core/locales/errors` | 错误/i18n 闭包（`SiwcError`、`localizeError`、`localizeMessage`、`formatMessage`） |
| `siwc-core/constants` | 签发方、回退端点、目录 TTL、agent 名字提示 |
| `siwc-core/account-types`、`siwc-core/store-types`、`siwc-core/oauth-types` | 与宿主无关的契约类型（`SafeCatalogModel`、`toSafeCatalogModel`、`UsageWindowSnapshot`、`CatalogServiceTier`） |
| `siwc-core/hasher` | `setHasher` 与可移植 SHA-256 默认实现 |

## 状态与路线图

| 领域 | 状态 | 说明 |
| --- | --- | --- |
| SIWC 登录（动态注册、PKCE、JWKS、刷新） | 可用 | 操作者报告 + `tests/oauth.test.ts`、`tests/login-recovery.test.ts`；实时登录是操作者步骤，绝不是自动化测试 |
| 模型发现与按 slug 合并目录（`siwc-core/catalog`） | 可用 | `src/oauth.ts`、`SiwcClient.rebuildCatalog`、CLI `models`、`refreshDirect` 全部使用 `mergeCatalogModels`；`includeHiddenModels` + 工具 slug 过滤；`contextBudget` / `modelOverrides` 钳位 |
| 按模型力度与快速层级（`serviceTier`） | 可用 | 目录力度与 `effortDescriptions`；`service_tier: 'priority'` 受目录与 `unsupportedServiceTiers` 门控，并在 `401` 重试后提供一次 `400` 回退 |
| 提示缓存（键 + 请求头 + in-history + 重放） | 可用（已实时测量） | 实时 DSH 会话实测：**10,353,568** tokens 时 **98%**，**17,641,483** tokens 时 **96.8%**（17,641,483 中 17,071,616 命中；记录的 491,419 未命中留下 78,448 个 token 原因不明）。会话中途切换 `serviceTier` 或模型会在切换轮落在冷缓存上（2.2.0 实时探针） |
| 可移植核心提取（`siwc-core`） | 可用 | 零宿主和 `node:*` 导入，由 `tests/architecture.test.ts` 强制执行；捆绑进 tarball，并在安装后做了导入验证 |
| 响应头前准入截止 | 可用 | 从已发布的 2.0.0 移植；`tests/admission-deadline.test.ts`（8 个测试） |
| 设置卡片与账户 RPC（`SiwcCard` / `siwcAccount`） | 可用 | `2.2.0` 控件（`serviceTier`、`contextBudget`、`includeHiddenModels`、`modelOverrides`）、本地缓存命中率 %、安全目录表 + **刷新目录**、被动 `UsageWindow` 读取 |
| 实时 Ultra 推理 | 未测试 | 原生选择器曾为 GPT-6.1 Terra 显示 Ultra（v0.2.1-rc.3） |
| `2.1.0` 发布 | 已发布 | 已打 tag `v2.1.0`，已发布到 npm `latest`（`e1b88ea`） |
| `2.2.0` 发布 | 已准备（发布前门禁） | 工作流 A–E 已完成并本地验证；在 `git push` / `v2.2.0` / `npm publish` 前处于停发门禁 |
| 图片 / 文件输入 | 表面图片按模型生效（未发布）；文件投影为文本 | 用户消息图片仅对目录声明支持 `image` 输入的模型以 `input_image` `data:` URL 发送（PNG/JPEG/WEBP/GIF，单张 20 MiB，单次请求 base64 合计 64 MiB，超出时 `IMAGE_OFFLOAD_REQUIRED`）。文件与工具结果内附件保持文本。尚未在线上 API 实测 |
| 托管工具 | 不计划 | 在套餐路由上不受支持 |

已知限制：

- `store: false` 意味着每次请求都会重新发送完整对话历史；实时 DSH 会话实测的 **96.8–98%** 缓存命中率使这变得实用，但在会话中途切换 `serviceTier` 或 `model` 时，切换那一轮会落在冷缓存上（2.2.0 探针实测为 `0` 缓存对比热基线 `2,176`）。
- 同任务 Codex CLI A/B 对比缓存测量另行独立进行，尚未运行。
- 推理项发送时不带 `id`（见 `CONTEXT.md` rc.5 一节）。
- 持有 `accounts.json.lock` 的进程被杀死后会留下孤儿锁，阻塞写者，直到手动删除（dsh-atomic-write 策略；`CONTEXT.md` 安全一节）。

下一步：

- 操作者：批准并执行 `2.2.0` 最终发布（`v2.2.0` tag、npm `latest`、精简后的 `Home.md` + `Home-zh-CN.md` wiki 推送）。
- 在声明支持图片输入的模型上实跑一次图片请求，确认套餐路由端到端接受 `input_image` `data:` URL。
- 独立同任务 Codex CLI A/B 缓存对比（可选）。

## 参与贡献

1. 先读 `AGENTS.md`——它是工作路由器（工作道、归属、硬边界、验证）。
2. 改行为之前先读 `CONTEXT.md`，了解最新简明状态。
3. 从 `main` 分支。
4. 推送前跑门禁——每次 pull request 和每次 `main` 推送，CI 都会在 Node 22 和 24 上跑同样的四项（`.github/workflows/ci.yml`）：

```bash
npm ci
npm run typecheck
npm test
npm pack --dry-run
```

5. 添加或更新语言时，需同步维护全部 6 个词典文件并运行 `tests/i18n.test.ts`（见 `CONTRIBUTING.zh-CN.md`）；更新 `docs/WIKI.zh-CN.md` 时，需将 `source_sha256` 刷新为 `docs/WIKI.md` 的整文件字节 SHA-256。

硬边界（来自 `AGENTS.md`——PR 里不可协商）：

- 只走 SIWC 公开 Responses API。绝不碰 `~/.codex/auth.json`、Codex 后端端点、Codex 应用凭证、共享或共用 token。
- 登录成功不等于授权：授予的 `chatgpt.tokens.use.direct` 作用域才是用量开关。
- token、ID 令牌、`CatalogModel.raw` / `base_instructions` 以及私有 `/home/...` 路径不进 RPC 投影、日志、CLI 输出、测试、文档、提交和公开制品。不要把真实 OAuth 登录或撤销账户当作测试来跑。
- `lib/` 是从 `src/` 生成的——改 `src/`，再构建。不要手工改生成产物。
- 未经操作者对该操作明确同意，不要发布、推送、发版或改动外部 GitHub 状态。

## 更新日志

按阶段分组的完整条目（`2.1.0` 与 `2.2.0`）见 [CHANGELOG.md](../CHANGELOG.md)；完整历史见 [GitHub 发布页](https://github.com/calisweetleaf/dsh-siwc-native/releases)。

| 版本 | 日期 | 要点 |
| --- | --- | --- |
| 2.2.0 | 2026-12-02 | 速度层级（`serviceTier`，带目录门控与排在 `401` 后的单次 `400` 回退）、跨 3 个写入路径共享 `mergeCatalogModels`、`contextBudget` / `modelOverrides` 钳位、`includeHiddenModels` + 工具模型过滤、被动 `x-codex-*` / `x-ratelimit-*` 用量窗口采集、设置卡片目录与遥测面板、实时 DSH 会话实测（96.8–98%）与 priority/切换探针、GitHub Wiki 精简 |
| 2.1.0（npm `latest`，`v2.1.0`） | 2026-12-02 | rc.5 引擎线移植到 main：可靠性、认证加固、目录新鲜度、用户体验、不含宿主的 `siwc-core` 提取（捆绑）、从 2.0.0 移植的响应头前准入截止，外加 R4 发现元数据（`dsh` 清单、`icon`、`locale/*.json`）、`siwc_discover` 工具与 CLI `discover` |
| 2.0.2（npm） | 2026-11-11 | 2.0.x 标签上的缓存亲和性与推理修复；回退了 2.0.0 的适配器/locale 新增 |
| 2.0.1（npm） | 2026-11-10 | 发布到 npm；**不包含** rc.5 引擎线 |
| 2.0.0（npm） | 2026-11-10 | 发布到 npm；新增响应头前截止和双语提供方消息（两者都在 2.0.2 回退） |
| 0.2.1-rc.5 + session-id 补丁 | 2026-11-10 | 提示缓存 + 推理重放 + `session-id` 请求头；301/301 测试；2.1.0 所基于的引擎线 |
| v0.2.1-rc.3 | 2026-11-09 | 详情面板打包修复（`meta.detail` 改为文件路径）；原生选择器为 GPT-6.1 Terra 显示了 Ultra；实时 Ultra 推理未测试 |
| v1.0.0 | 2026-11-08 | 正式公开版 |

## 许可与引用

按 MIT 许可。见 [LICENSE](https://github.com/calisweetleaf/dsh-siwc-native/blob/main/LICENSE)。

目前没有 `CITATION.cff`，也没有 DOI，所以直接引用仓库：

```bibtex
@software{dsh-chatgpt-siwc,
  author  = {calisweetleaf},
  title   = {dsh-chatgpt-siwc},
  version = {2.2.0},
  year    = {2026},
  url     = {https://github.com/calisweetleaf/dsh-siwc-native}
}
```

## 术语表

| 术语 | 含义 |
| --- | --- |
| SIWC | Sign in with ChatGPT——OpenAI 的开源 OAuth 流程，让用户的 ChatGPT 套餐授权给一个应用 |
| DSH | DeepSeek Harness——本插件运行的宿主 |
| Cordis | DSH 所基于的插件框架；本包是一个 Cordis 插件，通过 `cordis.patch.yml` 注册 |
| `prompt_cache_key` | 请求体中由会话 ID 派生的稳定缓存键 |
| `session-id` 请求头 | 插件在此请求头中发送与 `prompt_cache_key` 相同的值 |
| 缓存亲和性 | 相关请求被路由到具有相同前缀缓存的服务节点的倾向 |
| `systemPromptUpdate: 'in-history'` | 适配器的声明：变化的系统提示追加到历史里，而不是重写消息 0 |
| `serviceTier` | 配置项（`'default'` 省略 `service_tier`；`'priority'` 在模型声明支持且未被拉黑时请求快速层级） |
| `contextBudget` | 可选全局正整数 token 上限，钳位至不超过模型目录公开的 `context_window` |
| `replayState` | 消息上适配器私有的推理数据（`{v:1, key}` + 按块条目），只有键匹配时才重放 |
| 套餐作用域开关 | 模型调用需要授予的 `chatgpt.tokens.use.direct` 作用域——只登录不是授权 |
| 单应用上限 | 用户在 ChatGPT 设置（管理用量）里管理的按应用用量上限 |
| 本地回环 | 接收 OAuth 回调的 `127.0.0.1` 监听器；浏览器和 DSH 必须在同一台机器上 |
| Doctor | `dsh-chatgpt-siwc doctor` 命令：不含 token 的 JSON 诊断，检查已加载的构建 |
| 推理力度 | 推理力度级别（`minimal`、`low`、`medium`、`high`、`xhigh`、`max`，声明时还有 `ultra`），取自模型的目录条目 |
| 提供方路由 | 插件在 DSH 里注册的 LLM 路由 id（`siwc-dsh-core`） |
| `siwc-core` | 存放不含宿主引擎的私有 workspace 包；捆绑进插件 tarball，绝不单独发布到 npm |
| `bundleDependencies` | 把一个依赖的已安装目录树随 tarball 一起发布的 npm 字段，让私有包无需注册表条目也能解析 |
| Golden fixture | 钉住的线上请求体或流块快照；如果提取改变了模型看到的内容，构建就会失败 |

---

<sub>事实于 `2026-12-02` 对照 `v2.1.0`（`e1b88ea`）及 `2.2.0` 准备树核对（Node 24.22.1），包含实时 DSH 会话实测（96.8–98% 缓存命中率）与工作流 C 的 `priority`/切换探针数据。英文原文：[English](WIKI.md)。</sub>
