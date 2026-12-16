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

Node `^22.19.0 || >=24.0.0`。这是一个包含两个包的 npm workspace：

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
