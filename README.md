<div align="center">

English | [简体中文](README.zh-CN.md)

<h1>dsh-chatgpt-siwc</h1>
<h3>Use your ChatGPT plan in DeepSeek Harness</h3>

[![License](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)
[![Node](https://img.shields.io/badge/node-%5E24.22.3%20%7C%7C%20%3E%3D26.13.1-339933?style=for-the-badge&logo=node.js&logoColor=white)](package.json)
[![DSH](https://img.shields.io/badge/DSH-0.3.0--rc.2%20%7C%200.2.2--rc.5-4D6BFE?style=for-the-badge)](package.json)
[![Prompt cache](https://img.shields.io/badge/prompt%20cache-96.8%25%20measured-555555?style=for-the-badge)](#cache-evidence)

[![Wiki](https://img.shields.io/badge/docs-Wiki-0969DA)](https://github.com/calisweetleaf/dsh-siwc-native/wiki) [![GitHub repository](https://img.shields.io/badge/source-GitHub-181717?logo=github)](https://github.com/DaNiuNai/dsh-chatgpt-siwc) [![XERJ Corpus Hub contributor](https://hub.xerj.org/contributors/calisweetleaf/badge.svg)](https://hub.xerj.org/contributors/calisweetleaf)

</div>

Choose a ChatGPT model and start chatting in DeepSeek Harness (DSH). You’ll need a **ChatGPT Plus or Pro account** that allows plan access in other apps. Chats count toward your plan limits.

## Install

1. In DSH, open **Plugins → Add plugin**.
2. Paste the following line and select **Install**.

   ```text
   github:DaNiuNai/dsh-chatgpt-siwc
   ```

3. Enable the plugin. Restart DSH if prompted.

The repository includes the compiled plugin, so you can skip the build. Use the full address above. Entering only `dsh-chatgpt-siwc` installs the [upstream npm package](https://www.npmjs.com/package/dsh-chatgpt-siwc).

<details>
<summary>Compatible versions, terminal install and rollback</summary>

This version has been tested with DSH `0.3.0-rc.2` and `0.2.2-rc.5`. DSH `0.3.0-rc.2` requires Node.js `^24.22.3 || >=26.13.1`.

To install the plugin in your DSH `web` profile from a terminal, run the following command.

```bash
dsh plugin --profile web add github:DaNiuNai/dsh-chatgpt-siwc
```

If you see `spawn pnpm ENOENT`, check that DSH can run `pnpm`.

To go back to [v2.3.1-local.1](https://github.com/DaNiuNai/dsh-chatgpt-siwc/tree/v2.3.1-local.1) on DSH 0.2, install `github:DaNiuNai/dsh-chatgpt-siwc#v2.3.1-local.1`.

</details>

## Sign-in

1. Open the plugin page. Under **ChatGPT account**, select **Sign in with ChatGPT**.
2. In your browser, sign in and allow the plugin to use your ChatGPT plan.
3. Return to the plugin page. Once you see **Plan access granted**, choose a model in DSH and start chatting.

**Only seeing “Signed in”?** The plugin also needs permission to use your plan. Select **Sign in again** and allow plan access. You can check usage and set a limit for this app in [ChatGPT settings](https://chatgpt.com/settings/usage).

**Can’t find a model?** Check that the plugin has plan access, then select **Refresh models**. If ChatGPT is temporarily unavailable, the plugin tries to show the last saved list. Turn on **Show hidden chat models** to include hidden chat models in the picker.

### The browser can’t connect after approval

If your browser and DSH run on different devices, the browser may be unable to send the sign-in result back automatically. Keep the plugin page open.

1. If you haven’t approved access yet, select **Copy sign-in link**, open it in a browser, and approve access.
2. After approval, copy the full address starting with `http://127.0.0.1:` from your browser’s address bar. You can do this even if the page won’t load.
3. Paste it into **Address after approval** on the plugin page and select **Complete sign-in**.

Keep this address private. It includes a temporary sign-in code. If sign-in times out, start again and use the new address.

### Other common issues

| Problem | What to do |
| --- | --- |
| Sign-in failed | Check the step and error code on the plugin page. Make sure the device running DSH can reach `auth.openai.com` and `api.openai.com`. |
| Usage limit reached | Check both your plan limit and this app’s limit in [ChatGPT settings](https://chatgpt.com/settings/usage). Local totals alone can’t tell you how much you have left. |
| Changes didn’t take effect | Select **Save settings** before leaving the page, including after you select **Reset**. |
| Account file locked | Close all DSH and SIWC processes. Confirm that the process holding the lock has stopped. If the lock remains, delete only the matching `.lock` file and retry. **Never delete or share the account file.** |

## Configuration

You can start with the defaults. Select **Save settings** to apply changes without restarting DSH.

| Setting | What it does |
| --- | --- |
| Default reasoning effort | Controls how much the model thinks before replying. A setting in the chat takes priority. If a model doesn’t support your chosen default, it uses its own. |
| Response speed | Standard is the default. Fast mode asks supported models for quicker replies. Speed may stay the same and you may use up your plan allowance sooner. |
| Context limit | Limits how much conversation a model can use at once, measured in tokens. Enter a whole number above 0 or leave it blank. Each model’s own limit still applies. |
| Show hidden chat models | Off by default. Turn it on to add hidden chat models to the model picker. |
| Settings by model | Set a context limit for one model or supply reasoning levels if the model doesn’t list them. Leave blank to clear custom settings. |

<details>
<summary>JSON example for one model</summary>

Replace `MODEL_ID` with an ID from your model list. If you only want to limit context length, omit `efforts`. Use the English IDs for reasoning levels. Run `dsh-chatgpt-siwc models` to see the levels each model reports.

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
<summary>Configuration keys and defaults</summary>

| Key | Default | Purpose |
| --- | --- | --- |
| `provider` | `siwc-dsh-core` | Name DSH uses to find this provider. |
| `agentNameHint` | `DSH SIWC` | App name shown when you first approve access. |
| `reasoningEffort` | Unset | Default reasoning effort. An explicit request for an unsupported level fails. |
| `instructionsPlacement` | `auto` | Selects system prompt placement by model version. Choose `instructions` to restore the top-level field or `developer` to force the joined prompt into the first developer message. |
| `serviceTier` | `default` | Omits `service_tier` by default. With `priority`, the plugin requests Fast only on supported models. If the service returns HTTP 400 for that field, the plugin retries once without it. |
| `contextBudget` | Unset | Context limit across models. |
| `modelOverrides` | Unset | A model’s `contextWindow` takes priority over `contextBudget` up to the model’s own limit. `efforts` supplies missing reasoning levels. |
| `includeHiddenModels` | `false` | To show the utility models `codex-auto-review` and `gpt-reserve`, also list them in `modelOverrides`. |
| `apiBaseUrl` | `https://api.openai.com/v1` | Accepts addresses on `https://api.openai.com` and local loopback addresses. Only use a local server you trust. |
| `storePath` | `chatgpt-siwc/accounts.json` under the DSH home folder | Location of the account file and sign-in credentials. |
| `streamIdleTimeoutMs` | `300000` | Maximum wait for the first response or the next data, in milliseconds. Set this in the configuration file. |

</details>

## Images and files

Only models that support images can see pictures you attach directly to a message. Other models receive a text placeholder. Files and attachments in tool results also appear as text.

Supported formats are PNG, JPEG, WebP and GIF. The limit is 20 MiB per processed image and 64 MiB of Base64 image data per request. Image input and Ultra reasoning have yet to be tested against the live API.

## Account and privacy

The plugin uses OpenAI’s **Sign in with ChatGPT**. By default, model requests go directly to OpenAI’s public Responses API using your account. The plugin doesn’t pool accounts, use a third-party relay, read or write `~/.codex/auth.json`, or contact the Codex backend.

The plugin saves your credentials on the device running DSH. When you select **Sign out**, the plugin asks OpenAI to end the session and clears local credentials. It keeps the app registration for next time. You can also disconnect the app in ChatGPT settings.

<details>
<summary>Sign-in checks and local storage</summary>

On first sign-in the plugin registers the app through OAuth and saves its app ID. Each sign-in uses a fresh `state` and `nonce` and verifies the code with PKCE (S256). A manually pasted address goes only to the local sign-in service for that attempt on `127.0.0.1` and goes through the same checks.

The plugin verifies the identity token’s signature, issuer, intended app and `nonce`. Model calls require the `chatgpt.tokens.use.direct` permission. Requests use `store: false` and `stream: true`. The plugin supports function tools only.

The default account file is `chatgpt-siwc/accounts.json` (mode `0600`, directory `0700`). A separate `host.json` stores the device ID. File locks and atomic writes prevent processes from updating the same credentials at the same time.

</details>

## CLI

If `dsh-chatgpt-siwc` is available in your terminal, use these commands to sign in or check your setup. Commands don’t print sign-in tokens. Add `--lang zh` or `--lang en` to choose a language.

| Command | What it does |
| --- | --- |
| `dsh-chatgpt-siwc login` | Sign in. Add `--no-browser` to open the link yourself or `--new` to register a new app. |
| `dsh-chatgpt-siwc status` | Check the current account and plan access. |
| `dsh-chatgpt-siwc models` | Update and list models and reasoning levels. |
| `dsh-chatgpt-siwc discover` | Check the plugin, sign-in and models. Use `--refresh` to update models or `--json` for JSON output. |
| `dsh-chatgpt-siwc doctor` | Check the loaded version, install location, account file, lock and sign-in port. |
| `dsh-chatgpt-siwc logout` | Sign out. Adding `--purge` also deletes the local record for this account. |
| `dsh-chatgpt-siwc help` | List all options. |

If DSH has the tools service enabled, you can also check sign-in and models with `siwc_discover`.

## Cache evidence

The plugin resends the conversation with each request. The cache hit rate is the share of input tokens that can be reused. The plugin calculates it as `cacheReadTokens / (inputTokens + cacheReadTokens)`. Your results will vary.

**Starting with GPT-6.2**, top-level `instructions` follow `input`, beyond the cache breakpoints. Auto mode joins leading system messages into the first `developer` message so they are [eligible for prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching/#how-prefix-matching-works). Older models, unrecognized IDs and one-shot calls with nonempty `options.system` keep top-level instructions. Later updates stay in place.

An upgrade or placement change can cause a cold start for an existing session. To roll back, choose **Top-level instructions** under **System prompt placement**. Run `node scripts/probe-prompt-cache.mjs` from a source checkout to check both paths offline without credentials or network. See the [comparison probe](docs/WIKI.md#instruction-cache-probe). The historical results below do not measure this change.

Two live DSH sessions with [version 2.2.0](CHANGELOG.md) gave the following results.

| Session | Total input tokens | Cached tokens | Hit rate |
| --- | ---: | ---: | ---: |
| A | 10,353,568 | No breakdown recorded | 98% |
| B | 17,641,483 | 17,071,616 | 96.8% |

Session B also recorded 491,419 uncached tokens. Adding that figure to the cached count leaves an unexplained gap of 78,448 tokens. The rate above uses the cached count divided by the total.

In a separate test, turn 1 had no cache hits and turn 2 reached 52.32% (2,176 of 4,159). Switching to Fast on turn 3 and changing models on turn 4 both resulted in 0 cache hits on those turns. The tests haven’t confirmed a speed increase with Fast or compared the same task in the Codex CLI. See the [test results](docs/WIKI.md#results-and-evidence).

## Development and documentation

<details>
<summary>Build and test locally</summary>

```bash
git clone https://github.com/DaNiuNai/dsh-chatgpt-siwc.git
cd dsh-chatgpt-siwc
npm install
npm run typecheck
npm test
```

The root package contains the DSH plugin, settings page, sign-in and CLI. [siwc-core](packages/siwc-core/README.md) handles model requests, streaming and caching. See [cordis.patch.yml](cordis.patch.yml) for the default setup and [package.json](package.json) for the current version. The [compatibility tests](tests/dsh-compat.test.mjs) use simulated responses and require no ChatGPT sign-in.

</details>

[Technical guide](docs/WIKI.md) · [Changelog](CHANGELOG.md) · [Security](SECURITY.md) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)

This project is independent of OpenAI and DeepSeek. Neither company endorses it. ChatGPT is a trademark of OpenAI, used here to describe what the plugin does.
