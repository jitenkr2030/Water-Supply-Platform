import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { orderId, customerId, amount, paymentMethod } = await request.json()

    // Create payment record
    const payment = await db.payment.create({
      data: {
        orderId,
        customerId,
        amount,
        paymentMethod,
        status: 'PENDING'
      },
      include: {
        order: {
          include: { customer: true }
        },
        customer: true
      }
    })

    return NextResponse.json({ payment })
  } catch (error) {
    console.error('Create payment error:', error)
    return NextResponse.json({ 
      error: 'Failed to create payment' 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const customerId = searchParams.get('customerId')

    const where: any = {}
    if (status) where.status = status
    if (customerId) where.customerId = customerId

    const payments = await db.payment.findMany({
      where,
      include: {
        order: {
          include: { customer: true }
        },
        customer: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({ payments })
  } catch (error) {
    console.error('Get payments error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch payments' 
    }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { paymentId, status } = await request.json()

    const payment = await db.payment.update({
      where: { id: paymentId },
      data: { 
        status,
        ...(status === 'PAID' && { paidAt: new Date() })
      },
      include: {
        order: {
          include: { customer: true }
        },
        customer: true
      }
    })

    return NextResponse.json({ payment })
  } catch (error) {
    console.error('Update payment error:', error)
    return NextResponse.json({ 
      error: 'Failed to update payment' 
    }, { status: 500 })
  }
}