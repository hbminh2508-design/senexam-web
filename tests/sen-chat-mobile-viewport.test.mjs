import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import ts from 'typescript'

test('the mobile chat viewport follows keyboard height, pan and dismissal', () => {
  const source = readFileSync(new URL('../components/chat/ChatMobileViewport.tsx', import.meta.url), 'utf8')
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  })
  const viewport = Object.assign(new EventTarget(), { height: 700, offsetTop: 0, scale: 1 })
  const window = Object.assign(new EventTarget(), { visualViewport: viewport })
  const document = { documentElement: { clientHeight: 700 } }
  const properties = new Map()
  const attributes = new Set()
  const frame = Object.assign(new EventTarget(), {
    style: { setProperty: (name, value) => properties.set(name, value) },
    toggleAttribute(name, present) {
      if (present) attributes.add(name)
      else attributes.delete(name)
    },
  })
  let scheduled
  let cleanup
  const resolve = (name) => name === 'react' ? {
    useRef: () => ({ current: frame }),
    useLayoutEffect: (effect) => { cleanup = effect() },
  } : { jsx: () => null }
  const exports = {}
  const load = new Function('exports', 'require', 'window', 'document', 'performance', 'requestAnimationFrame', 'cancelAnimationFrame', outputText)
  load(exports, resolve, window, document, { now: () => 0 }, (callback) => { scheduled = callback; return 1 }, () => { scheduled = undefined })
  exports.default({ children: null })

  const check = (top, height, keyboardOpen) => {
    assert.equal(properties.get('--sen-chat-viewport-top'), top + 'px')
    assert.equal(properties.get('--sen-chat-viewport-height'), height + 'px')
    assert.equal(attributes.has('data-sen-chat-keyboard-open'), keyboardOpen)
  }
  check(0, 700, false)

  // Safari can report a pan before publishing the new height.
  viewport.offsetTop = 210
  viewport.dispatchEvent(new Event('scroll'))
  check(0, 700, false)

  frame.dispatchEvent(new Event('focusin'))
  viewport.height = 330
  scheduled(16)
  check(210, 330, true)

  viewport.offsetTop = 166
  viewport.dispatchEvent(new Event('scroll'))
  check(166, 330, true)

  viewport.height = 700
  viewport.dispatchEvent(new Event('resize'))
  check(0, 700, false)

  cleanup()
  viewport.height = 300
  viewport.dispatchEvent(new Event('resize'))
  check(0, 700, false)
  assert.equal(scheduled, undefined)
})
