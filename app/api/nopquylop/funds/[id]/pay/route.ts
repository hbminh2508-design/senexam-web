import { NextResponse } from 'next/server'
import { getFundById, normalizeVietnamese } from '@/lib/nopQuyLopStore'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { buildVietQrUrl } from '@/lib/vipMembership'
import { getNopQuyBankConfig } from '@/lib/vietQrHelper'
import { createPayosPaymentLink, generatePayosOrderCode, getPayosConfig } from '@/lib/payos'

export const dynamic = 'force-dynamic'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const fund = await getFundById(id)

    if (!fund) {
      return NextResponse.json({ error: 'Không tìm thấy quỹ lớp này' }, { status: 404 })
    }

    const body = await request.json()
    const rawInput = String(body?.query || body?.name || body?.mssv || '').trim()
    const inputName = String(body?.name || '').trim()
    const inputMssv = String(body?.mssv || '').trim()

    if (!rawInput && !inputName && !inputMssv) {
      return NextResponse.json(
        { error: 'Vui lòng nhập Họ và Tên hoặc Mã số sinh viên (MSSV) để xác nhận nộp tiền' },
        { status: 400 }
      )
    }

    const normRaw = normalizeVietnamese(rawInput)
    const normName = normalizeVietnamese(inputName)
    const normMssv = normalizeVietnamese(inputMssv)

    const isTestFund = Boolean((fund as any).isTestFund || fund.id === 'quy-test-hoang-binh-minh' || fund.id.includes('test'))

    // Nhận diện 1 trong 2: Họ và tên HOẶC MSSV
    let matchedStudent = fund.students.find((s) => {
      const studentNormName = normalizeVietnamese(s.name)
      const studentMssv = s.mssv ? normalizeVietnamese(s.mssv) : ''

      // So khớp qua MSSV nếu có
      if (studentMssv && (studentMssv === normRaw || (normMssv && studentMssv === normMssv))) {
        return true
      }

      // So khớp qua Họ và Tên chính xác
      if (studentNormName === normRaw || (normName && studentNormName === normName)) {
        return true
      }

      // So khớp qua tên nếu người dùng nhập có đảo vị trí hoặc chứa họ tên đầy đủ
      if (normName && normName.length >= 4 && (studentNormName.includes(normName) || normName.includes(studentNormName))) {
        return true
      }

      if (normRaw && normRaw.length >= 4 && (studentNormName.includes(normRaw) || normRaw.includes(studentNormName))) {
        return true
      }

      return false
    })

    // Nếu không khớp cả 2: Đối với Quỹ Test cho phép tự động thêm tester để nộp vô hạn lần
    if (!matchedStudent) {
      if (isTestFund) {
        matchedStudent = {
          id: 'tester-' + Math.random().toString(36).substring(2, 8),
          name: rawInput || inputName || 'Hoàng Bình Minh',
          mssv: inputMssv || 'ADMIN-TEST',
          paid: false,
        }
        fund.students.push(matchedStudent)
      } else {
        return NextResponse.json(
          {
            error: 'Không tìm thấy thông tin của bạn trong danh sách lớp ME2. Vui lòng kiểm tra lại chính xác Họ & Tên hoặc MSSV!',
            isNotFound: true,
          },
          { status: 400 }
        )
      }
    }

    // Đã nộp rồi thì thông báo (TRỪ KHI LÀ QUỸ TEST CÓ SỐ LẦN NỘP VÔ HẠN)
    if (matchedStudent.paid && !isTestFund) {
      return NextResponse.json({
        student: matchedStudent,
        alreadyPaid: true,
        message: `Sinh viên "${matchedStudent.name}" (${matchedStudent.mssv || 'ME2'}) đã hoàn thành nộp tiền vào lúc ${matchedStudent.paidAt ? new Date(matchedStudent.paidAt).toLocaleDateString('vi-VN') : 'trước đó'}. Cảm ơn bạn!`,
      })
    }

    // Sinh mã nộp tiền hoặc giữ nguyên mã cũ nếu còn trong thời gian chờ giao dịch (10 phút)
    const TEN_MINUTES_MS = 10 * 60 * 1000
    const now = Date.now()
    const existingCode = matchedStudent.paymentCode
    const existingCreatedAt = (matchedStudent as any).paymentCodeCreatedAt || 0
    const isCodeStillValid = Boolean(
      existingCode &&
      existingCreatedAt &&
      now - existingCreatedAt < TEN_MINUTES_MS
    )

    let paymentCode = existingCode
    let codeCreatedAt = existingCreatedAt

    if (!isCodeStillValid || !paymentCode) {
      const randSuffix = Math.random().toString(36).substring(2, 6).toUpperCase()
      const studentTag = matchedStudent.mssv
        ? matchedStudent.mssv.replace(/[^A-Za-z0-9]/g, '')
        : `SV${String(matchedStudent.id).replace(/[^A-Za-z0-9]/g, '')}`
      paymentCode = isTestFund ? `TESTMINH${randSuffix}` : `ME2${studentTag}${randSuffix}`.slice(0, 22)
      codeCreatedAt = now
      matchedStudent.paymentCode = paymentCode
      ;(matchedStudent as any).paymentCodeCreatedAt = codeCreatedAt
    }

    const sessionExpiresAt = codeCreatedAt + TEN_MINUTES_MS

    const bankConfig = getNopQuyBankConfig(fund)
    let bankBin = bankConfig.bankBin
    let accountNo = bankConfig.accountNo
    let accountName = bankConfig.accountName
    const bankName = bankConfig.bankName
    let transferNote = paymentCode
    let qrUrl = buildVietQrUrl({
      bankBin,
      accountNo,
      accountName,
      amountVnd: fund.amountPerPerson,
      addInfo: transferNote,
    })
    let checkoutUrl = ''
    let payosOrderCode: number | null = null
    let payosConfigured = Boolean(getPayosConfig('nopquylop'))

    if (payosConfigured) {
      const origin = new URL(request.url).origin
      const returnUrl = `${origin}/nopquylop/${fund.id}?paid=1&code=${encodeURIComponent(paymentCode)}`
      const cancelUrl = `${origin}/nopquylop/${fund.id}?cancelled=1`
      const numericOrderCode = generatePayosOrderCode()
      const payos = await createPayosPaymentLink({
        channel: 'nopquylop',
        orderCode: numericOrderCode,
        amount: fund.amountPerPerson,
        description: paymentCode.slice(0, 25),
        returnUrl,
        cancelUrl,
        expiredAt: Math.floor(sessionExpiresAt / 1000),
        buyerName: matchedStudent.name,
      })
      payosOrderCode = payos.orderCode
      checkoutUrl = payos.checkoutUrl
      if (payos.bin) bankBin = payos.bin
      if (payos.accountNumber) accountNo = payos.accountNumber
      if (payos.accountName) accountName = payos.accountName
      if (payos.description) transferNote = payos.description
      qrUrl =
        payos.qrUrl ||
        buildVietQrUrl({
          bankBin,
          accountNo,
          accountName,
          amountVnd: fund.amountPerPerson,
          addInfo: transferNote,
        })
    }

    // Lưu đơn nộp tiền vào cơ sở dữ liệu Supabase để đối soát webhook PayOS chống gian lận
    try {
      const supabaseAdmin = getSupabaseAdmin()
      await supabaseAdmin.from('class_fund_payments').insert({
        fund_id: fund.id,
        student_id: matchedStudent.id,
        student_name: matchedStudent.name,
        mssv: matchedStudent.mssv || '',
        order_code: paymentCode,
        amount_vnd: fund.amountPerPerson,
        status: 'pending',
        sepay_id: payosOrderCode ? `payos:${payosOrderCode}` : null,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
      })
    } catch (saveErr: any) {
      console.warn('Lỗi lưu class_fund_payments:', saveErr?.message)
    }

    // Cập nhật paymentCode vào hồ sơ sinh viên
    matchedStudent.paymentCode = paymentCode

    return NextResponse.json({
      success: true,
      provider: 'payos',
      payosConfigured,
      payosOrderCode,
      checkoutUrl,
      student: matchedStudent,
      paymentCode,
      qrUrl,
      amount: fund.amountPerPerson,
      bankBin,
      bankName,
      bankAccount: accountNo,
      accountName,
      transferNote,
      sessionExpiresAt,
      isReusedCode: isCodeStillValid,
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi xử lý sinh mã nộp tiền' }, { status: 500 })
  }
}
