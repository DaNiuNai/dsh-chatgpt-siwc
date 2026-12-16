## Use ChatGPT in DeepSeek Harness

You need a ChatGPT Plus or Pro account that allows plan access in other apps. Chats count toward your plan limits.

1. Under **ChatGPT account**, select **Sign in with ChatGPT**.
2. In your browser, sign in and allow the plugin to use your ChatGPT plan.
3. Return to the plugin. When you see **Plan access granted**, choose a model in DeepSeek Harness and start chatting.

If you only see **Signed in**, select **Sign in again** and allow plan access. If the model list is empty, select **Refresh models**.

### Did the page fail to load after approval?

Sign-in may need one more step if the browser and DeepSeek Harness are on different devices.

1. If you haven’t approved access yet, select **Copy sign-in link**, open the link in your browser, and approve access.
2. Copy the full address starting with `http://127.0.0.1:` from the address bar, even if the page says it can’t connect.
3. Paste it into **Address after approval** in the plugin and select **Complete sign-in**. Keep this address private. It contains a temporary sign-in code.

### Usage and settings

- Select **Manage plan usage** to check your limits and set a limit for this app in ChatGPT. The plugin tracks usage on this device.
- **Fast** mode requests faster replies on supported models. Speed may stay the same and you may use up your plan allowance sooner.
- You can limit context length, show hidden chat models, or add reasoning levels for models that don’t list them. Select **Save settings** to apply your changes.
- Only models that support images can see pictures you attach directly. Other models receive a text placeholder. Files and attachments in tool results also appear as text.

You sign in on OpenAI’s website. The plugin saves sign-in details on the device running DeepSeek Harness and sends model requests directly to `api.openai.com` by default. You can sign out at any time or disconnect the app in ChatGPT settings.

If sign-in fails, check the step and error code on the plugin page. Run `dsh-chatgpt-siwc doctor` to check the installation or `dsh-chatgpt-siwc discover` to check sign-in and models. Neither command prints access tokens.

This community plugin is independent of OpenAI and DeepSeek. Neither company endorses it.
