window.__ModuleLoader__.load({ id: "dsh-chatgpt-siwc", factory: (require) => {var module = { exports: {} }; var exports = module.exports;
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var index_exports = {};
__export(index_exports, {
  NS: () => NS,
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);

// src/client/card.tsx
var import_react = require("react");

// packages/siwc-core/lib/catalog.js
function positiveSafeInt(value) {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : void 0;
}
function resolveEffectiveContextWindow(model, contextBudget, modelOverride) {
  const defaultWindow = positiveSafeInt(model?.contextWindow);
  const ceiling = positiveSafeInt(model?.maxContextWindow) ?? defaultWindow;
  const candidate = positiveSafeInt(modelOverride?.contextWindow) ?? positiveSafeInt(contextBudget) ?? defaultWindow;
  if (candidate === void 0)
    return void 0;
  return ceiling === void 0 ? candidate : Math.min(candidate, ceiling);
}

// packages/siwc-core/lib/constants.js
var ISSUER = "https://auth.openai.com";
var DISCOVERY_URL = `${ISSUER}/.well-known/openid-configuration`;
var RESPONSES_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max", "ultra"];
var INSTRUCTIONS_PLACEMENTS = ["auto", "instructions", "developer"];
var IDENTITY_SCOPES = ["openid", "profile", "email"];
var PLAN_SCOPES = ["offline_access", "resource.invoke", "chatgpt.tokens.use.direct"];
var ALL_SCOPES = [...IDENTITY_SCOPES, ...PLAN_SCOPES];
var MANAGE_USAGE_URL = "https://chatgpt.com/settings/usage";
var REFRESH_SKEW_MS = 5 * 60 * 1e3;
var CATALOG_TTL_MS = 5 * 60 * 1e3;

// src/client/controller.ts
var import_dsh_client_store2 = require("@deepseek-ai/dsh-client-store");

// src/client/card-form.ts
var import_dsh_client_store = require("@deepseek-ai/dsh-client-store");
function textField(field) {
  return {
    field,
    format: (value) => typeof value === "string" ? value : "",
    parse: (text) => {
      const trimmed = text.trim();
      return trimmed === "" ? { kind: "clear" } : { kind: "set", value: trimmed };
    }
  };
}
function selectField(field, options) {
  const accepted = new Set(options);
  return {
    field,
    format: (value) => typeof value === "string" && accepted.has(value) ? value : "",
    parse: (text) => {
      const trimmed = text.trim();
      return trimmed === "" ? { kind: "clear" } : accepted.has(trimmed) ? { kind: "set", value: trimmed } : void 0;
    }
  };
}
function positiveIntField(field) {
  return {
    field,
    format: (value) => typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? String(value) : "",
    parse: (text) => {
      const trimmed = text.trim();
      if (trimmed === "") return { kind: "clear" };
      if (!/^\d+$/u.test(trimmed)) return void 0;
      const num = Number(trimmed);
      if (!Number.isSafeInteger(num) || num <= 0) return void 0;
      return { kind: "set", value: num };
    }
  };
}
function booleanField(field) {
  return {
    field,
    format: (value) => value === true ? "true" : "false",
    parse: (text) => {
      const trimmed = text.trim();
      if (trimmed === "true") return { kind: "set", value: true };
      if (trimmed === "false") return { kind: "set", value: false };
      return void 0;
    }
  };
}
function modelOverridesField(field, effortOptions) {
  const acceptedEfforts = new Set(effortOptions);
  function draft(text) {
    if (!text.trim()) return {};
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      return void 0;
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return void 0;
    for (const [model, entry] of Object.entries(parsed)) {
      if (!model.trim() || !entry || typeof entry !== "object" || Array.isArray(entry)) return void 0;
      for (const [key, value] of Object.entries(entry)) {
        if (key === "contextWindow") {
          if (typeof value !== "string" && (!Number.isSafeInteger(value) || value <= 0)) return void 0;
        } else if (key === "efforts") {
          if (!Array.isArray(value) || !value.every((item) => typeof item === "string" && acceptedEfforts.has(item))) return void 0;
        } else return void 0;
      }
    }
    return parsed;
  }
  return {
    field,
    draft,
    format: (value) => {
      if (value === null || typeof value !== "object" || Array.isArray(value)) return "";
      return Object.keys(value).length === 0 ? "" : JSON.stringify(value, null, 2);
    },
    parse: (text) => {
      if (!text.trim()) return { kind: "clear" };
      const value = draft(text);
      if (!value || Object.values(value).some((entry) => typeof entry.contextWindow === "string")) return void 0;
      return { kind: "set", value };
    }
  };
}
function valuesEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((item, idx) => valuesEqual(item, b[idx]));
  }
  const objA = a;
  const objB = b;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => Object.hasOwn(objB, key) && valuesEqual(objA[key], objB[key]));
}
var SiwcCardForm = class {
  /**
   * @param scope - the bound settings scope for this card's namespace.
   * @param specs - the section fields this card edits.
   */
  constructor(scope, specs) {
    this.scope = scope;
    this.specs = new Map(specs.map((spec) => [spec.field, spec]));
    scope.subscribe(() => {
      this.publish();
    });
  }
  scope;
  specs;
  staged = /* @__PURE__ */ new Map();
  listeners = /* @__PURE__ */ new Set();
  saving = false;
  saved = false;
  failed = false;
  /** Drop the projection listeners; the scope's own lifecycle is separate. */
  dispose() {
    this.listeners.clear();
  }
  /**
   * Publish a projection of this form, rebuilt whenever the scope or a draft changes.
   * @param project - build the card's state from the form's current reads.
   * @returns the store the card's component reads through its bound selector.
   */
  bind(project) {
    const store = (0, import_dsh_client_store.createSnapshotStore)(project());
    this.listeners.add(() => {
      store.set(project());
    });
    return store;
  }
  /**
   * Read the card-level state: what the Host serves, and what a save would do.
   * @returns the form state the whole card shares.
   */
  shell() {
    const plan = this.plan();
    return {
      available: this.snapshotOf().status === "ready",
      writable: this.snapshotOf().writable,
      dirty: plan.length > 0,
      invalid: plan.some((item) => item.run === void 0),
      saving: this.saving,
      saved: this.saved,
      failed: this.failed
    };
  }
  /**
   * Read one control's state.
   * @param field - field name inside the namespace section.
   * @returns the draft text, whether a save would leave an override, and whether it is invalid.
   */
  field(field) {
    const staged = this.staged.get(field);
    const spec = this.specOf(field);
    if (staged === void 0) {
      return { text: spec.format(this.sectionValue(field)), overridden: this.stored(field), invalid: false };
    }
    const write = staged.clear ? { kind: "clear" } : spec.parse(staged.text);
    return {
      text: staged.text,
      overridden: write?.kind === "set",
      invalid: write === void 0
    };
  }
  /**
   * Build the edit, reset, save, and discard actions bound to this form.
   * @returns the actions the card's slot entry injects.
   */
  actions() {
    return {
      edit: (field, text) => {
        this.stage(field, { text, clear: false });
      },
      resetField: (field) => {
        this.stage(field, { text: this.specOf(field).format(this.baseValue(field)), clear: true });
      },
      save: () => {
        void this.save();
      },
      discard: () => {
        if (this.staged.size === 0 && !this.failed && !this.saved) return;
        this.staged.clear();
        this.saved = false;
        this.failed = false;
        this.publish();
      }
    };
  }
  /**
   * Write every staged edit, then re-seed from what the Host accepted. The
   * Host is the only authority on whether a value was accepted, so the
   * outcome is read back from the section rather than predicted here. A
   * save that did not land keeps its drafts, so the user can correct them.
   * @returns settlement after every write and the read-back.
   */
  async save() {
    const plan = this.plan();
    const writes = plan.flatMap((item) => item.run === void 0 ? [] : [item.run]);
    if (plan.length === 0 || this.saving || writes.length !== plan.length) return;
    this.saving = true;
    this.failed = false;
    this.publish();
    try {
      let landed = true;
      for (const write of writes) {
        landed = await write() && landed;
      }
      if (landed) this.staged.clear();
      this.saved = landed;
      this.failed = !landed;
    } catch {
      this.failed = true;
    } finally {
      this.saving = false;
      this.publish();
    }
  }
  /**
   * Every staged edit a save would write, in staging order. An entry whose
   * draft is not a value its field accepts carries no write: the form is
   * still dirty, and the save refuses rather than dropping the edit.
   * @returns the planned writes.
   */
  plan() {
    const plan = [];
    for (const [field, staged] of this.staged) {
      const spec = this.specOf(field);
      if (staged.clear) {
        if (this.stored(field)) plan.push({ field, run: () => this.clear(field) });
        continue;
      }
      if (staged.text === spec.format(this.sectionValue(field))) continue;
      const write = spec.parse(staged.text);
      if (write === void 0) plan.push({ field, run: void 0 });
      else if (write.kind === "clear") plan.push({ field, run: () => this.clear(field) });
      else plan.push({ field, run: () => this.store(field, write.value) });
    }
    return plan;
  }
  async clear(field) {
    await this.scope.unset(field);
    return !this.stored(field);
  }
  async store(field, value) {
    await this.scope.set(field, value);
    return valuesEqual(this.userLayer()?.[field], value);
  }
  stage(field, edit) {
    this.staged.set(field, edit);
    this.saved = false;
    this.failed = false;
    this.publish();
  }
  specOf(field) {
    const spec = this.specs.get(field);
    if (spec === void 0) throw new Error(`dsh-chatgpt-siwc card has no field ${field}`);
    return spec;
  }
  snapshotOf() {
    return this.scope.getSnapshot();
  }
  sectionValue(field) {
    return this.snapshotOf().value?.[field];
  }
  baseValue(field) {
    return this.snapshotOf().base?.[field];
  }
  userLayer() {
    return this.snapshotOf().user;
  }
  stored(field) {
    const user = this.userLayer();
    return user !== void 0 && Object.hasOwn(user, field);
  }
  publish() {
    for (const listener of this.listeners) listener();
  }
};

// src/client/controller.ts
var EFFORT_OPTIONS = RESPONSES_EFFORTS;
var SERVICE_TIER_OPTIONS = ["default", "priority"];
var budgetField = positiveIntField("contextBudget");
var overridesField = modelOverridesField("modelOverrides", EFFORT_OPTIONS);
var SiwcCardController = class {
  /**
   * @param scope - the bound settings scope for the plugin's namespace.
   */
  constructor(scope, account) {
    this.account = account;
    this.form = new SiwcCardForm(scope, [
      textField("provider"),
      textField("agentNameHint"),
      selectField("reasoningEffort", EFFORT_OPTIONS),
      selectField("instructionsPlacement", INSTRUCTIONS_PLACEMENTS),
      selectField("serviceTier", SERVICE_TIER_OPTIONS),
      budgetField,
      booleanField("includeHiddenModels"),
      overridesField,
      textField("apiBaseUrl"),
      textField("storePath")
    ]);
    this.store = this.form.bind(() => this.projection());
  }
  account;
  form;
  store;
  projection() {
    const modelOverrides = this.form.field("modelOverrides");
    const overrides = overridesField.draft(modelOverrides.text);
    const contextBudget = this.form.field("contextBudget");
    const budget = budgetField.parse(contextBudget.text);
    return {
      ...this.form.shell(),
      provider: this.form.field("provider"),
      agentNameHint: this.form.field("agentNameHint"),
      reasoningEffort: this.form.field("reasoningEffort"),
      instructionsPlacement: this.form.field("instructionsPlacement"),
      serviceTier: this.form.field("serviceTier"),
      contextBudget,
      budget: budget?.kind === "set" ? budget.value : void 0,
      includeHiddenModels: this.form.field("includeHiddenModels"),
      modelOverrides,
      overrides,
      invalidWindows: Object.keys(overrides ?? {}).filter((slug) => typeof overrides?.[slug].contextWindow === "string"),
      apiBaseUrl: this.form.field("apiBaseUrl"),
      storePath: this.form.field("storePath")
    };
  }
  editModelContext(slug, text) {
    const { available, writable, saving, overrides } = this.store.getSnapshot();
    if (!available || !writable || saving || !overrides) return;
    const write = budgetField.parse(text);
    const previous = Object.hasOwn(overrides, slug) ? overrides[slug] : void 0;
    const entry = { ...previous };
    const next = { ...overrides, [slug]: entry };
    if (write?.kind === "clear") {
      delete entry.contextWindow;
      if (!entry.efforts?.length) delete next[slug];
    } else {
      entry.contextWindow = write?.value ?? text;
    }
    this.form.actions().edit("modelOverrides", overridesField.format(next));
  }
  /**
   * Build the face the card's slot registration injects.
   * @returns the card's snapshot and its form actions.
   */
  inject() {
    const account = this.account?.inject();
    const fallback = account ?? emptyAccountFace();
    return {
      ...fallback,
      hooks: { siwcCard: this.store, siwcAccount: fallback.hooks.siwcAccount },
      ...this.form.actions(),
      editModelContext: (slug, text) => this.editModelContext(slug, text)
    };
  }
  /** Drop the form's projection listeners; the scope's own lifecycle is separate. */
  dispose() {
    this.form.dispose();
  }
};
function emptyAccountFace() {
  const store = (0, import_dsh_client_store2.createSnapshotStore)({ busy: false, loading: false, confirmSignOut: false });
  return {
    hooks: { siwcAccount: store },
    refresh() {
    },
    refreshCatalog() {
    },
    signIn() {
    },
    requestNewConnection() {
    },
    cancelNewConnection() {
    },
    confirmNewConnection() {
    },
    completeSignIn() {
    },
    cancel() {
    },
    requestSignOut() {
    },
    cancelSignOut() {
    },
    signOut() {
    }
  };
}

// packages/siwc-core/lib/i18n.js
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}
function compileMatcher(en2) {
  const entries = Object.keys(en2).map((key) => {
    const template = en2[key];
    const names = [];
    const source = template.split(/(\{\w+\})/u).map((part) => {
      const placeholder = /^\{(\w+)\}$/u.exec(part);
      if (placeholder === null)
        return escapeRegExp(part);
      names.push(placeholder[1]);
      return "([\\s\\S]+?)";
    }).join("");
    const literal = template.replace(/\{\w+\}/gu, "").length;
    return { key, names, re: new RegExp(`^${source}$`, "u"), literal };
  }).sort((a, b) => b.literal - a.literal);
  return {
    match(text) {
      for (const entry of entries) {
        const found = entry.re.exec(text);
        if (found === null)
          continue;
        const params = {};
        entry.names.forEach((name, i) => {
          params[name] = found[i + 1];
        });
        return { key: entry.key, params };
      }
      return void 0;
    }
  };
}

// packages/siwc-core/lib/locales/errors.js
var errorEn = {
  controlPlaneTimeout: "ChatGPT didn\u2019t respond in time. Check your connection and try again. Your saved account is unchanged.",
  storeLocked: "The account file is locked. Close all DSH and SIWC processes. Confirm the process holding the lock has stopped. If the lock remains, delete only the matching .lock file and retry. Never delete or share the account file.",
  storePermissions: "Other users may be able to access {path}. This file contains ChatGPT credentials. Use `chmod 600` on the file to restrict access to its owner.",
  storeFormat: "The account file at {path} must contain a JSON object. Check the file or the configured path.",
  planUsageLimitExceeded: "You\u2019ve reached the limit for this app or your ChatGPT plan. Check both limits in ChatGPT settings at {url}",
  planUsageUnavailable: "Your ChatGPT plan is temporarily unavailable. Check your plan at {url}",
  planNotEntitled: "This account can\u2019t use its plan in other apps. Sign in with an eligible ChatGPT Plus or Pro account.",
  planNotGranted: "This app needs permission to use your ChatGPT plan. Sign in again and allow plan access.",
  planRefused: "ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url}",
  planRefusedWithDetail: "ChatGPT denied plan access ({code}). Check your plan and the limit for this app at {url} \u2014 {detail}",
  planRequestFailed: "Couldn\u2019t use your ChatGPT plan for this request. Try again later.",
  planTokenRefused: "ChatGPT didn\u2019t accept your sign-in. Run `dsh-chatgpt-siwc login` to sign in again.",
  planNotGrantedForApp: "You\u2019re signed in, but this app needs permission to use your plan. Check its access and usage limit in ChatGPT settings, then sign in again.",
  notSignedIn: "Sign in to ChatGPT first. Run `dsh-chatgpt-siwc login` or `/chatgpt login`.",
  signInMissing: "Sign in to ChatGPT in the plugin settings or run `dsh-chatgpt-siwc login`, then try again.",
  sessionExpired: "Your ChatGPT session ended. Sign in again.",
  noRefreshToken: "Can\u2019t renew this session. Sign in again.",
  loginInProgress: "Finish the current ChatGPT sign-in or cancel it before trying again.",
  loginInProgressShort: "Sign-in is already in progress. Check your browser.",
  loginCouldNotStart: "Couldn\u2019t start ChatGPT sign-in. Try again.",
  signOutStillInProgress: "Wait for sign-out to finish before signing in again.",
  signOutAlreadyInProgress: "Already signing out of ChatGPT. Please wait.",
  accountRequestFailed: "Couldn\u2019t complete this account action. Try again.",
  signInFailedCode: "ChatGPT sign-in failed ({code}). Try again.",
  signInFailedHost: "Couldn\u2019t sign in to ChatGPT on this device. Try again.",
  manualCallbackInvalid: "Copy the full address starting with http://127.0.0.1: from the browser after approval. Use the address from this sign-in attempt.",
  manualCallbackFailed: "Couldn\u2019t finish sign-in with that address. Check that you copied the full address or start again.",
  callbackStateMismatch: "This link doesn\u2019t match the current sign-in. The approval code was not used.",
  authorizationFailed: "ChatGPT couldn\u2019t authorize this app ({error}).",
  callbackNoCode: "ChatGPT didn\u2019t send a sign-in code.",
  attemptAlreadyCompleted: "This sign-in link is no longer active. Start a new sign-in.",
  signInDeadline: "Sign-in timed out. Please try again.",
  signInEnded: "This sign-in ended before it could finish.",
  callbackTimeout: "Timed out waiting for approval. Sign in again.",
  signInAborted: "Sign-in cancelled.",
  listenerNoPort: "Couldn\u2019t open a local port for sign-in. Try again.",
  tokenRefused: "ChatGPT rejected the request for access ({detail}).",
  tokenHttpError: "OpenAI rejected the token request (HTTP {status}).",
  tokenRequestDenied: "OpenAI rejected the token request (HTTP {status}, {code}).",
  tokenRegionUnsupported: "OpenAI rejected the request because the country or region is unsupported (HTTP {status}, {code}). Check the location of the device running DSH.",
  tokenGrantInvalid: "The authorization has expired or is invalid. Start sign-in again (HTTP {status}, {code}).",
  tokenNoAccessToken: "ChatGPT didn\u2019t send the access credentials. Sign in again.",
  tokenNoIdToken: "ChatGPT didn\u2019t send the information needed to verify your identity.",
  connectionChanged: "The selected connection changed. Refresh the account status before trying again.",
  connectionExists: "ChatGPT returned a connection already saved on this device. Check the account and try again.",
  connectionPlanMissing: "The new connection needs permission to use your ChatGPT plan. Your previous connection is unchanged.",
  connectionIncomplete: "The new connection could not be saved for later use. Your previous connection is unchanged.",
  unknownAccount: "No local account matches app ID {clientId}. Check the ID or sign in again.",
  clientIdMismatch: "This sign-in is for a different app. Start again from the plugin.",
  registrationIncomplete: "ChatGPT didn\u2019t return an app ID. Please try again.",
  registrationMalformed: "ChatGPT returned an invalid app ID. Try again.",
  identityMismatch: "Sign in with the ChatGPT account you selected.",
  refreshMismatch: "The renewed session belongs to a different account. Sign in again.",
  refreshNotReady: "ChatGPT can\u2019t renew your session yet. Try again shortly.",
  jwtSegmentNotObject: "Part of the sign-in information has an invalid format.",
  idTokenNotJwt: "ChatGPT returned invalid sign-in information.",
  jwksFetchFailed: "Couldn\u2019t get the keys to verify your identity (HTTP {status}). Check your connection.",
  jwksNoKeys: "ChatGPT returned no keys to verify your identity.",
  idTokenAlg: "Can\u2019t verify the signature. It uses {alg} and requires RS256.",
  idTokenNoKid: "The sign-in information doesn\u2019t specify a verification key.",
  idTokenUnknownKid: "Couldn\u2019t find verification key {kid}.",
  idTokenSignature: "Couldn\u2019t verify the signature on your sign-in information.",
  idTokenIssuer: "Sign-in information came from {issuer}. Expected {expected}.",
  idTokenAudience: "These sign-in details were issued for another app.",
  idTokenAzp: "The app ID on the authorization doesn\u2019t match this app.",
  idTokenExpired: "Your sign-in information expired. Sign in again.",
  idTokenNotYetValid: "Your sign-in information is not valid yet. Check your device\u2019s clock.",
  idTokenFuture: "The sign-in time is ahead of this device\u2019s clock. Check the date and time.",
  idTokenNonce: "This identity check belongs to a different sign-in attempt.",
  idTokenNoSubject: "ChatGPT didn\u2019t provide an account ID.",
  modelCatalogHttp: "Couldn\u2019t load the model list (HTTP {status}). Try again later.",
  modelCatalogNotObject: "ChatGPT returned an unreadable model list. Try again later.",
  modelCatalogNoRows: "ChatGPT didn\u2019t return a model list. Try again later.",
  catalogAccountChanged: "Your account changed. Refresh the model list again.",
  usageAccountChanged: "Your account changed, so usage for this reply wasn\u2019t saved.",
  usageWindowAccountChanged: "Your account changed, so the latest usage limits weren\u2019t saved.",
  configProviderEmpty: "Enter a provider name.",
  configAppNameEmpty: "Enter an app name.",
  configUnsupportedEffort: "Reasoning level \u201C{effort}\u201D isn\u2019t supported. Choose another level.",
  configModelEmpty: "Enter a model ID in modelOverrides.",
  configModelContext: "Set contextWindow for \u201C{model}\u201D to a whole number above 0.",
  configModelEffort: "Choose a supported reasoning level for \u201C{model}\u201D. \u201C{effort}\u201D isn\u2019t available.",
  configUnsupportedServiceTier: "Unknown response speed \u201C{tier}\u201D. Use default or priority.",
  configContextBudget: "Set the context limit to a whole number above 0.",
  configIncludeHiddenModels: "Set includeHiddenModels to true or false.",
  configIdleTimeout: "Set the response timeout in milliseconds to a whole number above 0.",
  configApiBaseInvalid: "Use a full API address on https://api.openai.com or a local address for testing.",
  configApiBaseCredentials: "Remove the username, password, query (?) and fragment (#) from the API address.",
  configApiBaseOrigin: "Can\u2019t send credentials to {origin}. Use {allowed} or a local test server.",
  configApiRequestOrigin: "Request blocked because the destination differs from the configured API address.",
  registrationRollbackFailed: "Couldn\u2019t change or restore the provider name. Save a valid name to reconnect.",
  unsupportedContent: "Message not sent. ChatGPT can\u2019t accept {kind} here ({where}).",
  providerReportedError: "ChatGPT couldn\u2019t complete your request.",
  providerRateLimited: "Too many requests. Wait a moment and try again.",
  providerHttp: "ChatGPT couldn\u2019t complete your request (HTTP {status}).",
  streamNoTerminal: "The connection closed before ChatGPT finished replying. Please try again.",
  contextExceeded: "This conversation is too long for the model. Shorten the message or start a new chat.",
  quotaExceeded: "This account has no usage left. Check your plan or balance.",
  callAborted: "Request cancelled."
};
var errorZh = {
  controlPlaneTimeout: "\u8FDE\u63A5 ChatGPT \u8D85\u65F6\u3002\u8BF7\u68C0\u67E5\u7F51\u7EDC\u540E\u91CD\u8BD5\u3002\u5DF2\u4FDD\u5B58\u7684\u8D26\u6237\u4FE1\u606F\u6CA1\u6709\u53D8\u5316\u3002",
  storeLocked: "\u8D26\u6237\u6587\u4EF6\u5DF2\u9501\u5B9A\u3002\u8BF7\u5148\u5173\u95ED\u6240\u6709 DSH \u548C SIWC \u8FDB\u7A0B\u3002\u786E\u8BA4\u5360\u7528\u6587\u4EF6\u7684\u8FDB\u7A0B\u5DF2\u9000\u51FA\u540E\uFF0C\u53EA\u5220\u9664\u8D26\u6237\u6587\u4EF6\u65C1\u5BF9\u5E94\u7684 .lock \u6587\u4EF6\uFF0C\u518D\u91CD\u8BD5\u3002\u8BF7\u52FF\u5220\u9664\u6216\u5206\u4EAB\u8D26\u6237\u6587\u4EF6\u3002",
  storePermissions: "\u5176\u4ED6\u7528\u6237\u53EF\u80FD\u6709\u6743\u8BBF\u95EE {path}\u3002\u6B64\u6587\u4EF6\u5305\u542B ChatGPT \u767B\u5F55\u51ED\u8BC1\uFF0C\u8BF7\u7528 `chmod 600` \u5C06\u6743\u9650\u6539\u4E3A\u4EC5\u6587\u4EF6\u6240\u6709\u8005\u53EF\u8BFB\u5199\u3002",
  storeFormat: "\u8D26\u6237\u6587\u4EF6 {path} \u5E94\u5305\u542B\u4E00\u4E2A JSON \u5BF9\u8C61\uFF0C\u8BF7\u68C0\u67E5\u6587\u4EF6\u5185\u5BB9\u6216\u8DEF\u5F84\u3002",
  planUsageLimitExceeded: "\u6B64\u5E94\u7528\u6216\u4F60\u7684 ChatGPT \u5957\u9910\u5DF2\u8FBE\u5230\u7528\u91CF\u4E0A\u9650\u3002\u8BF7\u524D\u5F80 {url} \u67E5\u770B\u4E24\u9879\u989D\u5EA6\u3002",
  planUsageUnavailable: "\u6682\u65F6\u65E0\u6CD5\u4F7F\u7528 ChatGPT \u5957\u9910\u3002\u8BF7\u524D\u5F80 {url} \u67E5\u770B\u5957\u9910\u72B6\u6001\u3002",
  planNotEntitled: "\u6B64\u8D26\u6237\u65E0\u6CD5\u5728\u5176\u4ED6\u5E94\u7528\u4E2D\u4F7F\u7528\u5957\u9910\u3002\u8BF7\u4F7F\u7528\u7B26\u5408\u6761\u4EF6\u7684 ChatGPT Plus \u6216 Pro \u8D26\u6237\u767B\u5F55\u3002",
  planNotGranted: "\u63D2\u4EF6\u8FD8\u6CA1\u6709\u4F7F\u7528 ChatGPT \u5957\u9910\u7684\u6743\u9650\u3002\u8BF7\u91CD\u65B0\u767B\u5F55\uFF0C\u5E76\u5141\u8BB8\u63D2\u4EF6\u4F7F\u7528\u5957\u9910\u3002",
  planRefused: "ChatGPT \u62D2\u7EDD\u4E86\u5957\u9910\u4F7F\u7528\u8BF7\u6C42\uFF08{code}\uFF09\u3002\u8BF7\u524D\u5F80 {url} \u67E5\u770B\u5957\u9910\u72B6\u6001\u548C\u6B64\u5E94\u7528\u7684\u7528\u91CF\u4E0A\u9650\u3002",
  planRefusedWithDetail: "ChatGPT \u62D2\u7EDD\u4E86\u5957\u9910\u4F7F\u7528\u8BF7\u6C42\uFF08{code}\uFF09\u3002\u8BF7\u524D\u5F80 {url} \u67E5\u770B\u5957\u9910\u72B6\u6001\u548C\u6B64\u5E94\u7528\u7684\u7528\u91CF\u4E0A\u9650\u3002\u8BE6\u7EC6\u4FE1\u606F\u4E3A {detail}",
  planRequestFailed: "\u672C\u6B21\u8BF7\u6C42\u65E0\u6CD5\u4F7F\u7528 ChatGPT \u5957\u9910\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  planTokenRefused: "ChatGPT \u672A\u63A5\u53D7\u5F53\u524D\u767B\u5F55\u51ED\u8BC1\u3002\u8BF7\u8FD0\u884C `dsh-chatgpt-siwc login` \u91CD\u65B0\u767B\u5F55\u3002",
  planNotGrantedForApp: "\u5DF2\u767B\u5F55\uFF0C\u5C1A\u672A\u6388\u6743\u4F7F\u7528\u5957\u9910\u3002\u8BF7\u5728 ChatGPT \u8BBE\u7F6E\u4E2D\u68C0\u67E5\u6B64\u5E94\u7528\u7684\u6743\u9650\u548C\u7528\u91CF\u4E0A\u9650\uFF0C\u7136\u540E\u91CD\u65B0\u767B\u5F55\u3002",
  notSignedIn: "\u8BF7\u5148\u767B\u5F55 ChatGPT\u3002\u53EF\u4EE5\u8FD0\u884C `dsh-chatgpt-siwc login` \u6216 `/chatgpt login`\u3002",
  signInMissing: "\u8BF7\u5728\u63D2\u4EF6\u8BBE\u7F6E\u4E2D\u767B\u5F55 ChatGPT\uFF0C\u6216\u8FD0\u884C `dsh-chatgpt-siwc login`\uFF0C\u7136\u540E\u91CD\u8BD5\u3002",
  sessionExpired: "ChatGPT \u767B\u5F55\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  noRefreshToken: "\u65E0\u6CD5\u81EA\u52A8\u7EED\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  loginInProgress: "\u8BF7\u5148\u5B8C\u6210\u6216\u53D6\u6D88\u5F53\u524D\u7684 ChatGPT \u767B\u5F55\uFF0C\u518D\u91CD\u8BD5\u3002",
  loginInProgressShort: "\u6B63\u5728\u767B\u5F55\uFF0C\u8BF7\u67E5\u770B\u6D4F\u89C8\u5668\u3002",
  loginCouldNotStart: "\u65E0\u6CD5\u6253\u5F00 ChatGPT \u767B\u5F55\u9875\u9762\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  signOutStillInProgress: "\u6B63\u5728\u9000\u51FA\u767B\u5F55\uFF0C\u8BF7\u7A0D\u540E\u518D\u767B\u5F55\u3002",
  signOutAlreadyInProgress: "\u6B63\u5728\u9000\u51FA ChatGPT\uFF0C\u8BF7\u7A0D\u5019\u3002",
  accountRequestFailed: "\u8D26\u6237\u64CD\u4F5C\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  signInFailedCode: "ChatGPT \u767B\u5F55\u5931\u8D25\uFF08{code}\uFF09\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  signInFailedHost: "\u5728\u8FD9\u53F0\u8BBE\u5907\u4E0A\u767B\u5F55 ChatGPT \u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  manualCallbackInvalid: "\u8BF7\u7C98\u8D34\u672C\u6B21\u6388\u6743\u540E\u6D4F\u89C8\u5668\u5730\u5740\u680F\u91CC\u7684\u5B8C\u6574\u7F51\u5740\uFF0C\u7F51\u5740\u5E94\u4EE5 http://127.0.0.1: \u5F00\u5934\u3002",
  manualCallbackFailed: "\u65E0\u6CD5\u7528\u8FD9\u4E2A\u7F51\u5740\u5B8C\u6210\u767B\u5F55\u3002\u8BF7\u68C0\u67E5\u7F51\u5740\u662F\u5426\u5B8C\u6574\uFF0C\u6216\u91CD\u65B0\u767B\u5F55\u3002",
  callbackStateMismatch: "\u8FD9\u4E2A\u94FE\u63A5\u4E0E\u672C\u6B21\u767B\u5F55\u4E0D\u5339\u914D\uFF0C\u63D2\u4EF6\u6CA1\u6709\u4F7F\u7528\u5176\u4E2D\u7684\u6388\u6743\u7801\u3002",
  authorizationFailed: "ChatGPT \u6388\u6743\u5931\u8D25\uFF08{error}\uFF09\u3002",
  callbackNoCode: "\u6CA1\u6709\u6536\u5230 ChatGPT \u7684\u6388\u6743\u7801\u3002",
  attemptAlreadyCompleted: "\u8FD9\u4E2A\u767B\u5F55\u94FE\u63A5\u5DF2\u5931\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  signInDeadline: "\u767B\u5F55\u8D85\u65F6\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  signInEnded: "\u672C\u6B21\u767B\u5F55\u5DF2\u4E2D\u65AD\u3002",
  callbackTimeout: "\u7B49\u5F85\u6388\u6743\u8D85\u65F6\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  signInAborted: "\u5DF2\u53D6\u6D88\u767B\u5F55\u3002",
  listenerNoPort: "\u65E0\u6CD5\u6253\u5F00\u672C\u5730\u767B\u5F55\u7AEF\u53E3\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  tokenRefused: "ChatGPT \u62D2\u7EDD\u4E86\u8BBF\u95EE\u8BF7\u6C42\uFF08{detail}\uFF09\u3002",
  tokenHttpError: "OpenAI \u62D2\u7EDD\u4E86\u4EE4\u724C\u8BF7\u6C42\uFF08HTTP {status}\uFF09\u3002",
  tokenRequestDenied: "OpenAI \u62D2\u7EDD\u4E86\u4EE4\u724C\u8BF7\u6C42\uFF08HTTP {status}\uFF0C{code}\uFF09\u3002",
  tokenRegionUnsupported: "OpenAI \u56E0\u56FD\u5BB6\u6216\u5730\u533A\u4E0D\u53D7\u652F\u6301\u800C\u62D2\u7EDD\u4E86\u8BF7\u6C42\uFF08HTTP {status}\uFF0C{code}\uFF09\u3002\u8BF7\u786E\u8BA4\u8FD0\u884C DSH \u7684\u8BBE\u5907\u6240\u5728\u5730\u533A\u662F\u5426\u53D7\u652F\u6301\u3002",
  tokenGrantInvalid: "\u6388\u6743\u5DF2\u8FC7\u671F\u6216\u65E0\u6548\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\uFF08HTTP {status}\uFF0C{code}\uFF09\u3002",
  tokenNoAccessToken: "\u6CA1\u6709\u6536\u5230 ChatGPT \u7684\u8BBF\u95EE\u51ED\u8BC1\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  tokenNoIdToken: "ChatGPT \u6CA1\u6709\u8FD4\u56DE\u9A8C\u8BC1\u8EAB\u4EFD\u6240\u9700\u7684\u4FE1\u606F\u3002",
  connectionChanged: "\u5F53\u524D\u8FDE\u63A5\u5DF2\u53D8\u66F4\uFF0C\u8BF7\u5148\u5237\u65B0\u8D26\u6237\u72B6\u6001\u518D\u91CD\u8BD5\u3002",
  connectionExists: "ChatGPT \u8FD4\u56DE\u4E86\u672C\u673A\u5DF2\u6709\u7684\u8FDE\u63A5\u3002\u8BF7\u6838\u5BF9\u767B\u5F55\u7684\u8D26\u53F7\u540E\u91CD\u8BD5\u3002",
  connectionPlanMissing: "\u65B0\u8FDE\u63A5\u672A\u83B7\u5957\u9910\u4F7F\u7528\u6743\u9650\u3002\u8BF7\u5728\u6388\u6743\u65F6\u5141\u8BB8\u4F7F\u7528\u5957\u9910\u3002\u539F\u8FDE\u63A5\u4FDD\u6301\u4E0D\u53D8\u3002",
  connectionIncomplete: "\u65B0\u8FDE\u63A5\u7F3A\u5C11\u81EA\u52A8\u7EED\u671F\u6240\u9700\u7684\u767B\u5F55\u51ED\u8BC1\u3002\u539F\u8FDE\u63A5\u4FDD\u6301\u4E0D\u53D8\u3002",
  unknownAccount: "\u672C\u673A\u6CA1\u6709\u4E0E\u5E94\u7528 ID {clientId} \u5BF9\u5E94\u7684\u8D26\u6237\u3002\u8BF7\u68C0\u67E5 ID \u6216\u91CD\u65B0\u767B\u5F55\u3002",
  clientIdMismatch: "\u672C\u6B21\u6388\u6743\u5BF9\u5E94\u7684\u662F\u53E6\u4E00\u4E2A\u5E94\u7528\u3002\u8BF7\u4ECE\u63D2\u4EF6\u9875\u9762\u91CD\u65B0\u767B\u5F55\u3002",
  registrationIncomplete: "\u672A\u6536\u5230 ChatGPT \u5206\u914D\u7684\u5E94\u7528 ID\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  registrationMalformed: "ChatGPT \u8FD4\u56DE\u7684\u5E94\u7528 ID \u65E0\u6548\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  identityMismatch: "\u767B\u5F55\u7684 ChatGPT \u8D26\u6237\u4E0E\u6240\u9009\u8D26\u6237\u4E0D\u540C\uFF0C\u8BF7\u4F7F\u7528\u6240\u9009\u8D26\u6237\u91CD\u65B0\u767B\u5F55\u3002",
  refreshMismatch: "\u81EA\u52A8\u7EED\u671F\u65F6\u8D26\u6237\u4E0D\u5339\u914D\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  refreshNotReady: "ChatGPT \u6682\u65F6\u65E0\u6CD5\u4E3A\u767B\u5F55\u7EED\u671F\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  jwtSegmentNotObject: "\u90E8\u5206\u767B\u5F55\u4FE1\u606F\u683C\u5F0F\u6709\u8BEF\uFF0C\u65E0\u6CD5\u9A8C\u8BC1\u8EAB\u4EFD\u3002",
  idTokenNotJwt: "ChatGPT \u8FD4\u56DE\u7684\u8EAB\u4EFD\u51ED\u8BC1\u683C\u5F0F\u6709\u8BEF\u3002",
  jwksFetchFailed: "\u65E0\u6CD5\u83B7\u53D6\u9A8C\u8BC1\u8EAB\u4EFD\u6240\u9700\u7684\u5BC6\u94A5\uFF08HTTP {status}\uFF09\uFF0C\u8BF7\u68C0\u67E5\u7F51\u7EDC\u3002",
  jwksNoKeys: "ChatGPT \u6CA1\u6709\u8FD4\u56DE\u9A8C\u8BC1\u8EAB\u4EFD\u6240\u9700\u7684\u5BC6\u94A5\u3002",
  idTokenAlg: "\u65E0\u6CD5\u9A8C\u8BC1\u8EAB\u4EFD\u7B7E\u540D\u3002\u6536\u5230\u7684\u7B7E\u540D\u7B97\u6CD5\u4E3A {alg}\uFF0C\u9700\u8981 RS256\u3002",
  idTokenNoKid: "\u767B\u5F55\u4FE1\u606F\u7F3A\u5C11\u9A8C\u8BC1\u5BC6\u94A5\u7684\u7F16\u53F7\u3002",
  idTokenUnknownKid: "\u627E\u4E0D\u5230\u7F16\u53F7\u4E3A {kid} \u7684\u9A8C\u8BC1\u5BC6\u94A5\u3002",
  idTokenSignature: "\u767B\u5F55\u4FE1\u606F\u7684\u7B7E\u540D\u9A8C\u8BC1\u5931\u8D25\u3002",
  idTokenIssuer: "\u767B\u5F55\u4FE1\u606F\u6765\u81EA {issuer}\uFF0C\u5E94\u7531 {expected} \u7B7E\u53D1\u3002",
  idTokenAudience: "\u8FD9\u4EFD\u767B\u5F55\u51ED\u8BC1\u662F\u4E3A\u5176\u4ED6\u5E94\u7528\u7B7E\u53D1\u7684\u3002",
  idTokenAzp: "\u6388\u6743\u4FE1\u606F\u4E2D\u7684\u5E94\u7528 ID \u4E0E\u672C\u5E94\u7528\u4E0D\u7B26\u3002",
  idTokenExpired: "\u767B\u5F55\u51ED\u8BC1\u5DF2\u8FC7\u671F\uFF0C\u8BF7\u91CD\u65B0\u767B\u5F55\u3002",
  idTokenNotYetValid: "\u767B\u5F55\u51ED\u8BC1\u5C1A\u672A\u751F\u6548\uFF0C\u8BF7\u68C0\u67E5\u8BBE\u5907\u65F6\u95F4\u3002",
  idTokenFuture: "\u767B\u5F55\u51ED\u8BC1\u7684\u7B7E\u53D1\u65F6\u95F4\u665A\u4E8E\u672C\u673A\u65F6\u95F4\uFF0C\u8BF7\u68C0\u67E5\u8BBE\u5907\u7684\u65E5\u671F\u548C\u65F6\u95F4\u3002",
  idTokenNonce: "\u8EAB\u4EFD\u9A8C\u8BC1\u4FE1\u606F\u4E0E\u672C\u6B21\u767B\u5F55\u4E0D\u5339\u914D\u3002",
  idTokenNoSubject: "ChatGPT \u6CA1\u6709\u63D0\u4F9B\u8D26\u6237 ID\u3002",
  modelCatalogHttp: "\u65E0\u6CD5\u83B7\u53D6\u6A21\u578B\u5217\u8868\uFF08HTTP {status}\uFF09\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  modelCatalogNotObject: "\u65E0\u6CD5\u8BFB\u53D6 ChatGPT \u8FD4\u56DE\u7684\u6A21\u578B\u5217\u8868\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  modelCatalogNoRows: "ChatGPT \u6CA1\u6709\u8FD4\u56DE\u6A21\u578B\u5217\u8868\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  catalogAccountChanged: "\u8D26\u6237\u5DF2\u5207\u6362\uFF0C\u8BF7\u518D\u6B21\u5237\u65B0\u6A21\u578B\u5217\u8868\u3002",
  usageAccountChanged: "\u8D26\u6237\u5DF2\u5207\u6362\uFF0C\u672C\u6B21\u56DE\u590D\u7684\u7528\u91CF\u672A\u4FDD\u5B58\u3002",
  usageWindowAccountChanged: "\u8D26\u6237\u5DF2\u5207\u6362\uFF0C\u6700\u65B0\u7684\u5957\u9910\u7528\u91CF\u4FE1\u606F\u672A\u4FDD\u5B58\u3002",
  configProviderEmpty: "\u8BF7\u586B\u5199\u6A21\u578B\u670D\u52A1\u540D\u79F0\u3002",
  configAppNameEmpty: "\u8BF7\u586B\u5199\u5E94\u7528\u540D\u79F0\u3002",
  configUnsupportedEffort: "\u4E0D\u652F\u6301\u201C{effort}\u201D\u63A8\u7406\u5F3A\u5EA6\uFF0C\u8BF7\u9009\u62E9\u5176\u4ED6\u5F3A\u5EA6\u3002",
  configModelEmpty: "\u8BF7\u5728 modelOverrides \u4E2D\u586B\u5199\u6A21\u578B ID\u3002",
  configModelContext: "\u8BF7\u628A\u201C{model}\u201D\u7684 contextWindow \u8BBE\u4E3A\u5927\u4E8E 0 \u7684\u6574\u6570\u3002",
  configModelEffort: "\u201C{model}\u201D\u7684\u63A8\u7406\u5F3A\u5EA6\u201C{effort}\u201D\u65E0\u6548\uFF0C\u8BF7\u6362\u4E00\u4E2A\u652F\u6301\u7684\u5F3A\u5EA6\u3002",
  configUnsupportedServiceTier: "\u4E0D\u652F\u6301\u56DE\u590D\u901F\u5EA6\u201C{tier}\u201D\u3002\u8BF7\u9009\u62E9\u6807\u51C6\uFF08default\uFF09\u6216\u5FEB\u901F\uFF08priority\uFF09\u3002",
  configContextBudget: "\u4E0A\u4E0B\u6587\u957F\u5EA6\u4E0A\u9650\u5FC5\u987B\u662F\u5927\u4E8E 0 \u7684\u6574\u6570\u3002",
  configIncludeHiddenModels: "\u8BF7\u5C06 includeHiddenModels \u8BBE\u4E3A true \u6216 false\u3002",
  configIdleTimeout: "\u8BF7\u7528\u5927\u4E8E 0 \u7684\u6574\u6570\u8BBE\u7F6E\u56DE\u590D\u8D85\u65F6\u65F6\u95F4\uFF0C\u5355\u4F4D\u4E3A\u6BEB\u79D2\u3002",
  configApiBaseInvalid: "\u8BF7\u586B\u5199 https://api.openai.com \u4E0B\u7684\u5B8C\u6574 API \u5730\u5740\u3002\u672C\u5730\u6D4B\u8BD5\u53EF\u7528\u672C\u673A\u5730\u5740\u3002",
  configApiBaseCredentials: "\u8BF7\u4ECE API \u5730\u5740\u4E2D\u53BB\u6389\u7528\u6237\u540D\u3001\u5BC6\u7801\u3001\u67E5\u8BE2\u53C2\u6570\uFF08?\uFF09\u548C\u7247\u6BB5\uFF08#\uFF09\u3002",
  configApiBaseOrigin: "\u65E0\u6CD5\u5C06\u51ED\u8BC1\u53D1\u9001\u5230 {origin}\u3002\u8BF7\u4F7F\u7528 {allowed} \u6216\u672C\u673A\u6D4B\u8BD5\u5730\u5740\u3002",
  configApiRequestOrigin: "\u8BF7\u6C42\u76EE\u6807\u4E0E\u8BBE\u7F6E\u7684 API \u5730\u5740\u4E0D\u7B26\uFF0C\u5DF2\u963B\u6B62\u53D1\u9001\u3002",
  registrationRollbackFailed: "\u6A21\u578B\u670D\u52A1\u66F4\u540D\u5931\u8D25\uFF0C\u539F\u540D\u79F0\u4E5F\u65E0\u6CD5\u6062\u590D\u3002\u8BF7\u586B\u5199\u6709\u6548\u7684\u670D\u52A1\u540D\u79F0\u5E76\u4FDD\u5B58\u3002",
  unsupportedContent: "\u6D88\u606F\u672A\u53D1\u9001\u3002ChatGPT \u4E0D\u652F\u6301\u5728\u6B64\u5904\uFF08{where}\uFF09\u4F7F\u7528 {kind} \u7C7B\u578B\u7684\u5185\u5BB9\u3002",
  providerReportedError: "ChatGPT \u672A\u80FD\u5B8C\u6210\u8BF7\u6C42\u3002",
  providerRateLimited: "\u8BF7\u6C42\u8FC7\u4E8E\u9891\u7E41\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002",
  providerHttp: "ChatGPT \u8BF7\u6C42\u5931\u8D25\uFF08HTTP {status}\uFF09\u3002",
  streamNoTerminal: "\u8FDE\u63A5\u4E2D\u65AD\uFF0CChatGPT \u8FD8\u6CA1\u56DE\u590D\u5B8C\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  contextExceeded: "\u5BF9\u8BDD\u8D85\u51FA\u6A21\u578B\u7684\u957F\u5EA6\u4E0A\u9650\u3002\u8BF7\u7F29\u77ED\u6D88\u606F\u6216\u65B0\u5EFA\u5BF9\u8BDD\u3002",
  quotaExceeded: "\u5F53\u524D\u8D26\u6237\u7684\u989D\u5EA6\u5DF2\u7528\u5B8C\uFF0C\u8BF7\u68C0\u67E5\u5957\u9910\u6216\u4F59\u989D\u3002",
  callAborted: "\u5DF2\u53D6\u6D88\u8BF7\u6C42\u3002"
};
var diagnosticEn = {
  controlPlaneTimeout: "ChatGPT connection timed out. Check your network and retry; the saved account was not changed.",
  storeLocked: "The account store is busy or has an orphan writer lock. Stop every DSH and SIWC process, confirm the lock owner is no longer running, then remove only the adjacent .lock file and retry. Never delete or share the account file.",
  storePermissions: "dsh-chatgpt-siwc: credential store {path} is readable by other users; run `chmod 600` on it (it holds your ChatGPT OAuth tokens)",
  storeFormat: "dsh-chatgpt-siwc: credential store at {path} is not a JSON object",
  planTokenRefused: "the ChatGPT plan token was refused. Run `dsh-chatgpt-siwc login` to sign in again.",
  planNotGrantedForApp: "this ChatGPT account is signed in, but plan usage was not granted for this app. Check the app's plan access and per-app cap in ChatGPT settings (Manage usage), then sign in again.",
  // Sign-in state.
  notSignedIn: "Not signed in with ChatGPT. Run `dsh-chatgpt-siwc login` or `/chatgpt login` first.",
  signInMissing: "ChatGPT sign-in is missing or no longer valid. Run `dsh-chatgpt-siwc login` (or sign in from the harness settings) and try again.",
  sessionExpired: "ChatGPT session expired or was disconnected. Sign in again.",
  noRefreshToken: "no refresh token stored; sign in again",
  loginInProgress: "a ChatGPT sign-in is already in progress",
  loginCouldNotStart: "ChatGPT sign-in could not start",
  signOutStillInProgress: "ChatGPT sign-out is still in progress",
  signOutAlreadyInProgress: "ChatGPT sign-out is already in progress",
  // Loopback callback.
  callbackStateMismatch: "Sign-in callback state did not match this attempt. Nothing was exchanged.",
  authorizationFailed: "Authorization failed: {error}",
  callbackNoCode: "Authorization callback carried no code.",
  attemptAlreadyCompleted: "This sign-in attempt already completed. Start the sign-in again for a new one.",
  signInDeadline: "The sign-in did not complete in time. Run the sign-in again.",
  signInEnded: "The sign-in attempt ended. Run the sign-in again to retry.",
  callbackTimeout: "sign-in callback did not arrive in time",
  signInAborted: "sign-in aborted",
  listenerNoPort: "loopback listener has no port",
  // Token exchange and registration.
  tokenRefused: "token endpoint refused the request: {detail}",
  tokenNoAccessToken: "token endpoint returned no access token",
  tokenNoIdToken: "token response carried no ID token; identity cannot be validated",
  unknownAccount: "no registration for client id {clientId}",
  clientIdMismatch: "callback returned a different client id than the selected account",
  registrationIncomplete: "registration callback returned no issued client id",
  identityMismatch: "signed-in identity does not match the selected account",
  // ID-token verification.
  jwtSegmentNotObject: "JWT segment is not a JSON object",
  idTokenNotJwt: "ID token is not a JWT",
  jwksFetchFailed: "JWKS fetch failed (HTTP {status})",
  jwksNoKeys: "JWKS document has no keys",
  idTokenAlg: "ID token alg is {alg}, expected RS256",
  idTokenNoKid: "ID token has no kid",
  idTokenUnknownKid: "no JWKS key for kid {kid}",
  idTokenSignature: "ID token signature does not verify",
  idTokenIssuer: "ID token issuer {issuer} is not {expected}",
  idTokenAudience: "ID token audience does not match the issued client id",
  idTokenAzp: "ID token azp does not match the issued client id",
  idTokenExpired: "ID token is expired",
  idTokenNotYetValid: "ID token is not yet valid",
  idTokenNonce: "ID token nonce does not match this sign-in attempt",
  idTokenNoSubject: "ID token has no subject",
  // Model catalog.
  modelCatalogHttp: "model catalog request failed (HTTP {status})",
  modelCatalogNotObject: "model catalog response is not an object",
  modelCatalogNoRows: "model catalog response contains neither models nor data",
  // Configuration.
  configProviderEmpty: "provider route name must not be empty",
  configAppNameEmpty: "app name must not be empty",
  configUnsupportedEffort: 'unsupported reasoning effort "{effort}"',
  configUnsupportedServiceTier: 'unsupported service tier "{tier}"',
  configContextBudget: "context budget must be a positive integer",
  configIncludeHiddenModels: "includeHiddenModels must be a boolean",
  configIdleTimeout: "stream idle timeout must be a positive integer in milliseconds",
  configApiBaseInvalid: "API base URL must be an absolute URL on https://api.openai.com (or a loopback host for local testing)",
  configApiBaseCredentials: "API base URL must not carry credentials, a query, or a fragment",
  configApiBaseOrigin: "API base URL origin {origin} is not allowed; the ChatGPT plan token is only sent to {allowed} (or a loopback host for local testing)",
  configApiRequestOrigin: "API request URL left the configured API origin",
  registrationRollbackFailed: "provider rename and rollback failed; the inconsistent route was removed. Save a valid provider route to restore it.",
  // Provider / stream.
  unsupportedContent: "ChatGPT plan route does not accept {kind} input ({where}); the request was not sent.",
  providerReportedError: "the provider reported an error",
  providerRateLimited: "rate limited by the provider",
  providerHttp: "the provider answered HTTP {status}",
  streamNoTerminal: "the Responses stream ended without a terminal event",
  callAborted: "the call was aborted",
  signInFailedCode: "{code}: ChatGPT sign-in could not be completed. Try again.",
  signInFailedHost: "ChatGPT sign-in could not be completed on this host. Try again.",
  registrationMalformed: "registration callback returned a malformed client id",
  refreshMismatch: "refreshed identity does not match the selected account",
  refreshNotReady: "ChatGPT is not ready to renew this connection yet. Try again shortly.",
  idTokenFuture: "ID token was issued in the future; check this computer's clock",
  configModelEmpty: "model override id must not be empty",
  configModelContext: 'model override contextWindow for "{model}" must be a positive integer',
  configModelEffort: 'unsupported reasoning effort "{effort}" in model override for "{model}"'
};
var matcher = compileMatcher(errorEn);
var diagnostics = compileMatcher(diagnosticEn);
function matchErrorMessage(text) {
  return matcher.match(text) ?? diagnostics.match(text);
}

// src/client/locales.ts
function errorLocaleKey(key) {
  return `err${key.charAt(0).toUpperCase()}${key.slice(1)}`;
}
function prefixErrors(dictionary) {
  const out = {};
  for (const key of Object.keys(dictionary)) out[errorLocaleKey(key)] = dictionary[key];
  return out;
}
var cardEn = {
  title: "Sign in with ChatGPT",
  summary: "Sign in and allow plan access to use ChatGPT models in DeepSeek Harness.",
  unavailable: "DSH can\u2019t show the settings for this plugin.",
  readOnly: "These settings are read-only here. Edit your DSH profile to change them.",
  save: "Save settings",
  saveAll: "Save all settings",
  saved: "Settings saved",
  unsaved: "Unsaved changes",
  fixSettings: "Correct the highlighted settings before saving.",
  invalidWindows: "Check the context window in the model list for: {models}.",
  clearInvalidWindows: "Clear invalid windows",
  saving: "Saving\u2026",
  saveFailed: "Couldn\u2019t save settings. Your edits are still here. Try saving again.",
  overridden: "Custom",
  reset: "Reset",
  invalidText: "Check this value or reset the field.",
  providerLabel: "Provider name",
  providerHint: "DSH uses this name to find the plugin. Keep the default unless your configuration uses a different name.",
  agentNameHintLabel: "App name",
  agentNameHintHint: "ChatGPT suggests this name for new connections. Changing it won\u2019t rename an existing connection.",
  effortLabel: "Default reasoning effort",
  effortHint: "Choose how much the model thinks before replying. A setting in the chat takes priority. Levels vary by model.",
  effortDefault: "Model default",
  effortNone: "None",
  effortMinimal: "Minimal",
  effortLow: "Low",
  effortMedium: "Medium",
  effortHigh: "High",
  effortXHigh: "Extra high",
  effortMax: "Max",
  effortUltra: "Ultra",
  placementLabel: "System prompt placement",
  placementHint: "Auto puts reusable prompts in the first developer message on GPT-6.2 and later for prompt caching. Changing placement can cause a cache miss.",
  placementAuto: "Automatic",
  placementInstructions: "Top-level instructions",
  placementDeveloper: "First developer message",
  serviceTierLabel: "Response speed",
  serviceTierHint: "Fast mode may use up your plan allowance sooner. Only some models support it, and faster replies aren\u2019t guaranteed.",
  serviceTierDefault: "Use DSH settings",
  serviceTierOptionDefault: "Standard",
  serviceTierOptionPriority: "Fast",
  contextBudgetLabel: "Global context window (tokens)",
  contextBudgetHint: "Leave blank to use each model\u2019s default. A window set in the model list takes priority. Values above a model\u2019s maximum are capped.",
  invalidContextBudget: "Enter a positive whole number using digits only (e.g. 272000), or leave blank.",
  includeHiddenModelsLabel: "Show hidden chat models",
  includeHiddenModelsHint: "Adds hidden chat models to the picker. To show utility models too, list them in the settings below.",
  modelOverridesLabel: "Settings by model (JSON)",
  modelOverridesHint: 'Context windows sync with the model list below. You can also supply missing reasoning levels. Leave blank to clear all model settings. Example: {"MODEL_ID": {"contextWindow": 32000, "efforts": ["low", "high"]}}',
  invalidModelOverrides: "Check the JSON for each model ID. Use a positive whole number for contextWindow and a list of supported levels for efforts.",
  apiBaseUrlLabel: "API address",
  apiBaseUrlHint: "Leave blank for https://api.openai.com/v1. For local tests, use only a server you trust.",
  storePathLabel: "Account file path",
  storePathHint: "Keep this file private. Leave blank to save sign-in details in the DSH home folder.",
  signInTitle: "What happens the first time I sign in?",
  signInBody: "ChatGPT creates a connection for DSH. If you\u2019re asked to name the app, choose a name you\u2019ll recognize in ChatGPT settings, such as \u201CDSH on my laptop\u201D. You can use your existing ChatGPT account.",
  manageUsage: "Manage plan usage",
  localBurn: "{requests} requests \xB7 {input} uncached input tokens \xB7 {cached} cached input tokens \xB7 {output} output tokens.",
  cacheHitRate: "Cache hit rate {pct}%.",
  localBurnNote: "These totals cover this plugin on this device. Check ChatGPT for your remaining allowance.",
  catalogTitle: "Model list",
  catalogUpdatedAt: "Updated {time}",
  refreshCatalog: "Refresh models",
  catalogEmpty: "Select \u201CRefresh models\u201D to load the models for this account.",
  catalogColModel: "Model",
  catalogColWindow: "Window (tokens)",
  catalogColContext: "Default",
  catalogColMaxContext: "Maximum",
  catalogJump: "Edit individual models",
  catalogContextHint: "Leave blank to inherit the global window or, if unset, the model default. Inherited values appear in gray. If no maximum is listed, the default is the limit. Select \u201CSave all settings\u201D when done.",
  catalogWindowLabel: "Context window for {model} (tokens)",
  catalogResetWindow: "Reset the context window for {model}",
  catalogCapped: "Limited to {tokens}",
  catalogGlobalCapped: "Global value limited to {tokens}",
  catalogInherited: "Global setting",
  catalogFixJson: "Fix the model settings JSON before editing windows here.",
  catalogColEfforts: "Reasoning effort",
  catalogColTier: "Features",
  catalogFastBadge: "Supports Fast",
  catalogHiddenBadge: "Hidden",
  usageWindowTitle: "Last reported usage and limits",
  usageWindowCaptured: "As of {time}",
  usageWindowPrimary: "Primary limit",
  usageWindowSecondary: "Secondary limit",
  usageWindowUsed: "{pct}% used",
  usageWindowMinutes: "{minutes} min period",
  usageWindowReset: "{seconds} s until reset when recorded",
  manualSignInTitle: "Using another device or still waiting?",
  manualSignInBody: "Open the sign-in link in your browser. After approval, copy the full address back here and select \u201CComplete sign-in\u201D. If the link expires, start again with a new link.",
  signInUrlLabel: "Sign-in link",
  copySignInUrl: "Copy sign-in link",
  copiedSignInUrl: "Copied",
  copySignInUrlFailed: "Select the link and copy it manually.",
  manualCallbackLabel: "Address after approval",
  manualCallbackPlaceholder: "http://127.0.0.1:1455/auth/callback?code=\u2026&state=\u2026",
  manualCallbackHint: "Use the full address starting with http://127.0.0.1: even if the page won\u2019t load. Keep it private.",
  completeSignIn: "Complete sign-in",
  signInFailed: "Sign-in failed. Please try again.",
  failedAt: "Sign-in stopped at \u201C{stage}\u201D",
  stageListening: "Start local sign-in",
  stageAuthorize: "Wait for ChatGPT approval",
  stageCallback: "Receive approval",
  stageRegistered: "Create connection",
  stageExchange: "Get access to ChatGPT",
  stageVerify: "Verify identity",
  stageSave: "Save account",
  stageRevoking: "End the previous session",
  stageDone: "Finish sign-in",
  accountTitle: "ChatGPT account",
  accountDescription: "Sign in to ChatGPT in your browser and allow DSH to use your plan. The device running DSH saves your sign-in details. Chats count toward your plan limits.",
  connected: "Signed in",
  disconnected: "Signed out",
  registrationOnly: "Sign-in incomplete",
  registrationHint: "ChatGPT created the connection, but DSH hasn\u2019t finished signing in. Resolve any errors, then select \u201CContinue sign-in\u201D to use the same connection.",
  resumeSignIn: "Continue sign-in",
  recoveryHint: "If sign-in keeps failing, check that the device running DSH can reach OpenAI. If the problem persists, try a new connection.",
  regionHint: "Creating a new connection won\u2019t change regional availability.",
  managementHint: "Can\u2019t find usage controls or Disconnect in ChatGPT? Check your account and workspace, then sign in again. If the controls are still missing, try a new connection.",
  newConnection: "Create new connection",
  newConnectionTitle: "Create a new connection in ChatGPT?",
  newConnectionBody: "Approve plan access in your browser. DSH switches only after the new connection works. Cancelling or a failed sign-in keeps your current connection.",
  newConnectionSession: "After switching, DSH clears the old credentials on this device and asks OpenAI to end the old session. The previous entry may still appear in ChatGPT.",
  newConnectionConfirm: "Continue in browser",
  newConnectionCancel: "Cancel",
  newConnectionReady: "DSH is using the new connection.",
  previousSessionRevoked: "DSH is using the new connection. OpenAI confirmed the previous session ended.",
  previousSessionUnconfirmed: "DSH switched connections and cleared the old credentials. OpenAI hasn\u2019t confirmed that the previous session ended. Check your login connections in ChatGPT settings.",
  newConnectionWaiting: "In your browser, give the new connection a recognizable name and allow plan access.",
  finalizingSignIn: "Finishing sign-in on the device running DSH\u2026",
  endingPreviousSession: "New connection active. Asking OpenAI to end the previous session\u2026",
  loading: "Checking account\u2026",
  planReady: "Plan access granted",
  planMissing: "Plan access needed. Select \u201CSign in again\u201D and allow this app to use your plan.",
  waitingForSignIn: "Finish signing in and approve plan access in your browser.",
  openSignIn: "Open sign-in page",
  cancelSignIn: "Cancel sign-in",
  refresh: "Refresh status",
  working: "Working\u2026",
  signIn: "Sign in with ChatGPT",
  reauthorize: "Sign in again",
  signOut: "Sign out",
  signOutConfirmTitle: "Sign out of this plugin?",
  signOutConfirmBody: "The plugin will clear your local sign-in and ask OpenAI to end this session. You\u2019ll need to sign in again to use your plan.",
  signOutRevoked: "Signed out on this device. OpenAI confirmed that the session ended.",
  signOutUnconfirmed: "Signed out on this device. OpenAI hasn\u2019t confirmed that the session ended. Check the connection in ChatGPT settings.",
  keepConnected: "Stay signed in",
  tokenRefreshes: "Current access token expires"
};
var cardZh = {
  title: "\u4F7F\u7528 ChatGPT \u767B\u5F55",
  summary: "\u767B\u5F55\u5E76\u5141\u8BB8\u4F7F\u7528\u5957\u9910\u540E\uFF0C\u5C31\u80FD\u5728 DeepSeek Harness \u91CC\u9009\u62E9 ChatGPT \u6A21\u578B\u3002",
  unavailable: "\u5F53\u524D DSH \u65E0\u6CD5\u663E\u793A\u63D2\u4EF6\u8BBE\u7F6E\u3002",
  readOnly: "\u8FD9\u91CC\u7684\u8BBE\u7F6E\u53EA\u80FD\u67E5\u770B\u3002\u8BF7\u5728 DSH \u914D\u7F6E\u6587\u4EF6\u4E2D\u4FEE\u6539\u3002",
  save: "\u4FDD\u5B58\u8BBE\u7F6E",
  saveAll: "\u4FDD\u5B58\u6240\u6709\u8BBE\u7F6E",
  saved: "\u8BBE\u7F6E\u5DF2\u4FDD\u5B58",
  unsaved: "\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539",
  fixSettings: "\u8BF7\u5148\u4FEE\u6B63\u6807\u51FA\u7684\u8BBE\u7F6E\u518D\u4FDD\u5B58\u3002",
  invalidWindows: "\u8BF7\u68C0\u67E5\u6A21\u578B\u5217\u8868\u4E2D\u8FD9\u4E9B\u6A21\u578B\u7684\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF1A{models}\u3002",
  clearInvalidWindows: "\u6E05\u7A7A\u65E0\u6548\u7A97\u53E3\u503C",
  saving: "\u6B63\u5728\u4FDD\u5B58\u2026",
  saveFailed: "\u4FDD\u5B58\u5931\u8D25\u3002\u5DF2\u4FDD\u7559\u4F60\u5728\u672C\u9875\u7684\u4FEE\u6539\uFF0C\u8BF7\u91CD\u65B0\u4FDD\u5B58\u3002",
  overridden: "\u5DF2\u81EA\u5B9A\u4E49",
  reset: "\u91CD\u7F6E",
  invalidText: "\u8BF7\u68C0\u67E5\u586B\u5199\u7684\u5185\u5BB9\uFF0C\u6216\u70B9\u51FB\u201C\u91CD\u7F6E\u201D\u3002",
  providerLabel: "\u6A21\u578B\u670D\u52A1\u540D\u79F0",
  providerHint: "DSH \u901A\u8FC7\u8FD9\u4E2A\u540D\u79F0\u627E\u5230\u63D2\u4EF6\u3002\u4E00\u822C\u4FDD\u7559\u9ED8\u8BA4\u503C\u5373\u53EF\u3002",
  agentNameHintLabel: "\u5E94\u7528\u540D\u79F0",
  agentNameHintHint: "\u65B0\u5EFA\u8FDE\u63A5\u65F6\uFF0CChatGPT \u4F1A\u5EFA\u8BAE\u4F7F\u7528\u8FD9\u4E2A\u540D\u79F0\u3002\u4FEE\u6539\u8FD9\u91CC\u7684\u540D\u79F0\u4E0D\u4F1A\u7ED9\u5DF2\u6709\u8FDE\u63A5\u6539\u540D\u3002",
  effortLabel: "\u9ED8\u8BA4\u63A8\u7406\u5F3A\u5EA6",
  effortHint: "\u63A7\u5236\u6A21\u578B\u56DE\u7B54\u524D\u7684\u601D\u8003\u7A0B\u5EA6\u3002\u53EF\u9009\u5F3A\u5EA6\u56E0\u6A21\u578B\u800C\u5F02\uFF0C\u5BF9\u8BDD\u4E2D\u5355\u72EC\u9009\u62E9\u7684\u5F3A\u5EA6\u4F18\u5148\u3002",
  effortDefault: "\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u503C",
  effortNone: "\u5173\u95ED\u63A8\u7406",
  effortMinimal: "\u6700\u4F4E",
  effortLow: "\u4F4E",
  effortMedium: "\u4E2D",
  effortHigh: "\u9AD8",
  effortXHigh: "\u7279\u9AD8",
  effortMax: "\u6700\u5927",
  effortUltra: "\u6781\u9AD8\uFF08Ultra\uFF09",
  placementLabel: "\u7CFB\u7EDF\u63D0\u793A\u4F4D\u7F6E",
  placementHint: "\u81EA\u52A8\u6A21\u5F0F\u4F1A\u5728 GPT-6.2 \u53CA\u4E4B\u540E\u7684\u6A21\u578B\u4E0A\u628A\u53EF\u590D\u7528\u7684\u7CFB\u7EDF\u63D0\u793A\u653E\u5165\u9996\u6761\u5F00\u53D1\u8005\u6D88\u606F\uFF0C\u4EE5\u4FBF\u7F13\u5B58\u3002\u5207\u6362\u4F4D\u7F6E\u53EF\u80FD\u5BFC\u81F4\u4E00\u6B21\u7F13\u5B58\u672A\u547D\u4E2D\u3002",
  placementAuto: "\u81EA\u52A8",
  placementInstructions: "\u9876\u5C42\u6307\u4EE4\uFF08instructions\uFF09",
  placementDeveloper: "\u9996\u6761\u5F00\u53D1\u8005\u6D88\u606F\uFF08developer\uFF09",
  serviceTierLabel: "\u56DE\u590D\u901F\u5EA6",
  serviceTierHint: "\u5FEB\u901F\u6A21\u5F0F\u53EA\u5728\u6A21\u578B\u652F\u6301\u65F6\u8BF7\u6C42\u52A0\u901F\u3002\u5B9E\u9645\u901F\u5EA6\u53EF\u80FD\u4E0D\u53D8\uFF0C\u5957\u9910\u989D\u5EA6\u53EF\u80FD\u6D88\u8017\u5F97\u66F4\u5FEB\u3002",
  serviceTierDefault: "\u8DDF\u968F DSH \u8BBE\u7F6E",
  serviceTierOptionDefault: "\u6807\u51C6",
  serviceTierOptionPriority: "\u5FEB\u901F",
  contextBudgetLabel: "\u5168\u5C40\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF08token\uFF09",
  contextBudgetHint: "\u7559\u7A7A\u4F7F\u7528\u5404\u6A21\u578B\u7684\u9ED8\u8BA4\u503C\u3002\u4E0B\u65B9\u6A21\u578B\u5217\u8868\u4E2D\u7684\u5355\u72EC\u8BBE\u7F6E\u4F18\u5148\uFF0C\u8D85\u8FC7\u6A21\u578B\u4E0A\u9650\u65F6\u6309\u4E0A\u9650\u4F7F\u7528\u3002",
  invalidContextBudget: "\u8BF7\u53EA\u586B\u6B63\u6574\u6570\uFF08\u5982 272000\uFF09\uFF0C\u6216\u7559\u7A7A\u3002",
  includeHiddenModelsLabel: "\u663E\u793A\u9690\u85CF\u7684\u804A\u5929\u6A21\u578B",
  includeHiddenModelsHint: "\u5728\u6A21\u578B\u9009\u62E9\u5668\u4E2D\u663E\u793A\u9ED8\u8BA4\u9690\u85CF\u7684\u804A\u5929\u6A21\u578B\u3002\u8981\u663E\u793A\u5DE5\u5177\u6A21\u578B\uFF0C\u8FD8\u9700\u5728\u4E0B\u65B9\u5355\u72EC\u8BBE\u7F6E\u3002",
  modelOverridesLabel: "\u5355\u4E2A\u6A21\u578B\u7684\u8BBE\u7F6E\uFF08JSON\uFF09",
  modelOverridesHint: '\u4E0A\u4E0B\u6587\u7A97\u53E3\u4E0E\u4E0B\u65B9\u6A21\u578B\u5217\u8868\u540C\u6B65\uFF0C\u4E5F\u53EF\u4EE5\u5728\u8FD9\u91CC\u8865\u5145\u63A8\u7406\u5F3A\u5EA6\u3002\u7559\u7A7A\u4F1A\u6E05\u9664\u6240\u6709\u5355\u6A21\u578B\u8BBE\u7F6E\u3002\u793A\u4F8B\uFF1A{"MODEL_ID": {"contextWindow": 32000, "efforts": ["low", "high"]}}',
  invalidModelOverrides: "\u8BF7\u68C0\u67E5\u6BCF\u4E2A\u6A21\u578B ID \u4E0B\u7684 JSON\u3002contextWindow \u8981\u586B\u6B63\u6574\u6570\uFF0Cefforts \u8981\u586B\u652F\u6301\u7684\u63A8\u7406\u5F3A\u5EA6\u5217\u8868\u3002",
  apiBaseUrlLabel: "API \u5730\u5740",
  apiBaseUrlHint: "\u7559\u7A7A\u4F7F\u7528 https://api.openai.com/v1\u3002\u672C\u5730\u6D4B\u8BD5\u65F6\uFF0C\u53EA\u586B\u5199\u53EF\u4FE1\u7684\u672C\u673A\u5730\u5740\u3002",
  storePathLabel: "\u8D26\u6237\u6587\u4EF6\u8DEF\u5F84",
  storePathHint: "\u6B64\u6587\u4EF6\u4FDD\u5B58\u767B\u5F55\u4FE1\u606F\uFF0C\u8BF7\u52FF\u5206\u4EAB\u3002\u7559\u7A7A\u4F7F\u7528 DSH \u4E3B\u76EE\u5F55\u4E0B\u7684\u9ED8\u8BA4\u4F4D\u7F6E\u3002",
  signInTitle: "\u7B2C\u4E00\u6B21\u767B\u5F55\u9700\u8981\u505A\u4EC0\u4E48\uFF1F",
  signInBody: "\u7528\u5DF2\u6709\u7684 ChatGPT \u8D26\u53F7\u5373\u53EF\u3002\u9996\u6B21\u6388\u6743\u65F6\uFF0CChatGPT \u4F1A\u4E3A DSH \u5EFA\u7ACB\u4E00\u6761\u8FDE\u63A5\u3002\u5982\u679C\u63D0\u793A\u586B\u5199\u5E94\u7528\u540D\u79F0\uFF0C\u53EF\u4EE5\u53D6\u540D\u201C\u7B14\u8BB0\u672C\u4E0A\u7684 DSH\u201D\uFF0C\u65B9\u4FBF\u5728 ChatGPT \u8BBE\u7F6E\u91CC\u627E\u5230\u5B83\u3002",
  manageUsage: "\u7BA1\u7406\u5957\u9910\u7528\u91CF",
  localBurn: "\u5171 {requests} \u6B21\u8BF7\u6C42 \xB7 \u65B0\u8F93\u5165 {input} token \xB7 \u590D\u7528\u7F13\u5B58 {cached} token \xB7 \u8F93\u51FA {output} token\u3002",
  cacheHitRate: "\u7F13\u5B58\u547D\u4E2D\u7387 {pct}%\u3002",
  localBurnNote: "\u8FD9\u91CC\u53EA\u7EDF\u8BA1\u672C\u673A\u63D2\u4EF6\u7528\u91CF\u3002\u5269\u4F59\u989D\u5EA6\u8BF7\u5230 ChatGPT \u67E5\u770B\u3002",
  catalogTitle: "\u6A21\u578B\u5217\u8868",
  catalogUpdatedAt: "\u66F4\u65B0\u4E8E {time}",
  refreshCatalog: "\u5237\u65B0\u6A21\u578B\u5217\u8868",
  catalogEmpty: "\u70B9\u51FB\u201C\u5237\u65B0\u6A21\u578B\u5217\u8868\u201D\uFF0C\u67E5\u770B\u8FD9\u4E2A\u8D26\u6237\u6709\u54EA\u4E9B\u6A21\u578B\u3002",
  catalogColModel: "\u6A21\u578B",
  catalogColWindow: "\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF08token\uFF09",
  catalogColContext: "\u9ED8\u8BA4\u503C",
  catalogColMaxContext: "\u6700\u5927\u503C",
  catalogJump: "\u524D\u5F80\u6A21\u578B\u5217\u8868\u8BBE\u7F6E",
  catalogContextHint: "\u7559\u7A7A\u8DDF\u968F\u5168\u5C40\u8BBE\u7F6E\uFF0C\u5168\u5C40\u4E5F\u7559\u7A7A\u5219\u4F7F\u7528\u6A21\u578B\u9ED8\u8BA4\u503C\u3002\u7070\u8272\u6570\u5B57\u8868\u793A\u7EE7\u627F\u7684\u503C\u3002\u672A\u5217\u51FA\u6700\u5927\u503C\u65F6\uFF0C\u4EE5\u9ED8\u8BA4\u503C\u4E3A\u4E0A\u9650\u3002\u4FEE\u6539\u540E\u70B9\u51FB\u201C\u4FDD\u5B58\u6240\u6709\u8BBE\u7F6E\u201D\u3002",
  catalogWindowLabel: "{model} \u7684\u4E0A\u4E0B\u6587\u7A97\u53E3\uFF08token\uFF09",
  catalogResetWindow: "\u91CD\u7F6E {model} \u7684\u4E0A\u4E0B\u6587\u7A97\u53E3",
  catalogCapped: "\u9650\u4E3A {tokens}",
  catalogGlobalCapped: "\u5168\u5C40\u503C\u9650\u4E3A {tokens}",
  catalogInherited: "\u8DDF\u968F\u5168\u5C40",
  catalogFixJson: "\u8BF7\u5148\u4FEE\u6B63\u5355\u4E2A\u6A21\u578B\u7684\u8BBE\u7F6E\uFF08JSON\uFF09\uFF0C\u518D\u7F16\u8F91\u7A97\u53E3\u3002",
  catalogColEfforts: "\u63A8\u7406\u5F3A\u5EA6",
  catalogColTier: "\u6A21\u578B\u7279\u70B9",
  catalogFastBadge: "\u652F\u6301\u5FEB\u901F\u6A21\u5F0F",
  catalogHiddenBadge: "\u9ED8\u8BA4\u9690\u85CF",
  usageWindowTitle: "\u4E0A\u6B21\u8BB0\u5F55\u7684\u7528\u91CF\u548C\u9650\u989D",
  usageWindowCaptured: "\u8BB0\u5F55\u4E8E {time}",
  usageWindowPrimary: "\u4E3B\u8981\u989D\u5EA6",
  usageWindowSecondary: "\u6B21\u8981\u989D\u5EA6",
  usageWindowUsed: "\u5DF2\u7528 {pct}%",
  usageWindowMinutes: "\u5468\u671F {minutes} \u5206\u949F",
  usageWindowReset: "\u8BB0\u5F55\u65F6\u8DDD\u91CD\u7F6E\u8FD8\u6709 {seconds} \u79D2",
  manualSignInTitle: "\u5728\u53E6\u4E00\u53F0\u8BBE\u5907\u767B\u5F55\uFF0C\u6216\u6388\u6743\u540E\u8FD8\u5728\u7B49\u5F85\uFF1F",
  manualSignInBody: "\u5728\u6D4F\u89C8\u5668\u4E2D\u6253\u5F00\u767B\u5F55\u94FE\u63A5\u5E76\u6388\u6743\u3002\u628A\u6388\u6743\u540E\u5730\u5740\u680F\u91CC\u7684\u5B8C\u6574\u7F51\u5740\u7C98\u8D34\u5230\u4E0B\u65B9\uFF0C\u518D\u70B9\u201C\u5B8C\u6210\u767B\u5F55\u201D\u3002\u8D85\u65F6\u540E\u8BF7\u91CD\u65B0\u83B7\u53D6\u767B\u5F55\u94FE\u63A5\u3002",
  signInUrlLabel: "\u767B\u5F55\u94FE\u63A5",
  copySignInUrl: "\u590D\u5236\u767B\u5F55\u94FE\u63A5",
  copiedSignInUrl: "\u5DF2\u590D\u5236",
  copySignInUrlFailed: "\u590D\u5236\u5931\u8D25\u3002\u8BF7\u9009\u4E2D\u94FE\u63A5\u540E\u624B\u52A8\u590D\u5236\u3002",
  manualCallbackLabel: "\u6388\u6743\u540E\u7684\u7F51\u5740",
  manualCallbackPlaceholder: "http://127.0.0.1:1455/auth/callback?code=\u2026&state=\u2026",
  manualCallbackHint: "\u5373\u4F7F\u9875\u9762\u6253\u4E0D\u5F00\uFF0C\u4E5F\u8BF7\u590D\u5236\u4EE5 http://127.0.0.1: \u5F00\u5934\u7684\u5B8C\u6574\u7F51\u5740\u3002\u8BF7\u52FF\u5206\u4EAB\u3002",
  completeSignIn: "\u5B8C\u6210\u767B\u5F55",
  signInFailed: "\u767B\u5F55\u5931\u8D25\uFF0C\u8BF7\u91CD\u8BD5\u3002",
  failedAt: "\u767B\u5F55\u5728\u201C{stage}\u201D\u8FD9\u4E00\u6B65\u4E2D\u65AD",
  stageListening: "\u51C6\u5907\u672C\u5730\u767B\u5F55",
  stageAuthorize: "\u7B49\u5F85 ChatGPT \u6388\u6743",
  stageCallback: "\u63A5\u6536\u6388\u6743\u7ED3\u679C",
  stageRegistered: "\u5EFA\u7ACB\u8FDE\u63A5",
  stageExchange: "\u83B7\u53D6 ChatGPT \u8BBF\u95EE\u6743\u9650",
  stageVerify: "\u9A8C\u8BC1\u8EAB\u4EFD",
  stageSave: "\u4FDD\u5B58\u8D26\u6237",
  stageRevoking: "\u7ED3\u675F\u65E7\u4F1A\u8BDD",
  stageDone: "\u5B8C\u6210\u767B\u5F55",
  accountTitle: "ChatGPT \u8D26\u6237",
  accountDescription: "\u5728\u6D4F\u89C8\u5668\u91CC\u767B\u5F55 ChatGPT\uFF0C\u5E76\u5141\u8BB8 DSH \u4F7F\u7528\u5957\u9910\u3002\u767B\u5F55\u51ED\u8BC1\u4FDD\u5B58\u5728\u8FD0\u884C DSH \u7684\u8BBE\u5907\u4E0A\uFF0C\u5BF9\u8BDD\u4F1A\u6D88\u8017\u5957\u9910\u989D\u5EA6\u3002",
  connected: "\u5DF2\u767B\u5F55",
  disconnected: "\u672A\u767B\u5F55",
  registrationOnly: "\u767B\u5F55\u672A\u5B8C\u6210",
  registrationHint: "ChatGPT \u5DF2\u5EFA\u7ACB\u8FDE\u63A5\uFF0C\u4F46 DSH \u8FD8\u6CA1\u5B8C\u6210\u767B\u5F55\u3002\u89E3\u51B3\u62A5\u9519\u540E\uFF0C\u70B9\u201C\u7EE7\u7EED\u767B\u5F55\u201D\u5373\u53EF\u4F7F\u7528\u539F\u8FDE\u63A5\u3002",
  resumeSignIn: "\u7EE7\u7EED\u767B\u5F55",
  recoveryHint: "\u82E5\u53CD\u590D\u767B\u5F55\u5931\u8D25\uFF0C\u8BF7\u5148\u68C0\u67E5\u8FD0\u884C DSH \u7684\u8BBE\u5907\u80FD\u5426\u8BBF\u95EE OpenAI\u3002\u95EE\u9898\u4ECD\u672A\u89E3\u51B3\u65F6\uFF0C\u53EF\u4EE5\u5C1D\u8BD5\u65B0\u5EFA\u8FDE\u63A5\u3002",
  regionHint: "\u65B0\u5EFA\u8FDE\u63A5\u65E0\u6CD5\u89E3\u51B3\u5730\u533A\u9650\u5236\u3002",
  managementHint: "\u5728 ChatGPT \u4E2D\u627E\u4E0D\u5230\u7528\u91CF\u7BA1\u7406\u6216\u201C\u65AD\u5F00\u8FDE\u63A5\u201D\uFF1F\u5148\u6838\u5BF9\u8D26\u53F7\u548C\u5DE5\u4F5C\u7A7A\u95F4\uFF0C\u518D\u70B9\u201C\u91CD\u65B0\u767B\u5F55\u201D\u3002\u5982\u679C\u4ECD\u627E\u4E0D\u5230\uFF0C\u53EF\u4EE5\u5C1D\u8BD5\u65B0\u5EFA\u8FDE\u63A5\u3002",
  newConnection: "\u65B0\u5EFA\u8FDE\u63A5",
  newConnectionTitle: "\u8981\u5728 ChatGPT \u4E2D\u65B0\u5EFA\u8FDE\u63A5\u5417\uFF1F",
  newConnectionBody: "\u8BF7\u5728\u6D4F\u89C8\u5668\u4E2D\u5141\u8BB8\u4F7F\u7528\u5957\u9910\u3002\u65B0\u8FDE\u63A5\u53EF\u7528\u540E\uFF0CDSH \u624D\u4F1A\u5207\u6362\u3002\u53D6\u6D88\u6216\u767B\u5F55\u5931\u8D25\u65F6\uFF0C\u539F\u8FDE\u63A5\u4FDD\u6301\u4E0D\u53D8\u3002",
  newConnectionSession: "\u5207\u6362\u540E\uFF0CDSH \u4F1A\u6E05\u9664\u672C\u673A\u7684\u65E7\u767B\u5F55\u51ED\u8BC1\uFF0C\u5E76\u8BF7\u6C42 OpenAI \u7ED3\u675F\u65E7\u4F1A\u8BDD\u3002ChatGPT \u8BBE\u7F6E\u4E2D\u53EF\u80FD\u4ECD\u4F1A\u4FDD\u7559\u65E7\u8FDE\u63A5\u8BB0\u5F55\u3002",
  newConnectionConfirm: "\u524D\u5F80\u6D4F\u89C8\u5668\u6388\u6743",
  newConnectionCancel: "\u53D6\u6D88",
  newConnectionReady: "\u5DF2\u5207\u6362\u5230\u65B0\u8FDE\u63A5\u3002",
  previousSessionRevoked: "\u5DF2\u5207\u6362\u5230\u65B0\u8FDE\u63A5\u3002OpenAI \u5DF2\u786E\u8BA4\u7ED3\u675F\u65E7\u4F1A\u8BDD\u3002",
  previousSessionUnconfirmed: "\u5DF2\u5207\u6362\u5230\u65B0\u8FDE\u63A5\u5E76\u6E05\u9664\u672C\u673A\u65E7\u51ED\u8BC1\u3002OpenAI \u5C1A\u672A\u786E\u8BA4\u7ED3\u675F\u65E7\u4F1A\u8BDD\uFF0C\u8BF7\u5728 ChatGPT \u8BBE\u7F6E\u4E2D\u68C0\u67E5\u767B\u5F55\u8FDE\u63A5\u3002",
  newConnectionWaiting: "\u8BF7\u5728\u6D4F\u89C8\u5668\u4E2D\u4E3A\u65B0\u8FDE\u63A5\u53D6\u4E00\u4E2A\u597D\u8FA8\u8BA4\u7684\u540D\u5B57\uFF0C\u5E76\u5141\u8BB8\u4F7F\u7528\u5957\u9910\u3002",
  finalizingSignIn: "DSH \u6B63\u5728\u786E\u8BA4\u767B\u5F55\u7ED3\u679C\u2026",
  endingPreviousSession: "\u5DF2\u5207\u6362\u5230\u65B0\u8FDE\u63A5\uFF0C\u6B63\u5728\u8BF7\u6C42 OpenAI \u7ED3\u675F\u65E7\u4F1A\u8BDD\u2026",
  loading: "\u6B63\u5728\u68C0\u67E5\u8D26\u6237\u2026",
  planReady: "\u5DF2\u6388\u6743\u4F7F\u7528\u5957\u9910",
  planMissing: "\u5C1A\u672A\u6388\u6743\u4F7F\u7528\u5957\u9910\u3002\u8BF7\u70B9\u51FB\u201C\u91CD\u65B0\u767B\u5F55\u201D\uFF0C\u5E76\u5141\u8BB8\u63D2\u4EF6\u4F7F\u7528\u5957\u9910\u3002",
  waitingForSignIn: "\u8BF7\u5728\u6D4F\u89C8\u5668\u4E2D\u767B\u5F55\uFF0C\u5E76\u5141\u8BB8\u63D2\u4EF6\u4F7F\u7528\u5957\u9910\u3002",
  openSignIn: "\u6253\u5F00\u767B\u5F55\u9875\u9762",
  cancelSignIn: "\u53D6\u6D88\u767B\u5F55",
  refresh: "\u5237\u65B0\u72B6\u6001",
  working: "\u5904\u7406\u4E2D\u2026",
  signIn: "\u4F7F\u7528 ChatGPT \u767B\u5F55",
  reauthorize: "\u91CD\u65B0\u767B\u5F55",
  signOut: "\u9000\u51FA\u767B\u5F55",
  signOutConfirmTitle: "\u8981\u9000\u51FA\u63D2\u4EF6\u4E2D\u7684 ChatGPT \u8D26\u6237\u5417\uFF1F",
  signOutConfirmBody: "\u63D2\u4EF6\u4F1A\u6E05\u9664\u672C\u673A\u7684\u767B\u5F55\u51ED\u8BC1\uFF0C\u5E76\u8BF7\u6C42 OpenAI \u7ED3\u675F\u672C\u6B21\u767B\u5F55\u3002\u4E0B\u6B21\u4F7F\u7528\u5957\u9910\u65F6\u9700\u8981\u91CD\u65B0\u767B\u5F55\u3002",
  signOutRevoked: "\u5DF2\u5728\u672C\u673A\u9000\u51FA\u767B\u5F55\u3002OpenAI \u5DF2\u786E\u8BA4\u7ED3\u675F\u672C\u6B21\u4F1A\u8BDD\u3002",
  signOutUnconfirmed: "\u5DF2\u5728\u672C\u673A\u9000\u51FA\u767B\u5F55\u3002\u5C1A\u672A\u786E\u8BA4 OpenAI \u662F\u5426\u5DF2\u7ED3\u675F\u4F1A\u8BDD\uFF0C\u8BF7\u5728 ChatGPT \u8BBE\u7F6E\u4E2D\u68C0\u67E5\u767B\u5F55\u8FDE\u63A5\u3002",
  keepConnected: "\u4FDD\u6301\u767B\u5F55",
  tokenRefreshes: "\u5F53\u524D\u767B\u5F55\u51ED\u8BC1\u6709\u6548\u671F\u81F3"
};
var en = { ...cardEn, ...prefixErrors(errorEn) };
var zh = { ...cardZh, ...prefixErrors(errorZh) };

// src/client/card.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function effortLabels(t) {
  return {
    none: t("effortNone"),
    minimal: t("effortMinimal"),
    low: t("effortLow"),
    medium: t("effortMedium"),
    high: t("effortHigh"),
    xhigh: t("effortXHigh"),
    max: t("effortMax"),
    ultra: t("effortUltra")
  };
}
function accountErrorText(t, state) {
  if (state.messageKey !== void 0) return t(errorLocaleKey(state.messageKey), state.messageParams);
  return state.message;
}
function SiwcCard(props) {
  const { t } = props;
  const state = props.useSiwcCard((snapshot) => snapshot);
  const accountState = props.useSiwcAccount((snapshot) => snapshot);
  if (props.view === "summary") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("summary") });
  const status2 = accountState.status;
  const hasCatalog = Boolean(status2?.signedIn && status2.account?.planGranted && status2.account.catalog?.length);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiwcConfigForm, { t, state, face: props, hasCatalog }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SiwcAccountPanel, { t, state: accountState, config: state, face: props })
  ] });
}
var STAGE_KEYS = { listening: "stageListening", authorize: "stageAuthorize", callback: "stageCallback", registered: "stageRegistered", exchange: "stageExchange", verify: "stageVerify", save: "stageSave", revoking: "stageRevoking", done: "stageDone" };
function stageKey(stage) {
  return STAGE_KEYS[stage] ?? "stageAuthorize";
}
function SiwcAccountPanel({ t, state, config, face }) {
  const status2 = state.status;
  const pending = status2?.attempt?.phase === "waiting";
  const [pastedCallbackUrl, setPastedCallbackUrl] = (0, import_react.useState)("");
  const [copyState, setCopyState] = (0, import_react.useState)("idle");
  const signInUrlInput = (0, import_react.useRef)(null);
  const attemptId = status2?.attempt?.id;
  (0, import_react.useEffect)(() => {
    setPastedCallbackUrl("");
    setCopyState("idle");
  }, [attemptId]);
  const copySignInUrl = async () => {
    const url = status2?.attempt?.authorizationUrl;
    if (url === void 0) return;
    try {
      if (typeof navigator === "undefined" || navigator.clipboard?.writeText === void 0) throw new Error("clipboard unavailable");
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
      signInUrlInput.current?.focus();
      signInUrlInput.current?.select();
    }
  };
  const failure = status2?.attempt?.phase === "failed" ? matchErrorMessage(status2.attempt.error ?? "") : void 0;
  const registrationOnly = !status2?.signedIn && status2?.account?.registrationOnly;
  const badge = status2?.signedIn ? t("connected") : registrationOnly ? t("registrationOnly") : t("disconnected");
  const signInLabel = status2?.signedIn ? t("reauthorize") : registrationOnly ? t("resumeSignIn") : t("signIn");
  const confirmingNew = !!state.confirmNewFor && state.confirmNewFor === status2?.account?.clientId;
  const confirming = confirmingNew || state.confirmSignOut;
  const switching = status2?.attempt?.newConnection;
  const revoked = status2?.attempt?.previousSessionRevoked;
  const finishing = status2?.attempt?.stage === "save" || status2?.attempt?.stage === "revoking";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "siwc-account", "aria-label": t("accountTitle"), children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: t("accountTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: status2?.signedIn ? "siwc-account-badge is-connected" : "siwc-account-badge", children: badge })
    ] }),
    !status2?.signedIn && !pending && !confirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("accountDescription") }) : null,
    state.loading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", children: t("loading") }) : null,
    registrationOnly && !pending && !confirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", children: t("registrationHint") }) : null,
    switching && status2?.attempt?.phase === "succeeded" && status2.signedIn ? revoked === false ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "siwc-signout-warning", children: t("previousSessionUnconfirmed") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", children: t(revoked ? "previousSessionRevoked" : "newConnectionReady") }) : null,
    !status2?.signedIn && !pending && state.signOutRevoked !== void 0 ? state.signOutRevoked ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", children: t("signOutRevoked") }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "siwc-signout-warning", children: t("signOutUnconfirmed") }) : null,
    status2?.signedIn ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-account-identity", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: status2.account?.name || status2.account?.email || t("connected") }),
      status2.account?.email && status2.account.name ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: status2.account.email }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: status2.account?.planGranted ? t("planReady") : t("planMissing") })
    ] }) : null,
    status2?.signedIn && status2.account?.usage ? (() => {
      const usage2 = status2.account.usage;
      const totalInput = usage2.inputTokens + usage2.cacheReadTokens;
      const cacheHitPct = totalInput > 0 ? Math.round(usage2.cacheReadTokens / totalInput * 100) : 0;
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "siwc-account-usage", children: [
        t("localBurn", { requests: usage2.requests, input: usage2.inputTokens, cached: usage2.cacheReadTokens, output: usage2.outputTokens }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-cache-hit", children: t("cacheHitRate", { pct: cacheHitPct }) }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("localBurnNote") }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: MANAGE_USAGE_URL, target: "_blank", rel: "noreferrer", children: t("manageUsage") })
      ] });
    })() : null,
    pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-account-pending", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", children: status2?.attempt?.stage === "revoking" ? t("endingPreviousSession") : !status2?.attempt?.authorizationUrl ? t("finalizingSignIn") : t(switching ? "newConnectionWaiting" : "waitingForSignIn") }),
      status2?.attempt?.authorizationUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: status2.attempt.authorizationUrl, target: "_blank", rel: "noreferrer", children: t("openSignIn") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-manual", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("manualSignInTitle") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("manualSignInBody") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "siwc-label", htmlFor: "siwc-signin-url", children: t("signInUrlLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-url-row", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "input",
              {
                id: "siwc-signin-url",
                ref: signInUrlInput,
                className: "siwc-input siwc-url-input",
                type: "text",
                readOnly: true,
                value: status2.attempt.authorizationUrl,
                onFocus: (event) => {
                  event.currentTarget.select();
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: () => {
              void copySignInUrl();
            }, disabled: state.busy, children: copyState === "copied" ? t("copiedSignInUrl") : t("copySignInUrl") })
          ] }),
          copyState === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "status", className: "siwc-account-error", children: t("copySignInUrlFailed") }) : null,
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "siwc-label", htmlFor: "siwc-callback-url", children: t("manualCallbackLabel") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "textarea",
            {
              id: "siwc-callback-url",
              className: "siwc-textarea",
              rows: 2,
              value: pastedCallbackUrl,
              placeholder: t("manualCallbackPlaceholder"),
              spellCheck: false,
              autoComplete: "off",
              onChange: (event) => {
                setPastedCallbackUrl(event.target.value);
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-hint", children: t("manualCallbackHint") }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              onClick: () => {
                face.completeSignIn(pastedCallbackUrl.trim());
              },
              disabled: state.busy || pastedCallbackUrl.trim() === "",
              children: state.busy ? t("working") : t("completeSignIn")
            }
          )
        ] })
      ] }) : null,
      !finishing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.cancel, disabled: state.busy, children: t("cancelSignIn") }) : null
    ] }) : null,
    status2?.attempt?.phase === "failed" && !state.message && !state.messageKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "siwc-account-error", children: failure ? t(errorLocaleKey(failure.key), failure.params) : t("signInFailed") }) : null,
    status2?.attempt?.phase === "failed" && status2.attempt.stage ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "siwc-account-stage", children: [
      t("failedAt", { stage: t(stageKey(status2.attempt.stage)) }),
      status2.attempt.code && !failure?.params.code && failure?.key !== "tokenHttpError" ? ` \xB7 ${status2.attempt.code}` : ""
    ] }) : null,
    state.message || state.messageKey ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { role: "alert", className: "siwc-account-error", children: accountErrorText(t, state) }) : null,
    status2?.account && !pending && !confirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-recovery-hint", children: t(failure?.key === "tokenRegionUnsupported" ? "regionHint" : status2.signedIn && status2.account.planGranted ? "managementHint" : "recoveryHint") }) : null,
    confirmingNew && !pending ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-connection-confirm", role: "group", "aria-label": t("newConnectionTitle"), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("newConnectionTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("newConnectionBody") }),
      status2?.signedIn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("newConnectionSession") }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-connection-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.cancelNewConnection, disabled: state.busy, children: t("newConnectionCancel") }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.confirmNewConnection, disabled: state.busy, children: t("newConnectionConfirm") })
      ] })
    ] }) : null,
    state.confirmSignOut ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-signout-confirm", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("signOutConfirmTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("signOutConfirmBody") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: face.cancelSignOut, children: t("keepConnected") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { onClick: face.signOut, disabled: state.busy, children: t("signOut") })
    ] }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("footer", { children: [
      status2?.account?.accessTokenExpiresAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
        t("tokenRefreshes"),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("time", { dateTime: status2.account.accessTokenExpiresAt, children: new Date(status2.account.accessTokenExpiresAt).toLocaleString() })
      ] }) : null,
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.refresh, disabled: state.loading || state.busy, children: t("refresh") }),
      !pending && !confirming && (!status2?.signedIn || status2.account) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-connection-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.signIn, disabled: state.loading || state.busy, children: state.busy ? t("working") : signInLabel }),
        status2?.account ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.requestNewConnection, disabled: state.loading || state.busy, children: t("newConnection") }) : null,
        status2?.signedIn ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.requestSignOut, disabled: state.busy, children: t("signOut") }) : null
      ] }) : null
    ] }),
    status2?.signedIn && status2.account?.usageWindow != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UsageWindowPanel, { t, window: status2.account.usageWindow }) : null,
    status2?.signedIn && status2.account?.planGranted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-catalog", id: "siwc-model-list", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-catalog-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("catalogTitle") }),
          status2.account.catalogUpdatedAt ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siwc-catalog-updated", children: [
            " \xB7 ",
            t("catalogUpdatedAt", { time: new Date(status2.account.catalogUpdatedAt).toLocaleString() })
          ] }) : null
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", onClick: face.refreshCatalog, disabled: state.loading || state.busy || pending || confirming, children: t("refreshCatalog") })
      ] }),
      status2.account.catalog && status2.account.catalog.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-hint", id: "siwc-context-hint", children: t("catalogContextHint") }),
        config.overrides === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-account-error", role: "alert", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: "#dsh-siwc-model-overrides", children: t("catalogFixJson") }) }) : null,
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModelCatalogTable, { t, models: status2.account.catalog, config, edit: face.editModelContext }),
        config.available && config.writable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SaveSettings, { t, state: config, face, catalog: true }) : null
      ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-catalog-empty", children: t("catalogEmpty") })
    ] }) : null
  ] });
}
function ModelCatalogTable({ t, models, config, edit }) {
  const levels = effortLabels(t);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siwc-catalog-scroll", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { className: "siwc-catalog-table", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColModel") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColWindow") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColContext") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColMaxContext") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColEfforts") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: t("catalogColTier") })
    ] }) }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: models.map((model) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: model.slug }),
        model.displayName !== model.slug ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "siwc-hint", children: model.displayName }) : null
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModelContextField, { t, model, config, edit }) }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "siwc-tokens", children: model.contextWindow?.toLocaleString() ?? "\u2014" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { className: "siwc-tokens", children: model.maxContextWindow?.toLocaleString() ?? "\u2014" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: model.efforts.length > 0 ? model.efforts.map((id) => Object.hasOwn(levels, id) ? levels[id] : id).join(", ") : "\u2014" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", { children: [
        model.fastAvailable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-tier-badge", children: t("catalogFastBadge") }) : null,
        model.visibility === "hide" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-hidden-badge", children: t("catalogHiddenBadge") }) : null,
        !model.fastAvailable && model.visibility !== "hide" ? "\u2014" : null
      ] })
    ] }, model.slug)) })
  ] }) });
}
function ModelContextField({ t, model, config, edit }) {
  const slug = model.slug;
  const value = config.overrides?.[slug]?.contextWindow;
  const invalid = typeof value === "string";
  const inherited = value === void 0 && config.budget !== void 0;
  const requested = invalid ? void 0 : value ?? config.budget;
  const effective = resolveEffectiveContextWindow(model, requested);
  const disabled = !config.available || !config.writable || config.saving || config.overrides === void 0;
  const noteId = `siwc-window-${slug}`;
  let note = inherited && config.overrides ? t("catalogInherited") : null;
  if (invalid) note = t("invalidContextBudget");
  else if (config.overrides && effective !== void 0 && requested !== void 0 && requested > effective) {
    note = t(inherited ? "catalogGlobalCapped" : "catalogCapped", { tokens: effective.toLocaleString() });
  }
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-window", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "input",
        {
          className: "siwc-input siwc-tokens",
          type: "text",
          inputMode: "numeric",
          autoComplete: "off",
          "aria-label": t("catalogWindowLabel", { model: slug }),
          "aria-describedby": `siwc-context-hint ${noteId}`,
          "aria-invalid": invalid,
          value: value ?? "",
          disabled,
          placeholder: config.overrides === void 0 ? "\u2014" : effective?.toLocaleString() ?? "\u2014",
          onChange: (event) => edit(slug, event.currentTarget.value)
        }
      ),
      value !== void 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "siwc-reset",
          disabled,
          "aria-label": t("catalogResetWindow", { model: slug }),
          onClick: () => edit(slug, ""),
          children: t("reset")
        }
      ) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { id: noteId, className: invalid ? "siwc-invalid" : "siwc-hint", children: note })
  ] });
}
function SaveSettings({ t, state, face, catalog }) {
  const blocked = !state.writable || !state.dirty || state.invalid || state.saving;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-footer", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siwc-save", disabled: blocked, onClick: face.save, children: t(state.saving ? "saving" : catalog ? "saveAll" : "save") }),
    state.failed ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-failed", role: "status", children: t("saveFailed") }) : null,
    state.invalid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-invalid", role: "alert", children: state.invalidWindows.length ? t("invalidWindows", { models: state.invalidWindows.join(", ") }) : t("fixSettings") }) : null,
    state.invalidWindows.length > 0 && state.writable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        className: "siwc-reset",
        onClick: () => state.invalidWindows.forEach((slug) => face.editModelContext(slug, "")),
        children: t("clearInvalidWindows")
      }
    ) : null,
    !state.saving && !state.failed && !state.invalid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-hint", role: "status", children: state.saved ? t("saved") : state.dirty ? t("unsaved") : null }) : null
  ] });
}
function SiwcConfigForm(props) {
  const { t, state } = props;
  const discard = (0, import_react.useRef)(props.face.discard);
  discard.current = props.face.discard;
  (0, import_react.useEffect)(() => () => {
    discard.current();
  }, []);
  if (!state.available) {
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-unavailable", role: "status", children: t("unavailable") });
  }
  const disabled = !state.writable || state.saving;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-form", children: [
    !state.writable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "siwc-readonly", role: "status", children: t("readOnly") }) : null,
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ValueField,
      {
        id: "dsh-siwc-provider",
        label: t("providerLabel"),
        hint: t("providerHint"),
        state: state.provider,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("provider", text);
        },
        onReset: () => {
          props.face.resetField("provider");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ValueField,
      {
        id: "dsh-siwc-agent-name",
        label: t("agentNameHintLabel"),
        hint: t("agentNameHintHint"),
        state: state.agentNameHint,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("agentNameHint", text);
        },
        onReset: () => {
          props.face.resetField("agentNameHint");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      SelectField,
      {
        id: "dsh-siwc-effort",
        label: t("effortLabel"),
        hint: t("effortHint"),
        defaultLabel: t("effortDefault"),
        options: RESPONSES_EFFORTS,
        optionLabels: effortLabels(t),
        state: state.reasoningEffort,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("reasoningEffort", text);
        },
        onReset: () => {
          props.face.resetField("reasoningEffort");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      SelectField,
      {
        id: "dsh-siwc-instructions-placement",
        label: t("placementLabel"),
        hint: t("placementHint"),
        defaultLabel: t("serviceTierDefault"),
        options: INSTRUCTIONS_PLACEMENTS,
        optionLabels: {
          auto: t("placementAuto"),
          instructions: t("placementInstructions"),
          developer: t("placementDeveloper")
        },
        state: state.instructionsPlacement,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("instructionsPlacement", text);
        },
        onReset: () => {
          props.face.resetField("instructionsPlacement");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      SelectField,
      {
        id: "dsh-siwc-service-tier",
        label: t("serviceTierLabel"),
        hint: t("serviceTierHint"),
        defaultLabel: t("serviceTierDefault"),
        options: SERVICE_TIER_OPTIONS,
        optionLabels: {
          default: t("serviceTierOptionDefault"),
          priority: t("serviceTierOptionPriority")
        },
        state: state.serviceTier,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("serviceTier", text);
        },
        onReset: () => {
          props.face.resetField("serviceTier");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ValueField,
      {
        id: "dsh-siwc-context-budget",
        label: t("contextBudgetLabel"),
        hint: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          t("contextBudgetHint"),
          " ",
          props.hasCatalog ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: "#siwc-model-list", children: t("catalogJump") }) : null
        ] }),
        state: state.contextBudget,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidContextBudget"),
        onEdit: (text) => {
          props.face.edit("contextBudget", text);
        },
        onReset: () => {
          props.face.resetField("contextBudget");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      BooleanField,
      {
        id: "dsh-siwc-include-hidden",
        label: t("includeHiddenModelsLabel"),
        hint: t("includeHiddenModelsHint"),
        state: state.includeHiddenModels,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("includeHiddenModels", text);
        },
        onReset: () => {
          props.face.resetField("includeHiddenModels");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      TextareaField,
      {
        id: "dsh-siwc-model-overrides",
        label: t("modelOverridesLabel"),
        hint: t("modelOverridesHint"),
        state: state.modelOverrides,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidModelOverrides"),
        onEdit: (text) => {
          props.face.edit("modelOverrides", text);
        },
        onReset: () => {
          props.face.resetField("modelOverrides");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ValueField,
      {
        id: "dsh-siwc-api-base",
        label: t("apiBaseUrlLabel"),
        hint: t("apiBaseUrlHint"),
        state: state.apiBaseUrl,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("apiBaseUrl", text);
        },
        onReset: () => {
          props.face.resetField("apiBaseUrl");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      ValueField,
      {
        id: "dsh-siwc-store-path",
        label: t("storePathLabel"),
        hint: t("storePathHint"),
        state: state.storePath,
        disabled,
        overriddenLabel: t("overridden"),
        resetLabel: t("reset"),
        invalidLabel: t("invalidText"),
        onEdit: (text) => {
          props.face.edit("storePath", text);
        },
        onReset: () => {
          props.face.resetField("storePath");
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-signin", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: t("signInTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: t("signInBody") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", { href: MANAGE_USAGE_URL, target: "_blank", rel: "noreferrer", children: t("manageUsage") }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SaveSettings, { t, state, face: props.face })
  ] });
}
function ValueField(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "siwc-label", htmlFor: props.id, children: props.label }),
      props.state.overridden ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siwc-badges", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-badge", children: props.overriddenLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siwc-reset", disabled: props.disabled, onClick: props.onReset, children: props.resetLabel })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "input",
      {
        id: props.id,
        className: "siwc-input",
        type: "text",
        ...props.state.invalid ? { "aria-invalid": true } : {},
        value: props.state.text,
        disabled: props.disabled,
        onChange: (event) => {
          props.onEdit(event.target.value);
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: props.state.invalid ? "siwc-invalid" : "siwc-hint", children: props.state.invalid ? props.invalidLabel : props.hint })
  ] });
}
function SelectField(props) {
  const text = props.state.text;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "siwc-label", htmlFor: props.id, children: props.label }),
      props.state.overridden ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siwc-badges", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-badge", children: props.overriddenLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siwc-reset", disabled: props.disabled, onClick: props.onReset, children: props.resetLabel })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "select",
      {
        id: props.id,
        className: "siwc-select",
        value: text,
        disabled: props.disabled,
        ...props.state.invalid ? { "aria-invalid": true } : {},
        onChange: (event) => {
          props.onEdit(event.target.value);
        },
        children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: props.defaultLabel }),
          props.options.map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: option, children: props.optionLabels?.[option] ?? option }, option)),
          text !== "" && !props.options.includes(text) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: text, children: text }) : null
        ]
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: props.state.invalid ? "siwc-invalid" : "siwc-hint", children: props.state.invalid ? props.invalidLabel : props.hint })
  ] });
}
function BooleanField(props) {
  const checked = props.state.text === "true";
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "siwc-label siwc-toggle", htmlFor: props.id, children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "input",
          {
            id: props.id,
            type: "checkbox",
            checked,
            disabled: props.disabled,
            onChange: (event) => {
              props.onEdit(event.target.checked ? "true" : "false");
            }
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: props.label })
      ] }),
      props.state.overridden ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siwc-badges", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-badge", children: props.overriddenLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siwc-reset", disabled: props.disabled, onClick: props.onReset, children: props.resetLabel })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: props.state.invalid ? "siwc-invalid" : "siwc-hint", children: props.state.invalid ? props.invalidLabel : props.hint })
  ] });
}
function TextareaField(props) {
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-field", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "siwc-label", htmlFor: props.id, children: props.label }),
      props.state.overridden ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "siwc-badges", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "siwc-badge", children: props.overriddenLabel }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "siwc-reset", disabled: props.disabled, onClick: props.onReset, children: props.resetLabel })
      ] }) : null
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "textarea",
      {
        id: props.id,
        className: "siwc-textarea",
        rows: 4,
        ...props.state.invalid ? { "aria-invalid": true } : {},
        value: props.state.text,
        disabled: props.disabled,
        onChange: (event) => {
          props.onEdit(event.target.value);
        }
      }
    ),
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: props.state.invalid ? "siwc-invalid" : "siwc-hint", children: props.state.invalid ? props.invalidLabel : props.hint })
  ] });
}
function formatBucketSummary(t, bucket) {
  const parts = [];
  if (bucket.usedPercent !== void 0) parts.push(t("usageWindowUsed", { pct: Math.round(bucket.usedPercent) }));
  if (bucket.windowMinutes !== void 0) parts.push(t("usageWindowMinutes", { minutes: bucket.windowMinutes }));
  if (bucket.resetAfterSeconds !== void 0) parts.push(t("usageWindowReset", { seconds: bucket.resetAfterSeconds }));
  else if (bucket.resetAt !== void 0) parts.push(bucket.resetAt);
  return parts.join(" \xB7 ") || "\u2014";
}
function UsageWindowPanel({ t, window: win }) {
  const headerEntries = Object.entries(win.headers);
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-usage-window", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-usage-window-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: t("usageWindowTitle") }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("usageWindowCaptured", { time: new Date(win.capturedAt).toLocaleString() }) })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "siwc-usage-window-grid", children: [
      win.primary ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("usageWindowPrimary") }),
        " \xB7 ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatBucketSummary(t, win.primary) })
      ] }) : null,
      win.secondary ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t("usageWindowSecondary") }),
        " \xB7 ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatBucketSummary(t, win.secondary) })
      ] }) : null,
      !win.primary && !win.secondary && headerEntries.length > 0 ? headerEntries.map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: k }),
        " ",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: v })
      ] }, k)) : null
    ] })
  ] });
}

// src/client/account-controller.ts
var import_dsh_client_store3 = require("@deepseek-ai/dsh-client-store");

// src/client/account-remote.ts
var import_zod = require("zod");
var usage = () => import_zod.z.object({
  requests: import_zod.z.number(),
  inputTokens: import_zod.z.number(),
  cacheReadTokens: import_zod.z.number(),
  outputTokens: import_zod.z.number(),
  reasoningTokens: import_zod.z.number(),
  since: import_zod.z.string(),
  lastAt: import_zod.z.string()
}).strict();
var safeCatalogModel = () => import_zod.z.object({
  slug: import_zod.z.string(),
  displayName: import_zod.z.string(),
  contextWindow: import_zod.z.number().optional(),
  maxContextWindow: import_zod.z.number().optional(),
  efforts: import_zod.z.array(import_zod.z.string()),
  fastAvailable: import_zod.z.boolean(),
  visibility: import_zod.z.string().optional()
}).strict();
var usageWindowBucket = () => import_zod.z.object({
  usedPercent: import_zod.z.number().optional(),
  windowMinutes: import_zod.z.number().optional(),
  resetAfterSeconds: import_zod.z.number().optional(),
  resetAt: import_zod.z.string().optional()
}).strict();
var usageWindow = () => import_zod.z.object({
  capturedAt: import_zod.z.string(),
  primary: usageWindowBucket().optional(),
  secondary: usageWindowBucket().optional(),
  headers: import_zod.z.record(import_zod.z.string(), import_zod.z.string())
}).strict();
var identity = () => import_zod.z.object({
  email: import_zod.z.string().optional(),
  name: import_zod.z.string().optional(),
  clientId: import_zod.z.string(),
  registrationOnly: import_zod.z.boolean().optional(),
  scopes: import_zod.z.array(import_zod.z.string()),
  planGranted: import_zod.z.boolean(),
  accessTokenExpiresAt: import_zod.z.string().optional(),
  usage: usage().optional(),
  catalog: import_zod.z.array(safeCatalogModel()).optional(),
  catalogUpdatedAt: import_zod.z.string().optional(),
  usageWindow: usageWindow().nullable().optional()
}).strict();
var attempt = () => import_zod.z.object({
  id: import_zod.z.string(),
  phase: import_zod.z.enum(["waiting", "succeeded", "failed", "cancelled"]),
  authorizationUrl: import_zod.z.string().optional(),
  error: import_zod.z.string().optional(),
  code: import_zod.z.string().optional(),
  stage: import_zod.z.enum(["listening", "authorize", "callback", "registered", "exchange", "verify", "save", "revoking", "done"]).optional(),
  newConnection: import_zod.z.boolean().optional(),
  previousSessionRevoked: import_zod.z.boolean().optional()
}).strict();
var status = () => import_zod.z.object({ signedIn: import_zod.z.boolean(), account: identity().optional(), attempt: attempt().optional() }).strict();
var start = () => import_zod.z.object({ id: import_zod.z.string(), authorizationUrl: import_zod.z.string().url() }).strict();
var signout = () => import_zod.z.object({ revoked: import_zod.z.boolean(), email: import_zod.z.string().optional() }).strict();
var descriptor = (method, parameters, result) => ({
  id: `dsh-chatgpt-siwc#siwcAccount/${method}`,
  service: "siwcAccount",
  namespace: "siwcAccount",
  method,
  invocation: { kind: "direct" },
  parameters,
  result: { mode: "strict", typeSymbol: `dsh-chatgpt-siwc#siwcAccount/${method}:result`, create: result }
});
var stringParameter = (name, acceptsUndefined = false) => ({ name, wire: name, source: "json", ...acceptsUndefined ? { acceptsUndefined: true } : {}, codec: { mode: "strict", typeSymbol: "string", create: () => import_zod.z.string() } });
var SIWC_ACCOUNT_REMOTE = {
  package: "dsh-chatgpt-siwc",
  descriptors: [
    descriptor("getStatus", [], status),
    descriptor("refreshCatalog", [], status),
    descriptor("startSignIn", [stringParameter("clientId", true)], start),
    descriptor("startNewSignIn", [stringParameter("currentClientId")], start),
    descriptor("completeSignIn", [stringParameter("attemptId"), stringParameter("callbackUrl")], status),
    descriptor("cancelSignIn", [stringParameter("attemptId")], status),
    descriptor("signOut", [], signout)
  ]
};

// src/client/account-controller.ts
var SiwcAccountController = class {
  constructor(ctx) {
    this.ctx = ctx;
    this.mounting = this.mount();
  }
  ctx;
  store = (0, import_dsh_client_store3.createSnapshotStore)({ busy: false, loading: true, confirmSignOut: false });
  remote;
  unmount;
  follow;
  timer;
  disposed = false;
  generation = 0;
  refreshing;
  ownedAttempt;
  operations = /* @__PURE__ */ new Set();
  mounting;
  disposal;
  track(operation) {
    this.operations.add(operation);
    void operation.then(() => this.operations.delete(operation), () => this.operations.delete(operation));
    return operation;
  }
  async mount() {
    try {
      const unmount = await this.ctx.remote.$mount(SIWC_ACCOUNT_REMOTE);
      if (this.disposed) {
        await unmount();
        return;
      }
      this.unmount = unmount;
      this.follow = this.ctx.inject(["remote.siwcAccount"], (child) => {
        this.remote = child.remote.siwcAccount;
        void this.refresh();
        let last = Date.now();
        const tick = () => {
          const pending = this.store.getSnapshot().status?.attempt?.phase === "waiting";
          const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
          if (!pending && (hidden || Date.now() - last < 3e4)) return;
          last = Date.now();
          void this.refresh();
        };
        const onVisible = () => {
          if (typeof document !== "undefined" && document.visibilityState === "visible") {
            last = Date.now();
            void this.refresh();
          }
        };
        if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisible);
        this.timer = setInterval(tick, 2500);
        return () => {
          clearInterval(this.timer);
          if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisible);
          this.remote = void 0;
        };
      });
    } catch (error) {
      this.update({ loading: false, ...messageOf(error) });
    }
  }
  update(patch) {
    if (!this.disposed) this.store.update((state) => {
      Object.assign(state, patch);
    });
  }
  async refresh() {
    if (this.refreshing || !this.remote || this.disposed) return this.refreshing;
    const generation = this.generation;
    this.refreshing = (async () => {
      try {
        const status2 = unwrap(await this.remote.getStatus());
        if (!this.disposed && generation === this.generation) this.update({ status: status2, loading: false, message: void 0, messageKey: void 0, messageParams: void 0 });
      } catch (error) {
        if (!this.disposed && generation === this.generation) this.update({ loading: false, ...messageOf(error) });
      }
    })().finally(() => {
      this.refreshing = void 0;
      if (!this.disposed && generation !== this.generation) void this.refresh();
    });
    return this.refreshing;
  }
  refreshCatalog() {
    return this.track(this.doRefreshCatalog());
  }
  async doRefreshCatalog() {
    if (!this.remote || typeof this.remote.refreshCatalog !== "function" || this.disposed) return;
    const gen = ++this.generation;
    this.update({ busy: true, message: void 0, messageKey: void 0, messageParams: void 0 });
    try {
      const status2 = unwrap(await this.remote.refreshCatalog());
      if (!this.disposed && gen === this.generation) this.update({ status: status2, loading: false, busy: false });
    } catch (error) {
      if (!this.disposed && gen === this.generation) this.update({ busy: false, ...messageOf(error) });
    }
  }
  requestNewConnection() {
    const { status: status2, busy, loading } = this.store.getSnapshot();
    if (busy || loading || !status2?.account || status2.attempt?.phase === "waiting") return;
    this.update({ confirmNewFor: status2.account.clientId, confirmSignOut: false });
  }
  cancelNewConnection() {
    this.update({ confirmNewFor: void 0 });
  }
  confirmNewConnection() {
    return this.track(this.beginSignIn("new"));
  }
  signIn() {
    return this.track(this.beginSignIn("reuse"));
  }
  async beginSignIn(mode) {
    const { status: status2, busy, loading, confirmNewFor } = this.store.getSnapshot();
    if (!this.remote || this.disposed || busy || loading || status2?.attempt?.phase === "waiting") return;
    const clientId = status2?.account?.clientId;
    if (mode === "new" && (!clientId || confirmNewFor !== clientId)) return;
    const gen = ++this.generation;
    let popup = null;
    try {
      popup = window.open("about:blank", "_blank");
      if (popup) popup.opener = null;
    } catch {
    }
    this.update({ busy: true, confirmNewFor: void 0, confirmSignOut: false, signOutRevoked: void 0, message: void 0, messageKey: void 0, messageParams: void 0 });
    try {
      const started = unwrap(mode === "new" ? await this.remote.startNewSignIn(clientId) : await this.remote.startSignIn(clientId));
      if (this.disposed || gen !== this.generation) {
        popup?.close();
        await this.remote.cancelSignIn(started.id);
        return;
      }
      this.ownedAttempt = started.id;
      this.update({ status: { ...this.store.getSnapshot().status ?? { signedIn: false }, attempt: { ...started, phase: "waiting" } }, busy: false });
      if (popup) popup.location.href = started.authorizationUrl;
      void this.refresh();
    } catch (error) {
      popup?.close();
      if (!this.disposed && gen === this.generation) this.update({ busy: false, ...messageOf(error) });
    }
  }
  completeSignIn(callbackUrl) {
    return this.track(this.completeManualSignIn(callbackUrl));
  }
  async completeManualSignIn(callbackUrl) {
    const id = this.store.getSnapshot().status?.attempt?.id;
    if (!this.remote || !id || this.disposed) return;
    const gen = ++this.generation;
    this.update({ busy: true, message: void 0, messageKey: void 0, messageParams: void 0 });
    try {
      const status2 = unwrap(await this.remote.completeSignIn(id, callbackUrl));
      if (!this.disposed && gen === this.generation) this.update({ status: status2, loading: false, busy: false });
    } catch (error) {
      if (!this.disposed && gen === this.generation) this.update({ busy: false, ...messageOf(error) });
    }
  }
  cancel() {
    return this.track(this.cancelAttempt());
  }
  async cancelAttempt() {
    const id = this.store.getSnapshot().status?.attempt?.id;
    if (!this.remote || !id || this.disposed) return;
    const gen = ++this.generation;
    this.update({ busy: true });
    try {
      const status2 = unwrap(await this.remote.cancelSignIn(id));
      if (!this.disposed && gen === this.generation) {
        this.ownedAttempt = void 0;
        this.update({ status: status2, busy: false });
      }
    } catch (error) {
      if (!this.disposed && gen === this.generation) this.update({ busy: false, ...messageOf(error) });
    }
  }
  requestSignOut() {
    this.update({ confirmSignOut: true, confirmNewFor: void 0 });
  }
  cancelSignOut() {
    this.update({ confirmSignOut: false });
  }
  signOut() {
    return this.track(this.disconnect());
  }
  async disconnect() {
    if (!this.remote || this.disposed) return;
    const gen = ++this.generation;
    const clientId = this.store.getSnapshot().status?.account?.clientId;
    this.update({ busy: true, message: void 0, messageKey: void 0, messageParams: void 0 });
    try {
      const result = unwrap(await this.remote.signOut());
      if (this.disposed || gen !== this.generation) return;
      this.ownedAttempt = void 0;
      const status2 = { signedIn: false };
      if (clientId) status2.account = { clientId, scopes: [], planGranted: false };
      this.update({ status: status2, busy: false, confirmSignOut: false, signOutRevoked: result.revoked });
    } catch (error) {
      if (!this.disposed && gen === this.generation) this.update({ busy: false, ...messageOf(error) });
    }
  }
  inject() {
    return {
      hooks: { siwcAccount: this.store },
      refresh: () => {
        void this.refresh();
      },
      refreshCatalog: () => {
        void this.refreshCatalog();
      },
      signIn: () => {
        void this.signIn();
      },
      requestNewConnection: () => this.requestNewConnection(),
      cancelNewConnection: () => this.cancelNewConnection(),
      confirmNewConnection: () => {
        void this.confirmNewConnection();
      },
      completeSignIn: (callbackUrl) => {
        void this.completeSignIn(callbackUrl);
      },
      cancel: () => {
        void this.cancel();
      },
      requestSignOut: () => this.requestSignOut(),
      cancelSignOut: () => this.cancelSignOut(),
      signOut: () => {
        void this.signOut();
      }
    };
  }
  dispose() {
    if (this.disposal) return this.disposal;
    this.disposed = true;
    this.generation++;
    clearInterval(this.timer);
    this.disposal = (async () => {
      await this.mounting;
      await Promise.allSettled([...this.operations, ...this.refreshing ? [this.refreshing] : []]);
      if (this.ownedAttempt && this.remote) await this.remote.cancelSignIn(this.ownedAttempt).catch(() => void 0);
      this.ownedAttempt = void 0;
      await this.follow?.dispose();
      await this.unmount?.();
    })();
    return this.disposal;
  }
};
function unwrap(value) {
  if (value && typeof value === "object" && "ok" in value) {
    const result = value;
    if (result.ok) return result.value;
    throw result.error;
  }
  return value;
}
function messageOf(error) {
  const raw = error instanceof Error ? error.message : error && typeof error === "object" && "message" in error ? String(error.message) : "";
  const carried = error && typeof error === "object" && "key" in error ? error : void 0;
  if (carried && typeof carried.key === "string" && Object.prototype.hasOwnProperty.call(errorEn, carried.key)) {
    const params = carried.params && typeof carried.params === "object" ? Object.fromEntries(Object.entries(carried.params).map(([k, v]) => [k, String(v)])) : {};
    return { message: raw || errorEn[carried.key], messageKey: carried.key, messageParams: params };
  }
  if (/LOGIN_IN_PROGRESS/.test(raw)) return { message: errorEn.loginInProgressShort, messageKey: "loginInProgressShort", messageParams: {} };
  if (!raw) return { message: errorEn.accountRequestFailed, messageKey: "accountRequestFailed", messageParams: {} };
  const found = matchErrorMessage(raw);
  return found ? { message: raw, messageKey: found.key, messageParams: found.params } : { message: raw, messageKey: void 0, messageParams: void 0 };
}

// src/client/card.css
var card_default = "/*\n * The ChatGPT SIWC card's stylesheet. Imported as text and injected once at\n * bundle materialization (the module system claims the <style> tag); class\n * names carry the `siwc-` prefix, which only this card uses. Colors go\n * through the harness's `--dsw-*` semantic aliases only.\n */\n\n.siwc-form {\n  display: flex;\n  flex-direction: column;\n}\n\n.siwc-unavailable,\n.siwc-readonly {\n  margin: 0 0 12px;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.siwc-field {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 12px 0;\n}\n\n.siwc-field + .siwc-field {\n  border-top: 0.5px solid var(--dsw-alias-border-l2);\n}\n\n.siwc-head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.siwc-label {\n  flex: 1;\n  min-width: 0;\n  font-size: 13px;\n  font-weight: 500;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-primary);\n}\n\n.siwc-badges {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.siwc-badge {\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.siwc-reset {\n  border: none;\n  background: none;\n  padding: 0;\n  font: inherit;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-secondary);\n  cursor: pointer;\n}\n\n.siwc-reset:hover:not(:disabled) {\n  color: var(--dsw-alias-label-primary);\n}\n\n.siwc-reset:disabled {\n  cursor: default;\n}\n\n.siwc-input,\n.siwc-select {\n  height: 34px;\n  padding: 0 12px;\n  border: 0.5px solid var(--dsw-alias-border-l4);\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-3);\n  font: inherit;\n  font-size: 13px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-primary);\n}\n\n.siwc-select {\n  appearance: none;\n}\n\n.siwc-input:focus-visible,\n.siwc-select:focus-visible {\n  outline: none;\n  border-color: var(--dsw-alias-brand-primary);\n}\n\n.siwc-input:disabled,\n.siwc-select:disabled {\n  color: var(--dsw-alias-label-tertiary);\n  cursor: default;\n}\n\n.siwc-input[aria-invalid='true'],\n.siwc-select[aria-invalid='true'] {\n  border-color: var(--dsw-alias-state-error-primary);\n}\n\n.siwc-invalid {\n  margin: 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-state-error-primary);\n}\n\n.siwc-hint {\n  margin: 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-tertiary);\n}\n\n.siwc-signin {\n  margin: 4px 0 0;\n  padding: 12px;\n  border: 0.5px solid var(--dsw-alias-border-l2);\n  border-radius: 8px;\n}\n\n.siwc-signin h3 {\n  margin: 0 0 4px;\n  font-size: 13px;\n  font-weight: 600;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-primary);\n}\n\n.siwc-signin p {\n  margin: 0;\n  font-size: 12px;\n  line-height: 1.6;\n  color: var(--dsw-alias-label-secondary);\n}\n\n.siwc-signin p + p {\n  margin-top: 6px;\n}\n\n.siwc-signin a,\n.siwc-hint a {\n  color: var(--dsw-alias-brand-primary);\n}\n\n.siwc-signin code {\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n}\n\n.siwc-footer {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 8px;\n  padding-top: 16px;\n}\n\n.siwc-failed {\n  flex: 1;\n  min-width: 0;\n  margin: 0;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-state-error-primary);\n}\n\n.siwc-save {\n  appearance: none;\n  border: 1px solid transparent;\n  border-radius: 8px;\n  padding: 5px 14px;\n  font: inherit;\n  font-size: 13px;\n  line-height: 1.5;\n  cursor: pointer;\n  background: var(--dsw-alias-label-primary);\n  color: var(--dsw-alias-bg-layer-3);\n}\n\n.siwc-save:disabled {\n  opacity: 0.4;\n  cursor: default;\n}\n\n.siwc-save:focus-visible {\n  outline: 2px solid var(--dsw-alias-brand-primary);\n  outline-offset: 1px;\n}\n.siwc-account {\n  margin-top: 20px; padding: 20px; min-width: 0;\n  border: .5px solid var(--dsw-alias-settings-card-stroke);\n  border-radius: var(--dsw-radius-xl);\n  background: var(--dsw-alias-settings-card-fill);\n  color: var(--dsw-alias-label-primary);\n  overflow-wrap: anywhere;\n}\n.siwc-account header, .siwc-account footer {\n  display: flex; align-items: center; justify-content: space-between;\n  gap: 12px; flex-wrap: wrap;\n}\n.siwc-account h3 { margin: 0 0 4px; font-size: 16px; line-height: 24px; }\n.siwc-account p { margin: 6px 0; color: var(--dsw-alias-label-secondary); line-height: 20px; }\n.siwc-account-badge {\n  border-radius: var(--dsw-radius-sm); padding: 4px 10px;\n  background: var(--dsw-alias-settings-card-fill); font-size: 12px; line-height: 20px;\n}\n.siwc-account-badge.is-connected { color: var(--dsw-alias-state-success-primary); }\n.siwc-account-identity {\n  display: grid; gap: 4px; margin: 16px 0; padding: 12px;\n  border: .5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-lg);\n}\n.siwc-account-identity span, .siwc-account footer { font-size: 13px; line-height: 20px; }\n.siwc-account a { color: var(--dsw-alias-link); overflow-wrap: anywhere; }\n.siwc-account button:not(.siwc-reset, .siwc-save) {\n  min-height: 36px; padding: 6px 12px;\n  border: .5px solid var(--dsw-alias-settings-card-stroke); border-radius: var(--dsw-radius-md);\n  font: inherit; color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-settings-card-fill); cursor: pointer;\n}\n.siwc-account button:disabled { opacity: .45; cursor: default; }\n.siwc-account :is(button, a):focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 3px; }\n.siwc-account .siwc-account-error { color: var(--dsw-alias-state-error-primary); }\n.siwc-signout-confirm, .siwc-signout-warning { margin: 12px 0; padding: 12px; border: .5px solid var(--dsw-alias-state-warn-primary); border-radius: var(--dsw-radius-lg); }\n.siwc-account .siwc-recovery-hint { margin: 12px 0; font-size: 13px; }\n.siwc-connection-confirm { margin: 12px 0; padding: 12px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); }\n.siwc-connection-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }\n.siwc-connection-confirm .siwc-connection-actions { margin-top: 12px; justify-content: flex-end; }\n.siwc-account-pending {\n  display: flex; flex-direction: column; gap: 10px;\n  margin: 12px 0; padding: 12px;\n  border: .5px solid var(--dsw-alias-settings-card-stroke);\n  border-radius: var(--dsw-radius-lg);\n}\n.siwc-account-pending > p { margin: 0; }\n.siwc-manual {\n  display: flex; flex-direction: column; gap: 8px;\n  padding-top: 10px;\n  border-top: .5px solid var(--dsw-alias-border-l2);\n}\n.siwc-manual p { margin: 0; font-size: 13px; line-height: 1.5; }\n.siwc-url-row { display: flex; align-items: center; gap: 8px; }\n.siwc-url-row .siwc-url-input {\n  flex: 1; min-width: 0;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 11px;\n}\n.siwc-manual .siwc-textarea { width: 100%; box-sizing: border-box; }\n.siwc-manual > button:not(.siwc-reset) { align-self: flex-start; }\n@media (pointer: coarse) { .siwc-account button, .siwc-account a { min-height: 44px; } .siwc-field input { font-size: 16px; } }\n.siwc-account .siwc-account-stage { margin-top: -.15rem; font-size: .8rem; color: var(--dsw-alias-label-secondary, inherit); }\n.siwc-textarea {\n  min-height: 76px;\n  padding: 8px 12px;\n  border: 0.5px solid var(--dsw-alias-border-l4);\n  border-radius: 8px;\n  background: var(--dsw-alias-bg-layer-3);\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n  font-size: 12px;\n  line-height: 1.5;\n  color: var(--dsw-alias-label-primary);\n  resize: vertical;\n}\n.siwc-textarea:focus-visible { outline: none; border-color: var(--dsw-alias-brand-primary); }\n.siwc-textarea:disabled { color: var(--dsw-alias-label-tertiary); cursor: default; }\n.siwc-textarea[aria-invalid='true'] { border-color: var(--dsw-alias-state-error-primary); }\n.siwc-toggle { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }\n.siwc-cache-hit { font-weight: 500; color: var(--dsw-alias-label-primary); }\n.siwc-catalog {\n  margin: 12px 0; padding: 12px;\n  border: .5px solid var(--dsw-alias-settings-card-stroke);\n  border-radius: var(--dsw-radius-lg);\n}\n.siwc-catalog-head {\n  display: flex; align-items: center; justify-content: space-between;\n  gap: 12px; flex-wrap: wrap; margin-bottom: 8px;\n}\n.siwc-catalog-updated { font-size: 12px; color: var(--dsw-alias-label-secondary); }\n.siwc-catalog-empty { margin: 4px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }\n.siwc-catalog-scroll { overflow-x: auto; }\n.siwc-catalog-table {\n  width: 100%; min-width: 640px; border-collapse: collapse; font-size: 12px; line-height: 1.5;\n  overflow-wrap: normal;\n}\n.siwc-catalog-table code { overflow-wrap: anywhere; }\n.siwc-window { display: flex; align-items: center; gap: 8px; min-width: 146px; }\n.siwc-window .siwc-input { box-sizing: border-box; width: 104px; height: 30px; padding: 0 8px; }\n.siwc-window .siwc-input::placeholder { color: var(--dsw-alias-label-tertiary); opacity: 1; }\n.siwc-window .siwc-reset, .siwc-tokens { white-space: nowrap; font-variant-numeric: tabular-nums; }\n.siwc-window + :not(:empty) { margin-top: 3px; }\n@media (pointer: coarse) { .siwc-window .siwc-input { height: 44px; font-size: 16px; } }\n.siwc-catalog-table th, .siwc-catalog-table td {\n  padding: 6px 8px; text-align: left;\n  border-top: .5px solid var(--dsw-alias-border-l2);\n}\n.siwc-catalog-table thead th { border-top: none; color: var(--dsw-alias-label-secondary); font-weight: 500; }\n.siwc-tier-badge, .siwc-hidden-badge {\n  display: inline-block; padding: 1px 6px; margin-right: 4px;\n  border-radius: var(--dsw-radius-sm); font-size: 11px; line-height: 1.5;\n  border: .5px solid var(--dsw-alias-border-l4);\n}\n.siwc-tier-badge { color: var(--dsw-alias-state-success-primary); }\n.siwc-hidden-badge { color: var(--dsw-alias-label-secondary); }\n.siwc-usage-window {\n  margin: 12px 0; padding: 12px;\n  border: .5px solid var(--dsw-alias-settings-card-stroke);\n  border-radius: var(--dsw-radius-lg);\n  font-size: 12px; line-height: 1.5;\n}\n.siwc-usage-window-head {\n  display: flex; align-items: center; justify-content: space-between;\n  gap: 8px; flex-wrap: wrap; margin-bottom: 6px;\n}\n.siwc-usage-window-head span { color: var(--dsw-alias-label-secondary); }\n.siwc-usage-window-grid { display: grid; gap: 4px; color: var(--dsw-alias-label-secondary); }\n";

// src/client/index.ts
var NS = "dsh-chatgpt-siwc";
var inject = ["slots", "locale", "configForms", "remote"];
var CARD_ID = "dsh-chatgpt-siwc";
var stylesInjected = false;
function ensureStyles() {
  if (stylesInjected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.textContent = card_default;
  document.head.append(el);
  stylesInjected = true;
}
function apply(ctx) {
  ensureStyles();
  const account = new SiwcAccountController(ctx);
  ctx.effect(() => async () => {
    await account.dispose();
  });
  ctx.effect(() => ctx.locale.register(NS, { zh, en }));
  const t = ctx.locale.bind(NS);
  const controller = new SiwcCardController(ctx.configForms.get(NS), account);
  ctx.effect(() => () => {
    controller.dispose();
  });
  const describeFace = ctx.configForms.describe();
  ctx.effect(() => {
    let off;
    const sync = () => {
      const served = new Set(describeFace.getSnapshot().view?.namespaces.map((view) => view.ns) ?? []);
      const wanted = served.has(NS);
      if (wanted && off === void 0) {
        off = ctx.slots.inject("plugins.bundle.config", () => ctx.slots.register({
          name: "plugins.bundle.config",
          key: CARD_ID,
          locale: NS,
          inject: () => controller.inject()
        }, SiwcCard));
      } else if (!wanted && off !== void 0) {
        off();
        off = void 0;
      }
    };
    const unsubscribe = describeFace.subscribe(sync);
    void describeFace.ensure();
    sync();
    return () => {
      unsubscribe();
      off?.();
    };
  });
}
return module.exports; } });
