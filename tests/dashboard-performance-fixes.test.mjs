import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'

const readRepo = (rel) => fs.readFileSync(path.join(process.cwd(), rel), 'utf8')

test('MLS group & sync API routes query epoch instead of nonexistent mls_epoch column', () => {
  for (const rel of ['app/api/chat/mls/group/route.ts', 'app/api/chat/sync/route.ts']) {
    const src = readRepo(rel)
    assert.ok(!src.includes('mls_epoch'), `${rel} must not reference nonexistent column mls_epoch`)
    assert.match(src, /chat_conversations:conversation_id\([^)]*\bepoch\b/, `${rel} must select epoch`)
    assert.ok(src.includes('mlsEpoch: conv.epoch ?? 0'), `${rel} must still expose mlsEpoch in payload`)
  }
})

test('Dashboard /api/senai/quota requests always send Authorization Bearer token', () => {
  const src = readRepo('app/new-dashboard/page.tsx')
  assert.ok(!/fetch\(\s*['"]\/api\/senai\/quota['"]\s*\)/.test(src), 'No unauthenticated bare fetch("/api/senai/quota") allowed')
  assert.ok(src.includes('fetchSenaiQuota'), 'Must route quota fetches through authenticated fetchSenaiQuota helper')
  assert.ok(src.includes('Authorization: `Bearer ${token}`'), 'Must send Bearer authorization header')
})

test('AdSense script loader avoids Next Script data-nscript attribute and removes ad preconnect bloat', () => {
  const layout = readRepo('app/layout.tsx')
  const loader = readRepo('app/components/AdSenseLoader.tsx')
  assert.ok(!layout.includes('adsbygoogle.js'), 'RootLayout must delegate AdSense loading to AdSenseLoader')
  assert.ok(layout.includes('<AdSenseLoader />'), 'RootLayout must mount AdSenseLoader')
  assert.ok(!layout.includes('rel="preconnect" href="https://pagead2.googlesyndication.com"'), 'No critical-path ad preconnect')
  assert.ok(loader.includes('pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'))
  assert.ok(loader.includes('requestIdleCallback'))
  assert.ok(!loader.includes('data-nscript'))
})

test('SenChatRuntime & senChatHistoryVault implement visibility gating, auth halt, and exponential backoff', () => {
  const vault = readRepo('lib/senChatHistoryVault.ts')
  const runtime = readRepo('app/components/SenChatRuntime.tsx')
  const browser = readRepo('lib/senChatBrowser.ts')

  assert.ok(browser.includes('status: response.status') || browser.includes('{ status }'))
  assert.ok(!vault.includes('setInterval(schedule, 5000)'), 'Must not blindly poll vault every 5s via setInterval')
  assert.ok(vault.includes('authHalted') && vault.includes('visibilitychange'))
  assert.ok(vault.includes('vaultKeyMissing'))

  assert.ok(runtime.includes('callsAuthHalted') && runtime.includes('inboxAuthHalted'))
  assert.ok(runtime.includes('document.visibilityState') && runtime.includes('visibilitychange'))
  assert.ok(runtime.includes('requestIdleCallback'))
})

test('Global layout widgets minimize wasted work on /dashboard', () => {
  const curtain = readRepo('app/components/MaintenanceCurtain.tsx')
  const bubble = readRepo('app/components/SenChatFloatingBubble.tsx')
  const canvas = readRepo('app/components/GlobalCanvasEngine.tsx')
  const css = readRepo('app/globals.css')

  assert.ok(curtain.includes('if (!isMaintenanceActive) return'), 'MaintenanceCurtain must short-circuit effects when disabled')
  assert.ok(!bubble.includes('new MutationObserver'), 'SenChatFloatingBubble must not observe all document.body DOM mutations')
  assert.match(bubble, /dynamic\([\s\S]*SenChatQuickMessages/, 'SenChatQuickMessages should be dynamically loaded')
  assert.ok(canvas.includes('isEcoModeActive') && canvas.includes('ECO_MODE_CHANGED_EVENT'))
  assert.ok(canvas.includes('isMobileViewport'))
  assert.ok(!css.includes('[data-motion="off"] *,\n@media'), 'Invalid CSS selector list must stay fixed')
})

test('NewDashboard renders single viewport branch and defers heavy below-the-fold widgets', () => {
  const dash = readRepo('app/new-dashboard/page.tsx')
  assert.ok(dash.includes('useIsDesktop()'), 'Must conditionally render mobile OR desktop tree')
  assert.ok(!dash.includes('block md:hidden space-y-4'), 'Must not mount duplicate mobile & desktop DOM trees simultaneously')
  assert.ok(dash.includes('DeferredSection'), 'Must defer heavy below-the-fold widgets')
  assert.ok(dash.includes('contentVisibility'), 'Must isolate offscreen category groups')
  assert.ok(!dash.includes("rel*='icon'"), 'Must not rewrite favicon links cleanly causing redundant /logo.png fetches')
})
