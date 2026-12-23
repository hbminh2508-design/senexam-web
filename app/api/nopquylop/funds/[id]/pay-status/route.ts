import { NextResponse } from 'next/server'
import { getFundById, updateStudentPayment } from '@/lib/nopQuyLopStore'
import { getSupabaseAdmin } from '@/lib/supabaseAdmin'
import { getPayosPaymentInfo } from '@/lib/payos'
import { fulfillClassFundOrder } from '@/lib/payosFulfillment'

export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const code = searchParams.get('code')
    const studentId = searchParams.get('studentId')
    const queryPayosOrderCode = searchParams.get('payosOrderCode')

    if (!code && !studentId && !queryPayosOrderCode) {
      return NextResponse.json({ error: 'Thiếu mã thanh toán hoặc ID sinh viên' }, { status: 400 })
    }

    const supabaseAdmin = getSupabaseAdmin()
    let order: any = null

    // 1. Kiểm tra đơn hàng trong bảng class_fund_payments (Supabase)
    if (code || queryPayosOrderCode) {
      try {
        const cleanCode = code ? code.replace(/-/g, '') : ''
        const filters: string[] = []
        if (queryPayosOrderCode) filters.push(`sepay_id.eq.payos:${queryPayosOrderCode}`)
        if (code) filters.push(`order_code.eq.${code}`)
        if (cleanCode && cleanCode !== code) filters.push(`order_code.eq.${cleanCode}`)

        const { data } = await supabaseAdmin
          .from('class_fund_payments')
          .select('*')
          .or(filters.join(','))
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        order = data || null

        if (order && order.status === 'paid') {
          return NextResponse.json({
            paid: true,
            status: 'paid',
            paidAt: order.paid_at,
            payosRef: order.sepay_id,
            studentId: order.student_id,
          })
        }
      } catch (err: any) {
        console.warn('Lỗi kiểm tra class_fund_payments:', err?.message)
      }
    }

    // 2. Đối soát trực tiếp với PayOS API (chạy ngay cả khi class_fund_payments chưa có bản ghi)
    const payosOrderCode =
      queryPayosOrderCode ||
      (order && typeof order.sepay_id === 'string' && order.sepay_id.startsWith('payos:')
        ? order.sepay_id.slice(6)
        : '')

    if (payosOrderCode) {
      try {
        const info = await getPayosPaymentInfo(payosOrderCode, 'nopquylop')
        const isPaidOnPayos =
          info &&
          (info.status === 'PAID' || (info.amount > 0 && info.amountPaid >= info.amount))

        if (isPaidOnPayos) {
          if (order) {
            await fulfillClassFundOrder(supabaseAdmin, order, {
              payosOrderCode,
              amount: info.amountPaid || info.amount,
              description: code || order.order_code,
              rawPayload: info.raw,
            })
          } else if (studentId) {
            await updateStudentPayment(id, studentId, true, code || `payos:${payosOrderCode}`)
          } else {
            const fund = await getFundById(id)
            const matched = fund?.students?.find(
              (s) => code && s.paymentCode?.replace(/-/g, '') === code.replace(/-/g, '')
            )
            if (matched) {
              await updateStudentPayment(id, matched.id, true, code || `payos:${payosOrderCode}`)
            }
          }

          return NextResponse.json({
            paid: true,
            status: 'paid',
            paidAt: new Date().toISOString(),
            payosRef: `payos:${payosOrderCode}`,
            studentId: order?.student_id || studentId || null,
          })
        }
      } catch (err: any) {
        console.warn('Lỗi đối soát trực tiếp PayOS:', err?.message)
      }
    }

    // 2. Kiểm tra trong danh sách sinh viên của quỹ
    const fund = await getFundById(id)
    if (fund && Array.isArray(fund.students)) {
      const student = fund.students.find(
        (s) =>
          (code && s.paymentCode === code) ||
          (studentId && (s.id === studentId || s.mssv === studentId))
      )

      if (student) {
        return NextResponse.json({
          paid: Boolean(student.paid),
          status: student.paid ? 'paid' : (student.verificationStatus || 'pending'),
          verificationStatus: student.verificationStatus,
          verificationError: student.verificationError,
          paidAt: student.paidAt,
          studentId: student.id,
        })
      }
    }

    return NextResponse.json({
      paid: false,
      status: 'pending',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Lỗi kiểm tra trạng thái thanh toán' }, { status: 500 })
  }
}
