import { describe, expect, it, vi } from 'vitest'
import { SiwcCardController } from '../src/client/controller.ts'
import { Config } from '../lib/index.js'

const astra = 'gpt-6.3-astra'
const sol = 'gpt-6.2-sol'

// Exercise the real staged form using an in-memory settings namespace, not a profile.
function card(user = {}, writable = true) {
  const scope = {
    subscribe() {},
    getSnapshot: () => ({ status: 'ready', writable, user, base: {}, value: user }),
    set: vi.fn(async (key, value) => { user[key] = value; return true }),
    unset: vi.fn(async key => { delete user[key]; return true }),
  }
  const face = new SiwcCardController(scope).inject()
  const store = face.hooks.siwcCard
  const state = () => store.getSnapshot()
  async function save() {
    face.save()
    if (!state().saving) return
    await new Promise(resolve => {
      const off = store.subscribe(() => {
        if (!state().saving) { off(); resolve() }
      })
    })
  }
  return { face, state, save, scope, user }
}

describe('context window settings', () => {
  it('shares one staged draft between the model table and JSON, keeping efforts and unlisted models', async () => {
    const { face, state, save, scope, user } = card({ contextBudget: 500000 })
    const existing = { [astra]: { efforts: ['low', 'high'] }, other: { contextWindow: 16000 } }
    face.edit('modelOverrides', JSON.stringify(existing))
    face.editModelContext(astra, '872000')
    face.editModelContext(sol, '32000')
    const expected = {
      ...existing, [astra]: { ...existing[astra], contextWindow: 872000 }, [sol]: { contextWindow: 32000 },
    }
    expect(state().overrides).toEqual(expected)
    expect(JSON.parse(state().modelOverrides.text)).toEqual(expected)
    expect(scope.set).not.toHaveBeenCalled()
    await save()
    expect(scope.set).toHaveBeenCalledExactlyOnceWith('modelOverrides', expected)
    expect(state()).toMatchObject({ dirty: false, saved: true, budget: 500000 })
    face.editModelContext(astra, '')
    face.editModelContext(sol, '')
    expect(state()).toMatchObject({ dirty: true, saved: false, budget: 500000 })
    await save()
    expect(user).toEqual({ contextBudget: 500000, modelOverrides: existing })
  })

  it('clears the final row even when the schema supplied an empty effort list', async () => {
    const modelOverrides = Config({ modelOverrides: { [astra]: { contextWindow: 872000 } } }).modelOverrides.get()
    const { face, state, save, scope } = card({ modelOverrides, contextBudget: 600000 })
    face.editModelContext(astra, '')
    expect(state().modelOverrides.text).toBe('')
    expect(state().budget).toBe(600000)
    await save()
    expect(scope.unset).toHaveBeenCalledWith('modelOverrides')
    face.resetField('contextBudget')
    expect(state().budget).toBeUndefined()
    await save()
    expect(scope.unset).toHaveBeenCalledWith('contextBudget')
    expect(state().overrides).toEqual({})
  })

  it('does not overwrite malformed JSON or silently save a valid prefix of invalid row input', async () => {
    const { face, state, save, scope } = card()
    face.edit('modelOverrides', '{"unfinished":')
    face.editModelContext(astra, '872000')
    expect(state().overrides).toBeUndefined()
    expect(state().modelOverrides.text).toBe('{"unfinished":')
    face.resetField('modelOverrides')
    face.editModelContext(astra, '872')
    face.editModelContext(astra, '872k')
    face.editModelContext(sol, '100000')
    face.edit('modelOverrides', state().modelOverrides.text.replace('100000', '200000'))
    expect(state()).toMatchObject({ invalid: true, invalidWindows: [astra] })
    expect(state().overrides[astra].contextWindow).toBe('872k')
    await save()
    expect(scope.set).not.toHaveBeenCalled()
    face.editModelContext(astra, '872000')
    await save()
    expect(scope.set).toHaveBeenCalledWith('modelOverrides', {
      [astra]: { contextWindow: 872000 }, [sol]: { contextWindow: 200000 },
    })
  })

  it.each(['0', '-1', '1.5', '9007199254740992', '1e4'])('rejects %s without discarding other fields', async raw => {
    const { face, state, save, scope } = card()
    face.edit('contextBudget', '600000')
    face.editModelContext(astra, raw)
    expect(state()).toMatchObject({ invalid: true, dirty: true, budget: 600000 })
    await save()
    expect(scope.set).not.toHaveBeenCalled()
    face.discard()
    expect(state()).toMatchObject({ invalid: false, dirty: false, invalidWindows: [], overrides: {} })
  })

  it('does not stage a row on read-only settings or while a save is pending; a rejected save is retryable', async () => {
    const readonly = card({}, false)
    readonly.face.editModelContext(astra, '872000')
    expect(readonly.state().dirty).toBe(false)
    const { face, state, save, scope } = card()
    face.editModelContext(astra, '872000')
    scope.set.mockRejectedValueOnce(new Error('write failed'))
    const pending = save()
    face.editModelContext(astra, '64000')
    await pending
    expect(state()).toMatchObject({ failed: true, saving: false, saved: false, dirty: true })
    expect(state().overrides[astra].contextWindow).toBe(872000)
    await save()
    expect(state()).toMatchObject({ failed: false, saved: true, dirty: false })
  })
})
