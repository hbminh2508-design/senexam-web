import { NextResponse } from 'next/server'
import { getFundById } from '@/lib/nopQuyLopStore'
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

    if (!code && !studentId) {
      return NextResponse.json({ error: 'Thiếu mã thanh toán hoặc ID sinh viên' }, { status: 400 })
    }

    // 1. Kiểm tra trạng thái đơn hàng trong bảng class_fund_payments (Supabase) + đối soát trực tiếp PayOS
    if (code) {
      try {
        const supabaseAdmin = getSupabaseAdmin()
        const { data: order } = await supabaseAdmin
          .from('class_fund_payments')
          .select('*')
          .eq('order_code', code)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (order && order.status === 'paid') {
          return NextResponse.json({
            paid: true,
            status: 'paid',
            paidAt: order.paid_at,
            payosRef: order.sepay_id,
            studentId: order.student_id,
          })
        }

        if (order && order.status === 'pending' && typeof order.sepay_id === 'string' && order.sepay_id.startsWith('payos:')) {
          const payosOrderCode = order.sepay_id.slice(6)
          const info = await getPayosPaymentInfo(payosOrderCode, 'nopquylop')
          if (info && info.status === 'PAID' && info.amountPaid >= order.amount_vnd) {
            await fulfillClassFundOrder(supabaseAdmin, order, {
              payosOrderCode,
              amount: info.amountPaid,
              description: code,
              rawPayload: info.raw,
            })
            return NextResponse.json({
              paid: true,
              status: 'paid',
              paidAt: new Date().toISOString(),
              payosRef: order.sepay_id,
              studentId: order.student_id,
            })
          }
        }
      } catch (err: any) {
        console.warn('Lỗi kiểm tra class_fund_payments:', err?.message)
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
