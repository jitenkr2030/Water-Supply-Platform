'use client'

import { useState, useEffect } from 'react'
import { io } from 'socket.io-client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Phone, MapPin, Package, Truck, Users, CreditCard, Bell, History, BarChart3, Droplet } from 'lucide-react'

// Initialize Socket.IO client
let socket: any = null

const initializeSocket = () => {
  if (!socket) {
    socket = io('/?XTransformPort=3001')
  }
  return socket
}

interface User {
  id: string
  name: string
  mobile: string
  address: string
  area: string
  role: 'CUSTOMER' | 'ADMIN' | 'DELIVERY_BOY'
}

interface Order {
  id: string
  customerId: string
  canSize: 'LITERS_20' | 'LITERS_50'
  quantity: number
  totalAmount: number
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'ASSIGNED' | 'DELIVERED' | 'CANCELLED'
  createdAt: string
  customer?: User
}

export default function Home() {
  const [currentView, setCurrentView] = useState<'login' | 'register' | 'order' | 'admin' | 'delivery'>('login')
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [mobile, setMobile] = useState('')
  const [otp, setOtp] = useState('')
  const [showOtp, setShowOtp] = useState(false)
  const [orders, setOrders] = useState<Order[]>(mockOrders)
  const [selectedCanSize, setSelectedCanSize] = useState<'LITERS_20' | 'LITERS_50'>('LITERS_20')
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState('')
  const [notifications, setNotifications] = useState<any[]>([])

  // Mock data for demonstration
  const mockOrders: Order[] = [
    {
      id: '1',
      customerId: '1',
      canSize: 'LITERS_20',
      quantity: 2,
      totalAmount: 80,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      customer: {
        id: '1',
        name: 'Rahul Sharma',
        mobile: '9876543210',
        address: '123 Main Street, Apt 4B',
        area: 'Downtown',
        role: 'CUSTOMER'
      }
    },
    {
      id: '2',
      customerId: '2',
      canSize: 'LITERS_50',
      quantity: 1,
      totalAmount: 60,
      status: 'ACCEPTED',
      createdAt: new Date().toISOString(),
      customer: {
        id: '2',
        name: 'Priya Patel',
        mobile: '9876543211',
        address: '456 Oak Avenue',
        area: 'Uptown',
        role: 'CUSTOMER'
      }
    }
  ]

  // Initialize socket connection
  useEffect(() => {
    const socketInstance = initializeSocket()
    
    socketInstance.on('order_notification', (notification: any) => {
      setNotifications(prev => [notification, ...prev].slice(0, 5))
    })
    
    socketInstance.on('delivery_notification', (notification: any) => {
      setNotifications(prev => [notification, ...prev].slice(0, 5))
      alert(notification.message)
    })
    
    socketInstance.on('status_update', (notification: any) => {
      setNotifications(prev => [notification, ...prev].slice(0, 5))
    })
    
    return () => {
      socketInstance.disconnect()
    }
  }, [])

  // Authenticate with socket when user logs in
  useEffect(() => {
    if (currentUser && socket) {
      socket.emit('authenticate', {
        role: currentUser.role,
        userId: currentUser.id
      })
    }
  }, [currentUser])
  return null

  const handleLogin = () => {
    if (mobile.length === 10) {
      setShowOtp(true)
    }
  }

  const handleVerifyOtp = () => {
    if (otp === '1234') {
      const user: User = {
        id: '1',
        name: 'Demo User',
        mobile: mobile,
        address: 'Demo Address',
        area: 'Demo Area',
        role: mobile.includes('999') ? 'ADMIN' : mobile.includes('888') ? 'DELIVERY_BOY' : 'CUSTOMER'
      }
      setCurrentUser(user)
      if (user.role === 'ADMIN') {
        setCurrentView('admin')
      } else if (user.role === 'DELIVERY_BOY') {
        setCurrentView('delivery')
      } else {
        setCurrentView('order')
      }
    }
  }

  const handlePlaceOrder = async () => {
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: currentUser?.id,
          canSize: selectedCanSize,
          quantity: quantity,
          notes: notes
        })
      })
      
      if (response.ok) {
        const { order } = await response.json()
        setOrders([order, ...orders])
        
        // Send notification via socket
        if (socket) {
          socket.emit('new_order', {
            orderId: order.id,
            customerName: currentUser?.name,
            canSize: selectedCanSize,
            quantity: quantity
          })
        }
        
        alert('Order placed successfully!')
        setQuantity(1)
        setNotes('')
      } else {
        alert('Failed to place order')
      }
    } catch (error) {
      console.error('Order error:', error)
      alert('Failed to place order')
    }
  }

  const handleUpdateOrderStatus = async (orderId: string, status: Order['status']) => {
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      })
      
      if (response.ok) {
        const { order } = await response.json()
        setOrders(orders.map(o => o.id === orderId ? order : o))
        
        // Send notification via socket
        if (socket) {
          socket.emit('order_status_update', {
            orderId: orderId,
            status: status,
            customerId: order.customerId
          })
          
          if (status === 'ASSIGNED') {
            socket.emit('delivery_assigned', {
              orderId: orderId
            })
          }
        }
      } else {
        alert('Failed to update order status')
      }
    } catch (error) {
      console.error('Update order error:', error)
      alert('Failed to update order status')
    }
  }

  const getStatusColor = (status: Order['status']) => {
    switch (status) {
      case 'PENDING': return 'bg-yellow-100 text-yellow-800'
      case 'ACCEPTED': return 'bg-blue-100 text-blue-800'
      case 'REJECTED': return 'bg-red-100 text-red-800'
      case 'ASSIGNED': return 'bg-purple-100 text-purple-800'
      case 'DELIVERED': return 'bg-green-100 text-green-800'
      case 'CANCELLED': return 'bg-gray-100 text-gray-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  if (currentView === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <Droplet className="h-12 w-12 text-blue-600" />
            </div>
            <CardTitle className="text-2xl font-bold text-blue-900">Water Supply Platform</CardTitle>
            <CardDescription>20L & 50L Can Delivery Service</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="mobile">Mobile Number</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="mobile"
                  type="tel"
                  placeholder="Enter 10-digit mobile number"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="pl-10"
                  maxLength={10}
                />
              </div>
            </div>
            
            {!showOtp ? (
              <Button onClick={handleLogin} className="w-full" disabled={mobile.length !== 10}>
                Send OTP
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="otp">Enter OTP</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 4-digit OTP"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    maxLength={4}
                  />
                  <p className="text-sm text-gray-500">Demo OTP: 1234</p>
                </div>
                <Button onClick={handleVerifyOtp} className="w-full" disabled={otp.length !== 4}>
                  Verify & Login
                </Button>
                <Button variant="outline" onClick={() => setShowOtp(false)} className="w-full">
                  Back
                </Button>
              </div>
            )}
            
            <div className="text-center text-sm text-gray-500">
              <p>Demo Numbers:</p>
              <p>Customer: 9876543210</p>
              <p>Admin: 9999999999</p>
              <p>Delivery: 8888888888</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (currentView === 'order' && currentUser) {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-3">
                <Droplet className="h-8 w-8 text-blue-600" />
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">Water Supply</h1>
                  <p className="text-sm text-gray-500">Welcome, {currentUser.name}</p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setCurrentView('login')}>
                Logout
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Order Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Place New Order
                </CardTitle>
                <CardDescription>Select can size and quantity</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Can Size</Label>
                  <Select value={selectedCanSize} onValueChange={(value: 'LITERS_20' | 'LITERS_50') => setSelectedCanSize(value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LITERS_20">20 Liters Can - ₹40</SelectItem>
                      <SelectItem value="LITERS_50">50 Liters Can - ₹60</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Quantity</Label>
                  <Input
                    type="number"
                    min="1"
                    max="10"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Delivery Notes (Optional)</Label>
                  <Textarea
                    placeholder="Any special instructions..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </div>

                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-2">
                    <span>Subtotal:</span>
                    <span>₹{(selectedCanSize === 'LITERS_20' ? 40 : 60) * quantity}</span>
                  </div>
                  <div className="flex justify-between items-center font-semibold text-lg">
                    <span>Total Amount:</span>
                    <span>₹{(selectedCanSize === 'LITERS_20' ? 40 : 60) * quantity}</span>
                  </div>
                </div>

                <Button onClick={handlePlaceOrder} className="w-full" size="lg">
                  Place Order
                </Button>
              </CardContent>
            </Card>

            {/* Order History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Your Orders
                </CardTitle>
                <CardDescription>Track your delivery status</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {orders.filter(order => order.customerId === currentUser.id).map((order) => (
                    <div key={order.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{order.canSize === 'LITERS_20' ? '20L' : '50L'} Can x {order.quantity}</p>
                          <p className="text-sm text-gray-500">Order #{order.id}</p>
                        </div>
                        <div className="text-right space-y-2">
                          <Badge className={getStatusColor(order.status)}>
                            {order.status}
                          </Badge>
                          <p className="font-semibold">₹{order.totalAmount}</p>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-500">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </span>
                        {order.status === 'DELIVERED' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleQuickReorder(order)}
                          >
                            Quick Reorder
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {orders.filter(order => order.customerId === currentUser.id).length === 0 && (
                    <p className="text-center text-gray-500 py-8">No orders yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    )
  }

  if (currentView === 'admin') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-3">
                <Droplet className="h-8 w-8 text-blue-600" />
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">Admin Dashboard</h1>
                  <p className="text-sm text-gray-500">Manage orders and deliveries</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Button variant="outline" size="sm" className="relative">
                    <Bell className="h-4 w-4" />
                    {notifications.length > 0 && (
                      <Badge className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                        {notifications.length}
                      </Badge>
                    )}
                  </Button>
                </div>
                <Button variant="outline" onClick={() => setCurrentView('login')}>
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Tabs defaultValue="overview" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="orders">Orders</TabsTrigger>
              <TabsTrigger value="customers">Customers</TabsTrigger>
              <TabsTrigger value="payments">Payments</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Orders</p>
                        <p className="text-2xl font-bold">{orders.length}</p>
                      </div>
                      <Package className="h-8 w-8 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Pending</p>
                        <p className="text-2xl font-bold">{orders.filter(o => o.status === 'PENDING').length}</p>
                      </div>
                      <BarChart3 className="h-8 w-8 text-yellow-600" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Delivered</p>
                        <p className="text-2xl font-bold">{orders.filter(o => o.status === 'DELIVERED').length}</p>
                      </div>
                      <Truck className="h-8 w-8 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Revenue</p>
                        <p className="text-2xl font-bold">₹{orders.reduce((sum, o) => sum + o.totalAmount, 0)}</p>
                      </div>
                      <CreditCard className="h-8 w-8 text-purple-600" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="orders">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Customer Orders
                  </CardTitle>
                  <CardDescription>Manage all customer orders</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {orders.map((order) => (
                      <div key={order.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex justify-between items-start">
                          <div className="space-y-1">
                            <p className="font-medium">{order.customer?.name}</p>
                            <p className="text-sm text-gray-500 flex items-center gap-1">
                              <Phone className="h-3 w-3" />
                              {order.customer?.mobile}
                            </p>
                            <p className="text-sm text-gray-500 flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {order.customer?.address}, {order.customer?.area}
                            </p>
                          </div>
                          <div className="text-right space-y-2">
                            <Badge className={getStatusColor(order.status)}>
                              {order.status}
                            </Badge>
                            <p className="font-semibold">₹{order.totalAmount}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-gray-600">
                            {order.canSize === 'LITERS_20' ? '20L' : '50L'} Can x {order.quantity}
                          </span>
                          <div className="flex gap-2">
                            {order.status === 'PENDING' && (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => handleUpdateOrderStatus(order.id, 'ACCEPTED')}
                                >
                                  Accept
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => handleUpdateOrderStatus(order.id, 'REJECTED')}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                            {order.status === 'ACCEPTED' && (
                              <Button
                                size="sm"
                                onClick={() => handleUpdateOrderStatus(order.id, 'ASSIGNED')}
                              >
                                Assign Delivery
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="customers">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Area-wise Customers
                  </CardTitle>
                  <CardDescription>View customers by delivery areas</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {['Downtown', 'Uptown', 'Suburb', 'Industrial', 'Commercial'].map((area) => {
                      const areaCustomers = orders.filter(o => o.customer?.area === area).map(o => o.customer).filter(Boolean)
                      const uniqueCustomers = Array.from(new Set(areaCustomers.map(c => c?.id))).map(id => areaCustomers.find(c => c?.id === id)).filter(Boolean)
                      
                      return (
                        <Card key={area} className="border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-lg">{area}</CardTitle>
                            <p className="text-sm text-gray-500">{uniqueCustomers.length} customers</p>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                              {uniqueCustomers.slice(0, 3).map((customer) => (
                                <div key={customer?.id} className="text-sm">
                                  <p className="font-medium">{customer?.name}</p>
                                  <p className="text-gray-500">{customer?.mobile}</p>
                                </div>
                              ))}
                              {uniqueCustomers.length > 3 && (
                                <p className="text-sm text-gray-500">+{uniqueCustomers.length - 3} more</p>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="payments">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Payment Tracking
                  </CardTitle>
                  <CardDescription>Manage customer payments</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {orders.map((order) => (
                      <div key={order.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-medium">{order.customer?.name}</p>
                            <p className="text-sm text-gray-500">Order #{order.id}</p>
                            <p className="text-sm text-gray-500">{order.canSize === 'LITERS_20' ? '20L' : '50L'} Can x {order.quantity}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">₹{order.totalAmount}</p>
                            <Badge variant={order.status === 'DELIVERED' ? 'default' : 'secondary'}>
                              {order.status === 'DELIVERED' ? 'Ready to Pay' : 'Pending'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    )
  }

  if (currentView === 'delivery') {
    const todayOrders = orders.filter(order => 
      order.status === 'ASSIGNED' || order.status === 'IN_PROGRESS'
    )

    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-white shadow-sm border-b">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center space-x-3">
                <Droplet className="h-8 w-8 text-blue-600" />
                <div>
                  <h1 className="text-xl font-semibold text-gray-900">Delivery Dashboard</h1>
                  <p className="text-sm text-gray-500">Today's deliveries</p>
                </div>
              </div>
              <Button variant="outline" onClick={() => setCurrentView('login')}>
                Logout
              </Button>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Truck className="h-5 w-5" />
                Delivery Schedule
              </CardTitle>
              <CardDescription>Complete today's deliveries</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {todayOrders.map((order) => (
                  <div key={order.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="space-y-1">
                        <p className="font-medium">{order.customer?.name}</p>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {order.customer?.mobile}
                        </p>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {order.customer?.address}, {order.customer?.area}
                        </p>
                      </div>
                      <div className="text-right space-y-2">
                        <Badge className={getStatusColor(order.status)}>
                          {order.status}
                        </Badge>
                        <p className="font-semibold">₹{order.totalAmount}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600">
                        {order.canSize === 'LITERS_20' ? '20L' : '50L'} Can x {order.quantity}
                      </span>
                      <Button
                        size="sm"
                        onClick={() => handleUpdateOrderStatus(order.id, 'DELIVERED')}
                        disabled={order.status === 'DELIVERED'}
                      >
                        Mark as Delivered
                      </Button>
                    </div>
                  </div>
                ))}
                {todayOrders.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No deliveries for today</p>
                )}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const handleQuickReorder = (order: Order) => {
    setSelectedCanSize(order.canSize)
    setQuantity(order.quantity)
    setNotes(order.notes || '')
    alert('Order details loaded! You can now place the order.')
  }

  return null
}