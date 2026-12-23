import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import ts from 'typescript'

const ROOT = process.cwd()

function loadTs(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), 'utf8')
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      esModuleInterop: true,
    },
  })
  const mod = { exports: {} }
  const fn = new Function('module', 'exports', 'require', outputText)
  fn(mod, mod.exports, (id) => (id === 'crypto' ? crypto : {}))
  return mod.exports
}

const payos = loadTs('lib/payos.ts')

test('PayOS: generatePayosOrderCode produces valid positive integer', () => {
  const code = payos.generatePayosOrderCode()
  assert.equal(typeof code, 'number')
  assert.ok(Number.isSafeInteger(code) && code > 0)
})

test('PayOS: signPayosCreatePayment and verifyPayosWebhookSignature validate HMAC-SHA256', () => {
  const checksumKey = 'test_checksum_key_123456'
  const sig = payos.signPayosCreatePayment(
    {
      amount: 100000,
      cancelUrl: 'https://senexam.me/cancel',
      description: 'ME2-25024004-ABCD',
      orderCode: 123456789012,
      returnUrl: 'https://senexam.me/return',
    },
    checksumKey
  )
  assert.equal(sig.length, 64)

  const webhookData = {
    orderCode: 123456789012,
    amount: 100000,
    description: 'ME2-25024004-ABCD',
    accountNumber: '00222085',
    reference: 'FT26123456',
    code: '00',
    desc: 'success',
  }
  const validSig = crypto
    .createHmac('sha256', checksumKey)
    .update(payos.buildPayosWebhookQueryString(webhookData))
    .digest('hex')

  assert.equal(payos.verifyPayosWebhookSignature(webhookData, validSig, checksumKey), true)
  assert.equal(payos.verifyPayosWebhookSignature({ ...webhookData, amount: 1 }, validSig, checksumKey), false)
  assert.equal(payos.verifyPayosWebhookSignature(webhookData, '0'.repeat(64), checksumKey), false)
})

test('NopQuyLop: hero stats banner removed and FileText imported to prevent Mở quỹ mới crash', () => {
  const pageSrc = fs.readFileSync(path.join(ROOT, 'app/nopquylop/page.tsx'), 'utf8')
  assert.ok(pageSrc.includes('FileText,'), 'FileText must be imported from lucide-react')
  assert.ok(!pageSrc.includes('Trang dành cho việc thu quỹ ME 2'), 'Old hero banner should be removed')
  assert.ok(!pageSrc.includes('Số Đợt Thu Quỹ'), 'Old hero stats grid should be removed')
})

test('Payment migration: SePay & legacy bill-proof verification are decommissioned (410) and PayOS is active', () => {
  const sepaySrc = fs.readFileSync(path.join(ROOT, 'app/api/vip/sepay-webhook/route.ts'), 'utf8')
  assert.ok(sepaySrc.includes('410'))
  const proofSrc = fs.readFileSync(path.join(ROOT, 'app/api/nopquylop/funds/[id]/verify-proof/route.ts'), 'utf8')
  assert.ok(proofSrc.includes('410'))
  assert.ok(fs.existsSync(path.join(ROOT, 'app/api/payment/payos-webhook/route.ts')))

  const homeSrc = fs.readFileSync(path.join(ROOT, 'app/nopquylop/page.tsx'), 'utf8')
  assert.ok(homeSrc.includes('9250 8200 7'))
  assert.ok(homeSrc.includes('HOANG BINH MINH'))
  assert.ok(!homeSrc.includes('TRAN DUY KHUONG'))
  assert.ok(!homeSrc.includes('00222085'))
})
