import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { customerId, canSize, quantity, notes } = await request.json()

    // Calculate total amount
    const pricePerCan = canSize === 'LITERS_20' ? 40 : 60
    const totalAmount = pricePerCan * quantity

    // Create order
    const order = await db.order.create({
      data: {
        customerId,
        canSize,
        quantity,
        totalAmount,
        notes,
        status: 'PENDING'
      },
      include: {
        customer: true
      }
    })

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Create order error:', error)
    return NextResponse.json({ 
      error: 'Failed to create order' 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const area = searchParams.get('area')
    const customerId = searchParams.get('customerId')

    const where: any = {}
    if (status) where.status = status
    if (customerId) where.customerId = customerId

    const orders = await db.order.findMany({
      where,
      include: {
        customer: true,
        delivery: true,
        payments: true
      },
      orderBy: { createdAt: 'desc' }
    })

    // Filter by area if specified
    const filteredOrders = area 
      ? orders.filter(order => order.customer.area === area)
      : orders

    return NextResponse.json({ orders: filteredOrders })
  } catch (error) {
    console.error('Get orders error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch orders' 
    }, { status: 500 })
  }
}