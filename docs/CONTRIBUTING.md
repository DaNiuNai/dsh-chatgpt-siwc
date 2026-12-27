# 为 dsh-chatgpt-siwc 做贡献

感谢你的关注。这是一个 DeepSeek Harness（DSH）插件，通过官方的 Sign in with
ChatGPT（SIWC）流程和公共 Responses API，用你自己的 ChatGPT 套餐服务模型调用。
它刻意保持精简：一个 LLM 提供方路由、一张设置卡片、一个 CLI。

## 基本规则

- **仅限 SIWC。** 本项目绝不接触 Codex 登录（`~/.codex/auth.json`）、Codex
  后端端点或 Codex client id。它唯一处理的令牌，是签发给本应用的、用户自己的
  SIWC 令牌。
- **没有账户池。** 一个账户的 client id 只会与该账户自己的令牌一起使用。
  没有 sub2api，没有共享令牌服务，没有账户池。
- **套餐用量是一项授权。** 模型调用要求 `chatgpt.tokens.use.direct` scope。
  仅登录不会启用任何功能。

## 开发环境

开发环境使用 Node.js `^24.22.3 || >=26.13.1` 和 DSH `0.4.0-rc.1`。仓库包含两个 npm 工作区包。

```bash
npm install        # 安装 workspace（主机 + packages/siwc-core）
npm run build      # 核心（siwc-core）+ 服务端 + 客户端 bundle
npm run typecheck  # 两个项目，noEmit
npm test           # 先构建，再运行 vitest
```

- **`dsh-chatgpt-siwc`**（包根目录）——DSH 集成外壳。只有这个包会导入主机
  SDK（`@deepseek-ai/*`）。
- [**`siwc-core`**](SIWC-CORE.md)（`packages/siwc-core`）是可移植引擎。
  请保持核心独立，避免导入主机 SDK 或 `node:*` 模块。

## 版本管理

本仓库从 `1.0.0` 起独立采用[语义化版本](https://semver.org/lang/zh-CN/)，与上游和 DSH 宿主分开编号。
根目录 `package.json` 的 `version` 记录插件版本，Git 标签在版本号前加 `v`。
私有包 `siwc-core` 保留自己的版本，`engines.dsh` 单独声明兼容的宿主版本。

| 变更 | 从 1.0.0 开始的示例 |
| --- | --- |
| 向后兼容的修复 | `1.0.1` |
| 向后兼容的新功能 | `1.1.0` |
| 破坏现有配置或公开接口的变更 | `2.0.0` |
| 新功能的预发布版本 | `1.1.0-beta.1`、`1.1.0-rc.1` |

### 手动创建版本标签

1. 确认测试已通过，源码、两个 `lib/` 目录和[更新日志](CHANGELOG.md)均已提交到 `main`。
2. 打开 [Actions → 为 main 创建版本标签](https://github.com/DaNiuNai/dsh-chatgpt-siwc/actions/workflows/tag-main.yml)，点击 **Run workflow**，分支保持 `main`。
3. 输入版本号，例如 `1.0.0` 或 `v1.0.0`，再点击 **Run workflow**。成功后可在运行摘要中查看标签和提交。

工作流始终检出运行时最新的 `main`。如果版本不同，它会先提交根目录 `package.json` 的版本变更，再给新提交打标签。
如果版本相同，它会直接给当前提交打标签。工作流将分支和标签一起推送，保留所有已有标签。
若推送时 `main` 已有新提交，请先核对新内容再重新运行。此操作不会创建 GitHub Release 或发布到 npm。

## 修改线上协议

核心线上协议构建器（`siwc-core`）通过“不发送”来落实套餐用量契约。不要向请求
添加 `max_output_tokens`、`temperature`、`top_p`、`prompt_cache_retention`、
`truncation`、`metadata` 或 `user`。golden 固定装置钉住线上协议字节与流数据块；
如果你有意改变模型所见的内容，请在同一次更改中更新 golden 并说明原因。

## 测试

- 没有任何测试使用真实端点或真实账户。每个控制面请求都经过注入的伪造实现；
  OAuth 仅针对伪造端点和真实的本地回环监听器进行验证。
- 测试数量绝不能减少，也不能为了让更改通过而删除或弱化任何测试。
- 卡片、错误、登录页面和 CLI 的中英文词典应保持键名和占位符一致。

## 维护文档

项目文档只维护一份简体中文版。根目录保留 [README.md](../README.md)，
其余文档统一放在 `docs/` 下，文件名不加语言后缀。
新增或移动文档时，请同步更新 README 和相关页面中的链接。

## 添加新语言

如需添加或扩展面向用户的语言：

1. 同步更新全部 **6 个词典文件**：
   1. `packages/siwc-core/src/locales/errors.ts`（`errorEn` / `errorZh`——占位符 `{...}` 之间长度 `>= 4` 的模板片段必须在 `src/` 或 `packages/siwc-core/src/` 中真实出现）
   2. `src/locales/cli.ts`（`cliEn` / `cliZh`、`reporterEn` / `reporterZh`）
   3. `src/locales/pages.ts`（`pageEn` / `pageZh`）
   4. `src/client/locales.ts`（`cardEn` / `cardZh` 及 `err*` 前缀的错误键）
   5. `locale/en.json`
   6. `locale/zh.json`
2. 各语言的 `meta.detail` 统一指向 [插件使用说明](DETAIL.md)（`docs/DETAIL.md`）。
3. 运行 `npm test`，通过 `tests/copy.test.mjs` 检查界面和命令行文案的键名、占位符与错误提示。

## 提交更改

向 [calisweetleaf/dsh-siwc-native](https://github.com/calisweetleaf/dsh-siwc-native)
提交 pull request。描述行为变化，附上测试证据，并保持更改聚焦。提交贡献即表示
你同意你的贡献以 MIT 许可证授权。
