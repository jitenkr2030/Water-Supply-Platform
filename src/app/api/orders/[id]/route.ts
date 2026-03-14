import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { status } = await request.json()
    const orderId = params.id

    // Update order status
    const order = await db.order.update({
      where: { id: orderId },
      data: { status },
      include: {
        customer: true,
        delivery: true,
        payments: true
      }
    })

    // If order is assigned to delivery, create delivery record
    if (status === 'ASSIGNED' && !order.delivery) {
      await db.delivery.create({
        data: {
          orderId,
          deliveryBoy: 'Auto-assigned',
          status: 'ASSIGNED'
        }
      })
    }

    // If order is delivered, update delivery status
    if (status === 'DELIVERED' && order.delivery) {
      await db.delivery.update({
        where: { orderId },
        data: {
          status: 'DELIVERED',
          deliveredAt: new Date()
        }
      })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Update order error:', error)
    return NextResponse.json({ 
      error: 'Failed to update order' 
    }, { status: 500 })
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await db.order.findUnique({
      where: { id: params.id },
      include: {
        customer: true,
        delivery: true,
        payments: true
      }
    })

    if (!order) {
      return NextResponse.json({ 
        error: 'Order not found' 
      }, { status: 404 })
    }

    return NextResponse.json({ order })
  } catch (error) {
    console.error('Get order error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch order' 
    }, { status: 500 })
  }
}