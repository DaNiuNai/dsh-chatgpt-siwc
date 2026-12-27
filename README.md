<div align="center">

<h1>dsh-chatgpt-siwc</h1>
<h3>在 DeepSeek Harness 里使用你的 ChatGPT 套餐</h3>

[![许可](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=for-the-badge&logo=node.js&logoColor=white)](package.json)
[![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-4D6BFE?style=for-the-badge)](package.json)
[![提示缓存](https://img.shields.io/badge/提示缓存-96.8%25%20实测-555555?style=for-the-badge)](#缓存实测)

[![技术手册](https://img.shields.io/badge/文档-Wiki-0969DA)](docs/WIKI.md) [![GitHub 仓库](https://img.shields.io/badge/source-GitHub-181717?logo=github)](https://github.com/DaNiuNai/dsh-chatgpt-siwc) [![XERJ 语料库贡献者](https://img.shields.io/badge/XERJ语料库-贡献者-8A2BE2)](https://hub.xerj.org/contributors/calisweetleaf)

</div>

这个插件让你在 DeepSeek Harness（DSH）里选择 ChatGPT 模型并开始对话。你需要一个允许在其他应用中使用套餐的 **ChatGPT Plus 或 Pro 账户**。对话会消耗你的套餐额度。

## 安装

1. 在 DSH 中打开 **插件 → 添加插件**。
2. 粘贴下面这行，点击 **安装**。

   ```text
   github:DaNiuNai/dsh-chatgpt-siwc
   ```

3. 启用插件。如果 DSH 提示重启，请按提示操作。

仓库已包含编译好的插件，安装时无需自行构建。请使用上面的完整地址。只填 `dsh-chatgpt-siwc` 会安装 [npm 上的上游版本](https://www.npmjs.com/package/dsh-chatgpt-siwc)。

本仓库从 `1.0.0` 起独立编号，保留此前的功能和配置。默认安装 `main` 分支的最新提交。如需固定版本，请从[标签列表](https://github.com/DaNiuNai/dsh-chatgpt-siwc/tags)选取已有标签，在安装地址末尾加上 `#标签名`。

<details>
<summary>兼容版本与命令行安装</summary>

当前插件支持 DSH `^0.4.0-rc.1`，包括后续 `0.4.x` 正式版。开发和测试使用 `0.4.0-rc.1`，需要 Node.js `^24.22.3 || >=26.13.1`。请先升级 DSH。原有账户、模型设置和提示缓存策略保持不变。

如需在终端安装到 DSH 的 `web` 配置中，请运行以下命令。

```bash
dsh plugin --profile web add github:DaNiuNai/dsh-chatgpt-siwc
```

如果出现 `spawn pnpm ENOENT`，请检查 DSH 能否运行 `pnpm`。

</details>

## 登录

1. 打开插件页面，在 **ChatGPT 账户** 下点击 **使用 ChatGPT 登录**。
2. 在浏览器中用已有的 ChatGPT 账号登录，允许 DSH 使用你的套餐。首次授权时，ChatGPT 会为 DSH 建立一条连接。如果提示填写应用名称，可以取名“笔记本上的 DSH”，方便以后辨认。
3. 回到插件页面。看到 **已授权使用套餐** 后，在 DSH 的模型选择器中选择模型，开始对话。

**显示“登录未完成”？** ChatGPT 已保存连接，但 DSH 还没拿到可用的登录凭证。请先查看失败步骤和错误码，解决问题后点击 **继续登录**，沿用原连接。

**只显示“已登录”？** 插件还需要使用套餐的权限。点击 **重新登录**，在授权页允许使用套餐。你可以在 [ChatGPT 用量设置](https://chatgpt.com/settings/usage)中查看用量，也可以为这个应用单独设置上限。

**找不到模型？** 先确认已授权使用套餐，再点击 **刷新模型列表**。如果暂时连不上 ChatGPT，插件会尝试显示上次保存的列表。列表里标为“默认隐藏”的模型需要在设置中打开 **显示隐藏的聊天模型**。

### 什么时候需要新建连接？

如果在 ChatGPT 设置中找不到这条连接的用量管理或“断开连接”，请先核对账号和工作空间，再点击 **重新登录**。如果问题依旧，或原连接反复登录失败，可以尝试以下操作，无需删除配置文件。

1. 在 **ChatGPT 账户** 下点击 **新建连接**，阅读提示，点击 **前往浏览器授权**。
2. 在浏览器中登录并允许使用套餐。建议给新连接取一个容易和原连接区分的名字。
3. 回到插件查看结果。只有新连接通过身份验证、拿到登录凭证并获准使用套餐后，DSH 才会切换。取消或失败时原连接仍保留。

切换时，插件会保留设备标识，清除本机原连接的登录凭证，并尝试让 OpenAI 结束旧会话。若插件提示未收到确认，请在 ChatGPT 设置中检查旧连接。旧记录可能仍会显示。新建连接无法解除地区限制，也不能保证 ChatGPT 显示管理按钮。

### 授权后浏览器提示无法连接

当浏览器和 DSH 在不同设备上时，登录结果可能无法自动传回插件。请保持插件页面打开。

1. 如果还没授权，点击 **复制登录链接**，在浏览器中打开链接并授权。
2. 授权后，从浏览器地址栏复制以 `http://127.0.0.1:` 开头的完整网址。即使网页打不开，也可以复制。
3. 回到插件页面，把网址粘贴到 **授权后的网址**，点击 **完成登录**。

这个网址包含临时授权码，请勿分享。每次登录的链接都不同。如果登录超时，请重新登录并使用新网址。

### 其他常见问题

| 遇到的问题 | 可以怎么做 |
| --- | --- |
| 登录失败 | 查看插件显示的失败步骤和错误码。检查运行 DSH 的设备能否访问 `auth.openai.com` 和 `api.openai.com`。 |
| `HTTP 403` 和 `unsupported_country_region_territory` | OpenAI 因地区限制拒绝了请求。跨设备登录时，由运行 DSH 的设备交换令牌。请核对该设备所在的[国家或地区是否受支持](https://help.openai.com/zh-hans-cn/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories)。 |
| 提示达到用量上限 | 在 [ChatGPT 设置](https://chatgpt.com/settings/usage)中分别检查套餐总额度和此应用的上限。插件记录的本机用量不能用来推算剩余额度。 |
| 设置没有生效 | 修改后点击 **保存设置**，再离开页面。点击 **重置** 后也需要保存。 |
| 账户文件已锁定 | 先退出所有 DSH 和 SIWC 进程。确认占用文件的进程已停止后，如果锁文件仍在，只删除对应的 `.lock` 文件再重试。**不要删除或分享账户文件**。 |

## 配置

首次使用可保留默认设置。在插件页面点击 **保存设置** 后即可生效，无需重启 DSH。

| 设置 | 作用 |
| --- | --- |
| 默认推理强度 | 设置模型回答前的思考程度。对话里单独选择的强度优先。如果模型不支持你设置的默认强度，会使用模型自己的默认值。 |
| 回复速度 | 默认为“标准”。“快速”会向支持的模型请求加速，实际速度可能不变，套餐额度可能消耗得更快。 |
| 全局上下文窗口 | 填写正整数（token），或留空使用各模型的默认值。可以调高或调低，但不能超过各模型的最大值。 |
| 显示隐藏的聊天模型 | 默认关闭。开启后，模型选择器会显示默认隐藏的聊天模型。 |
| 单个模型的设置（JSON） | 与模型列表中的窗口设置同步，还可以补充模型未列出的推理强度。清空整个 JSON 会移除所有单模型设置。 |

### 单独设置模型的上下文窗口

在 **ChatGPT 账户 → 模型列表** 找到模型，在 **上下文窗口（token）** 一栏填写数字，然后点击 **保存所有设置**。灰色数字是留空时继承的值。点击该行的 **重置** 只清除这个模型的窗口设置，不会删除推理强度。

**单模型设置优先于全局设置，两者都留空才使用模型默认值。** 例如，默认值为 272,000、最大值为 872,000 的模型可以填 `872000`。填得更大时，插件仍向 DSH 报告 872,000；模型只列出默认值时，以默认值为上限。

<details>
<summary>为单个模型填写 JSON</summary>

把下面的 `MODEL_ID` 换成模型列表中的实际 ID。只想设置上下文窗口时，去掉 `efforts` 这一项即可。推理强度的名称请使用模型支持的英文标识，可通过 `dsh-chatgpt-siwc models` 查看。

```json
{
  "MODEL_ID": {
    "contextWindow": 32000,
    "efforts": ["low", "high"]
  }
}
```

</details>

<details>
<summary>配置文件中的字段和默认值</summary>

| 字段 | 默认值 | 说明 |
| --- | --- | --- |
| `provider` | `siwc-dsh-core` | DSH 用来识别插件的模型服务名称。 |
| `agentNameHint` | `DSH SIWC` | 首次授权时显示的应用名称。 |
| `reasoningEffort` | 未设置 | 默认推理强度。单次请求明确指定了不支持的强度时会报错。 |
| `instructionsPlacement` | `auto` | 系统提示位置。自动模式按模型版本选择。选 `instructions` 恢复顶层指令，选 `developer` 强制把合并的提示放入首条开发者消息。 |
| `serviceTier` | `default` | 默认省略 `service_tier`。选 `priority` 时只向支持的模型请求加速。如果服务返回指明该字段的 HTTP 400 错误，插件会去掉该字段重试一次。 |
| `contextBudget` | 未设置 | 未单独设置窗口的模型使用此值，受各模型的最大值限制。 |
| `modelOverrides` | 未设置 | 单个模型的 `contextWindow` 优先于 `contextBudget`，仍受模型自身限制。仅当模型未提供推理强度列表时，才会使用 `efforts`。 |
| `includeHiddenModels` | `false` | 打开后，如要显示工具模型 `codex-auto-review` 和 `gpt-reserve`，还需在 `modelOverrides` 中列出它们。 |
| `apiBaseUrl` | `https://api.openai.com/v1` | 只接受 `https://api.openai.com` 下的地址或本机回环地址。仅在信任本机服务时使用后者。 |
| `storePath` | DSH 主目录下的 `chatgpt-siwc/accounts.json` | 保存账户和登录凭证的文件路径。 |
| `streamIdleTimeoutMs` | `300000` | 等待首次响应或下一段数据的最长时间，单位为毫秒。此项在配置文件中设置。 |

</details>

## 图片和文件

只有支持图片输入的模型才能看到你直接发在消息里的图片。其他模型收到的是文字占位符。文件和工具结果中的附件也只以文字表示。

支持 PNG、JPEG、WebP 和 GIF。每张图片处理后最多 20 MiB，每次请求的图片转为 Base64 后合计最多 64 MiB。图片输入和 Ultra 推理尚未通过真实 API 验证。

## 账户与隐私

插件使用 OpenAI 的 **Sign in with ChatGPT** 登录。模型请求默认直接发往 OpenAI 的公共 Responses API。插件只使用你的账户。它不经过账户池或第三方中转，不读写 `~/.codex/auth.json`，也不访问 Codex 后端。

登录凭证保存在运行 DSH 的设备上。点击 **退出登录** 后，插件会请求 OpenAI 结束本次会话，清除本机凭证，并提示是否收到撤销确认。若只确认了本机退出，请在 ChatGPT 设置中检查登录连接。应用 ID 会保留，立即重新登录也会复用它。

<details>
<summary>登录验证和本地存储细节</summary>

首次登录时，插件通过 OAuth 注册应用并保存应用 ID。每次登录都使用新的 `state` 和 `nonce`，通过 PKCE（S256）验证授权码。手动粘贴的网址也要通过同样的验证，且只会转交给本次登录在 `127.0.0.1` 上的本地服务。

插件会校验身份凭证的签名、签发方、目标应用和 `nonce`。只有取得 `chatgpt.tokens.use.direct` 权限后，才能调用模型。模型请求使用 `store: false` 和 `stream: true`。插件只支持函数工具。

默认账户文件为 `chatgpt-siwc/accounts.json`，权限为 `0600`，所在目录权限为 `0700`。同目录的 `host.json` 保存设备标识。插件使用文件锁和原子写入，避免多个进程同时更新登录凭证。

</details>

## 命令行（CLI）

在终端中可以使用 `dsh-chatgpt-siwc` 登录或排查问题。命令不会打印登录令牌。加上 `--lang zh` 或 `--lang en` 可以切换提示语言。

| 命令 | 用途 |
| --- | --- |
| `dsh-chatgpt-siwc login` | 默认沿用本机已有连接。加 `--no-browser` 可手动打开链接。加 `--new` 会另建连接，保留旧凭证。要在切换后同时结束旧会话，请在插件中选择 **新建连接**。 |
| `dsh-chatgpt-siwc status` | 查看当前账户和套餐权限。 |
| `dsh-chatgpt-siwc models` | 更新并列出模型和推理强度。 |
| `dsh-chatgpt-siwc discover` | 查看插件、登录状态和模型。加 `--refresh` 更新模型，加 `--json` 输出 JSON。 |
| `dsh-chatgpt-siwc doctor` | 检查版本、路径、各条注册、锁和登录端口。`registrationOnly: true` 表示已保存应用 ID，首次登录尚未完成。 |
| `dsh-chatgpt-siwc logout` | 退出登录。加 `--purge` 会同时删除该账户的本地记录。 |
| `dsh-chatgpt-siwc help` | 查看完整参数。 |

如果 DSH 启用了工具服务，也可以用 `siwc_discover` 检查登录状态和模型列表。

## 缓存实测

插件每次都会重新发送对话内容。缓存命中率表示输入中有多少 token 可以复用，计算方式为 `cacheReadTokens / (inputTokens + cacheReadTokens)`。实际命中率会随对话而变化。

**GPT-6.2 及之后的模型**在 `input` 之后处理顶层 `instructions`，这些 token 位于缓存断点之外。自动模式会将多轮会话开头的系统提示合并成首条 `developer` 消息，让它参与[前缀缓存](https://developers.openai.com/api/docs/guides/prompt-caching/#how-prefix-matching-works)。旧模型、无法识别的模型和带非空 `options.system` 的单次请求沿用顶层指令。中途更新保留在历史原位。

升级或切换位置后，已有会话可能首次未命中。需要回退时，在插件设置中将「系统提示位置」改为「顶层指令」。在源码仓库运行 `node scripts/probe-prompt-cache.mjs` 可离线检查两种路径，默认不读账号、不联网。详见[对照探针](docs/WIKI.md#指令缓存探针)。下方历史数据没有测量这项改动的收益。

[2.2.0 版本](docs/CHANGELOG.md)的两次 DSH 实测结果如下。

| 会话 | 输入 token 总数 | 命中缓存 | 命中率 |
| --- | ---: | ---: | ---: |
| A | 10,353,568 | 未记录 | 98% |
| B | 17,641,483 | 17,071,616 | 96.8% |

会话 B 另有一项记录显示未命中 491,419 个 token。两项相加比总数少 78,448，原因不明。表中命中率按命中数除以总数计算。

在另一次测试中，第 1 轮没有命中缓存，第 2 轮命中率为 52.32%（2,176 / 4,159）。第 3 轮切换到快速模式、第 4 轮切换模型，切换当轮的命中率均为 0。测试尚未确认快速模式实际提速，也未与 Codex CLI 做同任务对比。详见[测试记录](docs/WIKI.md#结果与证据)。

## 开发与文档

<details>
<summary>在本地构建和测试</summary>

```bash
git clone https://github.com/DaNiuNai/dsh-chatgpt-siwc.git
cd dsh-chatgpt-siwc
npm install
npm run typecheck
npm test
```

根目录包含 DSH 插件、设置页面、登录和命令行。模型请求、流式回复和缓存处理位于 [siwc-core](docs/SIWC-CORE.md)。默认配置见 [cordis.patch.yml](cordis.patch.yml)，当前版本见 [package.json](package.json)。[兼容性测试](tests/dsh-compat.test.mjs)使用模拟响应，无需登录 ChatGPT。

</details>

[插件使用说明](docs/DETAIL.md) · [技术手册](docs/WIKI.md) · [核心引擎](docs/SIWC-CORE.md) · [更新记录](docs/CHANGELOG.md) · [安全问题](docs/SECURITY.md) · [参与贡献](docs/CONTRIBUTING.md) · [MIT 许可](LICENSE)

本项目与 OpenAI 或 DeepSeek 无隶属关系，也未获其背书。ChatGPT 是 OpenAI 的商标，包名仅用于说明插件用途。
