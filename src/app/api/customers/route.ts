import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const area = searchParams.get('area')

    const customers = await db.user.findMany({
      where: {
        role: 'CUSTOMER',
        isActive: true,
        ...(area && { area })
      },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        payments: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      },
      orderBy: { name: 'asc' }
    })

    // Calculate customer statistics
    const customersWithStats = customers.map(customer => ({
      ...customer,
      totalOrders: customer.orders.length,
      totalSpent: customer.orders.reduce((sum, order) => sum + order.totalAmount, 0),
      pendingPayments: customer.payments.filter(payment => payment.status === 'PENDING').length,
      lastOrder: customer.orders[0] || null
    }))

    // Get unique areas
    const areas = await db.user.findMany({
      where: { role: 'CUSTOMER' },
      select: { area: true },
      distinct: ['area']
    })

    return NextResponse.json({ 
      customers: customersWithStats,
      areas: areas.map(a => a.area).filter(Boolean)
    })
  } catch (error) {
    console.error('Get customers error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch customers' 
    }, { status: 500 })
  }
}