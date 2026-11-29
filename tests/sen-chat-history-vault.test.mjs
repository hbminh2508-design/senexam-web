import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

test('a second device needs the same recovery password and sends only ciphertext to the vault', async () => {
  const source = readFileSync(new URL('../lib/senChatHistoryVault.ts', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const userId = 'account-a'
  const password = 'test-only shared password'
  let config = null
  let writes = 0
  const events = []
  const oldWindow = globalThis.window
  const oldStorage = globalThis.localStorage
  const localStorageForDevice = () => {
    const values = new Map()
    return { getItem: (key) => values.get(key) || null, setItem: (key, value) => values.set(key, value) }
  }
  globalThis.window = new EventTarget()
  const device = (keys = new Map()) => {
    const exports = {}
    const conversations = []
    const messages = new Map()
    const resolve = (path) => {
      if (path === './senChatAccount.mjs') return { getSenChatAccount: () => userId, senChatAccountKey: (key) => userId + ':' + key }
      if (path === './senChatStorage') return {
        openChatHistoryStorage: () => {},
        closeChatHistoryStorage: () => {},
        restoreLegacySenChatHistory: () => {},
        getLocalConversations: () => conversations,
        saveLocalConversation: (conversation) => conversations.push(conversation),
        getLocalMessages: (id) => messages.get(id) || [],
        saveLocalMessages: (id, value) => messages.set(id, value),
      }
      if (path === './senChatSignalProtocol') return {
        getSecureCryptoKey: async (name) => keys.get(name),
        saveSecureCryptoKey: async (name, key) => keys.set(name, key),
        deleteSecureCryptoKey: async (name) => keys.delete(name),
      }
      if (path === './senChatBrowser') return { chatRequest: async (route, body, _method, account) => {
        assert.equal(account, userId)
        if (route === 'history?config=1') return { config }
        if (route.startsWith('history?after=')) return { entries: events.filter(({ seq }) => seq > Number(route.split('=')[1])) }
        if (route === 'mls/group') return { conversations: [{ id: 'group', isGroup: true }] }
        assert.equal(route, 'history')
        assert.deepEqual(Object.keys(body.entries[0]).sort(), ['ciphertext', 'event_id', 'iv'])
        assert.ok(!JSON.stringify(body).includes(password))
        if (body.entries[0].event_id === 'config') {
          config = body.entries[0]
          writes += 1
        } else {
          for (const entry of body.entries) events.push({ ...entry, seq: events.length + 1 })
        }
        return { ok: true }
      } }
      return {}
    }
    new Function('require', 'exports', outputText)(resolve, exports)
    return { ...exports, conversations, messages }
  }
  try {
    const deviceKeys = new Map()
    const first = device(deviceKeys)
    globalThis.localStorage = localStorageForDevice()
    first.bindHistoryVaultLogin(userId, 'first-login')
    await first.unlockHistoryVault(userId, password, 'first-login')
    first.conversations.push({ id: 'direct' }, { id: 'group', isGroup: true })
    for (const [conversationId, status] of [['direct', 'sent'], ['group', 'received']]) {
      first.messages.set(conversationId, [{ id: 'message-' + conversationId, conversationId, status, content: 'Dữ liệu riêng' }])
    }
    const stopFirst = first.startHistoryVault(userId)
    try { await first.flushHistoryVault(userId) } finally { stopFirst() }
    assert.equal(events.length, 2)
    assert.ok(!JSON.stringify(events).includes('Dữ liệu riêng'))

    const reloaded = device(deviceKeys)
    globalThis.localStorage = localStorageForDevice()
    reloaded.bindHistoryVaultLogin(userId, 'first-login')
    const stopReloaded = reloaded.startHistoryVault(userId)
    try { await reloaded.flushHistoryVault(userId) } finally { stopReloaded() }
    assert.equal((await reloaded.getHistoryVaultKey(userId)).extractable, false)
    assert.equal(reloaded.messages.get('direct')[0].content, 'Dữ liệu riêng')
    assert.equal(new Set(deviceKeys.values()).size, 1)

    const signedInAgain = device(deviceKeys)
    signedInAgain.bindHistoryVaultLogin(userId, 'new-login')
    assert.equal(await signedInAgain.getHistoryVaultKey(userId), null)
    await assert.rejects(signedInAgain.unlockHistoryVault(userId, password, 'first-login'), /Phiên đăng nhập/)
    reloaded.bindHistoryVaultLogin(undefined, undefined)
    assert.equal(await reloaded.getHistoryVaultKey(userId), null)
    assert.equal(deviceKeys.size, 0)

    const second = device()
    globalThis.localStorage = localStorageForDevice()
    await assert.rejects(second.unlockHistoryVault(userId, 'different device password'), /không đúng/)
    await second.unlockHistoryVault(userId, password)
    assert.equal((await second.getHistoryVaultKey(userId)).extractable, false)
    const stopSecond = second.startHistoryVault(userId)
    try { await second.flushHistoryVault(userId) } finally { stopSecond() }
    assert.deepEqual([...second.messages.keys()], ['direct', 'group'])
    assert.equal(second.messages.get('direct')[0].content, 'Dữ liệu riêng')
    assert.equal(second.messages.get('group')[0].status, 'received')
    assert.equal(events.length, 2)
    assert.equal(writes, 1)
  } finally {
    if (oldWindow === undefined) delete globalThis.window
    else globalThis.window = oldWindow
    if (oldStorage === undefined) delete globalThis.localStorage
    else globalThis.localStorage = oldStorage
  }
})
