import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

test('locked Sen Chat keeps new messages temporary and never saves them after PIN unlock', () => {
  const source = readFileSync(new URL('../lib/senChatStorage.ts', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } })
  const account = 'pin-test-account'
  const stored = new Map()
  const localStorage = {
    getItem: (key) => stored.get(key) || null,
    setItem: (key, value) => stored.set(key, value),
    removeItem: (key) => stored.delete(key),
  }
  const api = {}
  new Function('exports', 'require', 'localStorage', 'window', outputText)(api, () => ({
    getSenChatAccount: () => account,
    senChatAccountKey: (key) => account + ':' + key,
  }), localStorage, { dispatchEvent() {} })
  const conversation = 'conversation'
  const message = (id) => ({ id, content: id, createdAt: '2026-11-29T00:00:00Z' })
  api.openChatHistoryStorage(account)
  api.saveLocalMessages(conversation, [message('previously-saved')])
  api.closeChatHistoryStorage(account)
  assert.deepEqual(api.getLocalMessages(conversation), [])
  api.saveLocalMessages(conversation, [message('skipped')])
  assert.deepEqual(api.getLocalMessages(conversation).map(({ id }) => id), ['skipped'])
  assert.ok([...stored.values()].every((value) => !value.includes('skipped')))
  api.openChatHistoryStorage(account)
  api.saveLocalMessage(conversation, message('skipped'))
  api.saveLocalMessage(conversation, message('after-unlock'))
  assert.deepEqual(api.getLocalMessages(conversation).map(({ id }) => id), ['previously-saved', 'after-unlock'])
  api.closeChatHistoryStorage(account)
  assert.deepEqual(api.getLocalMessages(conversation), [])
})
