import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const { mobile, name, address, area } = await request.json()

    // Check if user already exists
    const existingUser = await db.user.findUnique({
      where: { mobile }
    })

    if (existingUser) {
      return NextResponse.json({ 
        error: 'User already exists',
        user: existingUser
      }, { status: 400 })
    }

    // Create new user
    const user = await db.user.create({
      data: {
        mobile,
        name,
        address,
        area,
        role: 'CUSTOMER'
      }
    })

    return NextResponse.json({ user })
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json({ 
      error: 'Failed to register user' 
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const area = searchParams.get('area')

    const users = await db.user.findMany({
      where: {
        role: 'CUSTOMER',
        ...(area && { area })
      },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Get users error:', error)
    return NextResponse.json({ 
      error: 'Failed to fetch users' 
    }, { status: 500 })
  }
}