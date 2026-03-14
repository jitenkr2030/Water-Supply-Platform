# Drinking Water Supply Platform

A comprehensive water can delivery management system for 20L & 50L water cans with real-time order tracking, delivery management, and payment processing.

## 🚀 Features

### Customer Features
- **Mobile OTP Authentication** - Secure login with mobile number verification
- **Easy Water Ordering** - Quick selection of 20L or 50L cans with quantity
- **Order History** - View all past orders and current status
- **Quick Reorder** - One-click reorder from previous orders
- **Real-time Notifications** - Instant alerts for order status updates

### Admin Features
- **Dashboard Overview** - Real-time metrics for orders, revenue, and deliveries
- **Order Management** - Accept, reject, and assign orders to delivery boys
- **Customer Management** - Area-wise customer listing and management
- **Payment Tracking** - Monitor pending and completed payments
- **Delivery Analytics** - Track delivery performance and routes

### Delivery Boy Features
- **Delivery Schedule** - View assigned deliveries for the day
- **Status Updates** - Mark orders as delivered in real-time
- **Customer Information** - Access delivery addresses and contact details

## 🛠 Technology Stack

- **Frontend**: Next.js 16, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Next.js API Routes, Prisma ORM
- **Database**: SQLite
- **Real-time**: Socket.IO for notifications
- **UI Components**: Lucide Icons, shadcn/ui component library

## 📋 Installation & Setup

### Prerequisites
- Node.js 18+ 
- Bun package manager

### 1. Install Dependencies
```bash
bun install
```

### 2. Database Setup
```bash
bun run db:push
```

### 3. Start Notification Service
```bash
cd mini-services/notification-service
bun run dev &
```

### 4. Start Development Server
```bash
bun run dev
```

The application will be available at `http://localhost:3000`

## 🔐 Authentication

### Demo Login Credentials
- **Customer**: `9876543210` (OTP: `1234`)
- **Admin**: `9999999999` (OTP: `1234`)
- **Delivery Boy**: `8888888888` (OTP: `1234`)

### Login Flow
1. Enter mobile number
2. Enter OTP (1234 for demo)
3. System redirects based on user role

## 📱 User Interface

### Customer Portal
- **Order Placement**: Select can size (20L/50L), quantity, and delivery notes
- **Order Tracking**: Real-time status updates from pending to delivered
- **Quick Reorder**: One-click reorder from order history

### Admin Dashboard
- **Overview Tab**: Key metrics and KPIs
- **Orders Tab**: Manage all customer orders
- **Customers Tab**: Area-wise customer management  
- **Payments Tab**: Payment tracking and status

### Delivery Dashboard
- **Today's Deliveries**: Assigned orders for the day
- **Status Updates**: Mark orders as delivered
- **Customer Details**: Contact information and addresses

## 🔄 Order Workflow

1. **Customer places order** → Status: PENDING
2. **Admin reviews order** → Status: ACCEPTED/REJECTED
3. **Admin assigns delivery** → Status: ASSIGNED
4. **Delivery boy notified** → Status: IN_PROGRESS
5. **Order delivered** → Status: DELIVERED
6. **Payment recorded** → Order complete

## 📊 Real-time Features

- **Order Notifications**: Admins notified of new orders
- **Status Updates**: Real-time order status changes
- **Delivery Alerts**: Customers notified when order is delivered
- **Payment Reminders**: Automatic payment due notifications

## 🗄 Database Schema

### Users Table
- `id`, `mobile`, `name`, `address`, `area`, `role`, `isActive`

### Orders Table  
- `id`, `customerId`, `canSize`, `quantity`, `totalAmount`, `status`, `notes`

### Deliveries Table
- `id`, `orderId`, `deliveryBoy`, `status`, `deliveredAt`

### Payments Table
- `id`, `orderId`, `customerId`, `amount`, `status`, `paidAt`

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `GET /api/customers` - Get customers by area

### Orders
- `POST /api/orders` - Create new order
- `GET /api/orders` - Get all orders
- `PATCH /api/orders/[id]` - Update order status

### Payments
- `POST /api/payments` - Create payment record
- `GET /api/payments` - Get payment history
- `PATCH /api/payments` - Update payment status

## 🚀 Deployment

### Environment Variables
```env
DATABASE_URL="file:./db/custom.db"
NEXTAUTH_SECRET="your-secret-key"
```

### Build for Production
```bash
bun run build
bun start
```

## 📝 Development Notes

- The notification service runs on port 3001
- Socket.IO handles real-time notifications
- All API routes follow RESTful conventions
- Database uses SQLite for development (can be switched to PostgreSQL/MySQL)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For any issues or questions, please contact the development team.