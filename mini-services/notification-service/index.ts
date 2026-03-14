import { createServer } from 'http'
import { Server as SocketIOServer } from 'socket.io'

const PORT = 3001
const server = createServer()
const io = new SocketIOServer(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
})

// Store connected users and their roles
const connectedUsers = new Map<string, { socketId: string, role: string, userId?: string }>()

io.on('connection', (socket) => {
  console.log('User connected:', socket.id)

  // Handle user authentication
  socket.on('authenticate', (data: { role: string, userId?: string }) => {
    connectedUsers.set(socket.id, { socketId: socket.id, ...data })
    socket.join(data.role)
    console.log(`User ${socket.id} authenticated as ${data.role}`)
  })

  // Handle new order notifications
  socket.on('new_order', (orderData: any) => {
    // Notify all admins
    io.to('ADMIN').emit('order_notification', {
      type: 'NEW_ORDER',
      message: `New order received from ${orderData.customerName}`,
      order: orderData,
      timestamp: new Date().toISOString()
    })
  })

  // Handle order status updates
  socket.on('order_status_update', (data: { orderId: string, status: string, customerId?: string }) => {
    // Notify customer if order is delivered
    if (data.status === 'DELIVERED' && data.customerId) {
      const customerSocket = Array.from(connectedUsers.values())
        .find(user => user.userId === data.customerId && user.role === 'CUSTOMER')
      
      if (customerSocket) {
        io.to(customerSocket.socketId).emit('delivery_notification', {
          type: 'ORDER_DELIVERED',
          message: 'Your water can has been delivered!',
          orderId: data.orderId,
          timestamp: new Date().toISOString()
        })
      }
    }

    // Notify admins about status changes
    io.to('ADMIN').emit('status_update', {
      type: 'STATUS_CHANGED',
      message: `Order #${data.orderId} status changed to ${data.status}`,
      orderId: data.orderId,
      status: data.status,
      timestamp: new Date().toISOString()
    })
  })

  // Handle payment reminders
  socket.on('payment_reminder', (data: { customerId: string, amount: number, orderId: string }) => {
    const customerSocket = Array.from(connectedUsers.values())
      .find(user => user.userId === data.customerId && user.role === 'CUSTOMER')
    
    if (customerSocket) {
      io.to(customerSocket.socketId).emit('payment_notification', {
        type: 'PAYMENT_DUE',
        message: `Payment of ₹${data.amount} due for order #${data.orderId}`,
        amount: data.amount,
        orderId: data.orderId,
        timestamp: new Date().toISOString()
      })
    }
  })

  // Handle delivery assignments
  socket.on('delivery_assigned', (data: { orderId: string, deliveryBoyId?: string }) => {
    // Notify delivery boys
    io.to('DELIVERY_BOY').emit('delivery_assignment', {
      type: 'NEW_DELIVERY',
      message: `New delivery assigned: Order #${data.orderId}`,
      orderId: data.orderId,
      timestamp: new Date().toISOString()
    })
  })

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id)
    connectedUsers.delete(socket.id)
  })
})

server.listen(PORT, () => {
  console.log(`Notification service running on port ${PORT}`)
})