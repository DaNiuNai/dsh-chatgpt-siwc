import { describe, expect, it, vi } from 'vitest'
import { resolveEffectiveContextWindow as resolve } from '#siwc-lib/catalog'
import { AccountsStore, apply, DEFAULT_PROVIDER } from '../lib/index.js'
import { modelCatalogEndpoint } from '../lib/oauth.js'

const astra = { slug: 'gpt-6.3-astra', displayName: 'GPT-6.3-Astra', contextWindow: 272000, maxContextWindow: 872000 }
const sol = { slug: 'gpt-6.2-sol', displayName: 'GPT-6.2-Sol', contextWindow: 500000, maxContextWindow: 872000 }

describe('context window selection', () => {
  it('uses a maximum only as a ceiling, not as the default', () => {
    expect(resolve(astra)).toBe(272000)
    expect(resolve(sol)).toBe(500000)
    expect(resolve(astra, 872000)).toBe(872000)
    expect(resolve(astra, 990000)).toBe(872000)
    expect(resolve(astra, 128000)).toBe(128000)
    expect(resolve(astra, 128000, { contextWindow: 600000 })).toBe(600000)
    expect(resolve(astra, 600000, { contextWindow: 32000 })).toBe(32000)
    expect(resolve(astra, 128000, { contextWindow: 900000 })).toBe(872000)
    expect(resolve(astra, 600000, { efforts: ['high'] })).toBe(600000)
  })

  it('handles partial catalogs without guessing a default or dropping explicit settings', () => {
    expect(resolve({ contextWindow: 272000 }, 872000)).toBe(272000)
    expect(resolve({ maxContextWindow: 872000 })).toBeUndefined()
    expect(resolve({ maxContextWindow: 872000 }, 1000000)).toBe(872000)
    expect(resolve(undefined)).toBeUndefined()
    expect(resolve(undefined, 64000)).toBe(64000)
    expect(resolve({ ...astra, maxContextWindow: 128000 })).toBe(128000)
    for (const invalid of [0, -1, 1.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(resolve(astra, invalid, { contextWindow: invalid })).toBe(272000)
      expect(resolve({ ...astra, maxContextWindow: invalid }, 872000)).toBe(272000)
    }
  })

  it('reports the same live windows to DSH model discovery and route resolution without changing the catalog', async () => {
    const models = [astra, sol]
    const config = { storePath: 'unused-test-store' }
    let adapter, discover
    apply({
      effect: install => install(), inject() {}, on() {},
      llm: {
        registerAdapter: (_, value) => { adapter = value; return () => {} },
        registerConfigurableProviders: () => () => {},
        registerModelDiscovery: (_, value) => { discover = value; return () => {} },
      },
    }, config)
    const active = vi.spyOn(AccountsStore.prototype, 'active').mockResolvedValue({
      access_token: 'test', refresh_token: 'test', scopes: ['chatgpt.tokens.use.direct'],
      modelsEndpoint: modelCatalogEndpoint(), models,
    })
    const refresh = vi.spyOn(adapter, 'refreshModelCatalog').mockResolvedValue(models)
    const check = async expected => {
      expect((await discover({})).map(model => model.contextWindow)).toEqual(expected)
      const routes = await Promise.all(models.map(model => adapter.resolveModel(DEFAULT_PROVIDER, model.slug)))
      expect(routes.map(route => route.context.contextWindow)).toEqual(expected)
    }
    try {
      await check([272000, 500000])
      config.contextBudget = 872000
      await check([872000, 872000])
      config.modelOverrides = { [astra.slug]: { contextWindow: 450000 } }
      await check([450000, 872000])
      delete config.contextBudget
      await check([450000, 500000])
      delete config.modelOverrides
      await check([272000, 500000])
    } finally {
      refresh.mockRestore()
      active.mockRestore()
    }
  })
})
