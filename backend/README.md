# Printing Press Accounting System - Backend API

Production-ready Node.js Express backend for the printing press accounting application.

## Features

- ✓ JWT-based authentication with refresh tokens
- ✓ Role-based access control (Admin, Manager, Accountant, Viewer)
- ✓ SQLite database with WAL mode for concurrency
- ✓ Service-based architecture with repositories
- ✓ Comprehensive input validation with Joi
- ✓ Error handling and logging with Winston
- ✓ Rate limiting and CORS security
- ✓ Complete API for invoices, customers, payments, expenses, and reports
- ✓ Prepared statements to prevent SQL injection
- ✓ Audit logging for all financial transactions
- ✓ Production-ready code structure

## Quick Start

### Prerequisites

- Node.js >= 18.0.0
- npm or yarn

### Installation

```bash
# Clone the repository
cd backend

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Initialize database and run migrations
npm run migrate

# Seed initial data
npm run seed

# Start development server
npm run dev
```

### Production Deployment

```bash
# Install dependencies
npm install --production

# Run migrations
npm run migrate

# Seed initial data (if needed)
npm run seed

# Start server
npm start
```

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
NODE_ENV=development
PORT=5000
APP_NAME=Printing Press Accounting

DB_TYPE=sqlite
DB_PATH=./data/accounting.db
DB_BACKUP_PATH=./data/backups

JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRY=15m
REFRESH_TOKEN_EXPIRY=7d

LOG_LEVEL=info
LOG_DIR=./logs

CORS_ORIGIN=http://localhost:5173,http://localhost:3000

RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

COMPANY_NAME=Printing Press Solutions
COMPANY_EMAIL=info@printingpress.com
COMPANY_PHONE=+1-XXX-XXX-XXXX
CURRENCY_CODE=USD
TIMEZONE=UTC
```

## API Documentation

### Base URL
```
http://localhost:5000/api
```

### Authentication Endpoints

#### Register User
```
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1-555-0000"
}
```

#### Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "SecurePass123"
}

Response:
{
  "success": true,
  "data": {
    "user": { ... },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

#### Refresh Token
```
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGc..."
}
```

#### Get Profile
```
GET /auth/profile
Authorization: Bearer <accessToken>
```

#### Change Password
```
POST /auth/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "old_password": "CurrentPass123",
  "new_password": "NewPass123"
}
```

#### Logout
```
POST /auth/logout
Authorization: Bearer <accessToken>
```

### Customer Endpoints

#### Create Customer
```
POST /customers
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "customer_code": "CUST001",
  "name": "ABC Company",
  "email": "contact@abc.com",
  "phone": "+1-555-1000",
  "billing_address": "123 Main St",
  "billing_city": "New York",
  "billing_state": "NY",
  "billing_postal_code": "10001",
  "billing_country": "USA",
  "credit_limit": 50000,
  "payment_terms": "Net 30",
  "discount_percentage": 5
}
```

#### Get All Customers
```
GET /customers?limit=100&offset=0
Authorization: Bearer <accessToken>
```

#### Get Customer by ID
```
GET /customers/:id
Authorization: Bearer <accessToken>
```

#### Update Customer
```
PUT /customers/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{ /* updated fields */ }
```

#### Delete Customer
```
DELETE /customers/:id
Authorization: Bearer <accessToken>
```

#### Get Customer Invoices
```
GET /customers/:id/invoices
Authorization: Bearer <accessToken>
```

### Invoice Endpoints

#### Create Invoice
```
POST /invoices
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "customer_id": 1,
  "invoice_date": "2024-01-15",
  "due_date": "2024-02-15",
  "po_number": "PO-2024-001",
  "description": "Printing services",
  "subtotal": 1000,
  "tax_amount": 85,
  "discount_amount": 100,
  "shipping_cost": 50,
  "total_amount": 1035,
  "items": [
    {
      "description": "Business Cards (1000 units)",
      "quantity": 1,
      "unit_price": 500,
      "tax_rate": 8.5,
      "discount_rate": 5
    },
    {
      "description": "Letterheads (500 units)",
      "quantity": 1,
      "unit_price": 500,
      "tax_rate": 8.5,
      "discount_rate": 5
    }
  ]
}
```

#### Get All Invoices
```
GET /invoices?limit=100&offset=0
Authorization: Bearer <accessToken>
```

#### Get Invoice by ID
```
GET /invoices/:id
Authorization: Bearer <accessToken>
```

#### Update Invoice
```
PUT /invoices/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{ /* updated fields */ }
```

#### Delete Invoice
```
DELETE /invoices/:id
Authorization: Bearer <accessToken>
```

#### Get Outstanding Invoices
```
GET /invoices/outstanding
Authorization: Bearer <accessToken>
```

### Payment Endpoints

#### Record Payment
```
POST /payments
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "invoice_id": 1,
  "customer_id": 1,
  "amount": 500,
  "payment_date": "2024-01-20",
  "payment_method": "bank_transfer",
  "reference_number": "TXN-2024-001",
  "notes": "Payment received"
}
```

#### Get All Payments
```
GET /payments?limit=100&offset=0
Authorization: Bearer <accessToken>
```

#### Get Payment by ID
```
GET /payments/:id
Authorization: Bearer <accessToken>
```

#### Update Payment
```
PUT /payments/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{ /* updated fields */ }
```

#### Delete Payment
```
DELETE /payments/:id
Authorization: Bearer <accessToken>
```

#### Reconcile Payment
```
POST /payments/:id/reconcile
Authorization: Bearer <accessToken>
```

#### Get Unreconciled Payments
```
GET /payments/unreconciled
Authorization: Bearer <accessToken>
```

### Expense Endpoints

#### Create Expense
```
POST /expenses
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "category": "Supplies",
  "description": "Office supplies purchase",
  "amount": 250,
  "expense_date": "2024-01-15",
  "payment_method": "credit_card",
  "vendor_name": "Office Depot",
  "reference_number": "INV-2024-001"
}
```

#### Get All Expenses
```
GET /expenses?limit=100&offset=0
Authorization: Bearer <accessToken>
```

#### Get Expense by ID
```
GET /expenses/:id
Authorization: Bearer <accessToken>
```

#### Update Expense
```
PUT /expenses/:id
Authorization: Bearer <accessToken>
Content-Type: application/json

{ /* updated fields */ }
```

#### Delete Expense
```
DELETE /expenses/:id
Authorization: Bearer <accessToken>
```

#### Approve Expense
```
POST /expenses/:id/approve
Authorization: Bearer <accessToken>
```

#### Reject Expense
```
POST /expenses/:id/reject
Authorization: Bearer <accessToken>
```

#### Get Pending Expenses
```
GET /expenses/pending
Authorization: Bearer <accessToken>
```

### Report Endpoints

#### Get Dashboard Metrics
```
GET /reports/dashboard/metrics
Authorization: Bearer <accessToken>
```

#### Get Daily Report
```
GET /reports/daily/:date
Authorization: Bearer <accessToken>
```

#### Get Monthly Report
```
GET /reports/monthly/:year/:month
Authorization: Bearer <accessToken>
```

#### Get Outstanding Invoices Report
```
GET /reports/outstanding-invoices
Authorization: Bearer <accessToken>
```

#### Get Revenue Report
```
GET /reports/revenue?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <accessToken>
```

#### Get Expense Report
```
GET /reports/expenses?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <accessToken>
```

#### Get Payment Report
```
GET /reports/payments?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer <accessToken>
```

#### Get Customer Report
```
GET /reports/customers
Authorization: Bearer <accessToken>
```

## Default Users

After seeding, the following users are available:

| Email | Password | Role |
|-------|----------|------|
| admin@printingpress.com | Admin@123 | Admin |
| manager@printingpress.com | Manager@123 | Manager |
| accountant@printingpress.com | Accountant@123 | Accountant |

## Database Schema

The database includes the following tables:

- **users**: User accounts and authentication
- **customers**: Customer master data
- **invoices**: Sales invoices
- **invoice_items**: Line items on invoices
- **payments**: Payment records
- **expenses**: Business expenses
- **audit_logs**: Audit trail for all transactions
- **company_settings**: System configuration
- **expense_categories**: Expense category definitions

## Project Structure

```
backend/
├── src/
│   ├── config/              # Configuration files
│   ├── middleware/          # Express middleware
│   ├── routes/              # API routes
│   ├── controllers/         # Request handlers
│   ├── services/            # Business logic
│   ├── repositories/        # Data access layer
│   ├── validators/          # Input validation schemas
│   ├── utils/               # Utility functions
│   ├── migrations/          # Database migrations
│   └── app.js               # Express app setup
├── scripts/                 # Utility scripts
├── data/                    # SQLite database files
├── logs/                    # Application logs
├── package.json             # Dependencies
└── server.js                # Server entry point
```

## Available Scripts

```bash
# Start development server with auto-reload
npm run dev

# Start production server
npm start

# Run database migrations
npm run migrate

# Seed database with initial data
npm run seed

# Create database backup
npm run backup

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Lint code
npm lint

# Format code
npm run format
```

## Security Features

- **Password Hashing**: bcryptjs with 12 salt rounds
- **JWT Authentication**: Secure token-based authentication
- **CORS**: Configurable cross-origin resource sharing
- **Rate Limiting**: Prevent abuse with request throttling
- **Input Validation**: Server-side validation with Joi
- **SQL Injection Prevention**: Prepared statements
- **Audit Logging**: Complete transaction audit trail
- **Role-Based Access Control**: Fine-grained permissions

## Error Handling

The API returns standardized error responses:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    }
  ],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## Logging

Logs are written to:
- **Console**: Development environment
- **Files**: `logs/combined.log` and `logs/error.log`

## Performance Optimization

- **Database Indexes**: Strategic indexes on frequently queried columns
- **Connection Pooling**: Efficient database connection management
- **WAL Mode**: Better concurrency for SQLite
- **Pagination**: Limit results to prevent memory issues
- **Caching**: Ready for Redis integration

## Deployment

### Docker Deployment

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --production

COPY . .

EXPOSE 5000

CMD ["npm", "start"]
```

### VPS Deployment

```bash
# Install Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Clone and setup
git clone <repo-url>
cd backend
npm install

# Setup environment
cp .env.example .env
# Edit .env with production values

# Run migrations
npm run migrate

# Seed data
npm run seed

# Start with PM2
npm install -g pm2
pm2 start server.js --name "accounting-api"
pm2 save
pm2 startup
```

## Monitoring

Monitor the application with:

```bash
# Check server health
curl http://localhost:5000/health

# View logs
tail -f logs/combined.log

# Monitor with PM2
pm2 monit
```

## Support

For issues or questions, refer to:
- Architecture documentation: `../ARCHITECTURE.md`
- System design: `../SYSTEM_DESIGN_SUMMARY.md`
- Database schema: `../DATABASE_SCHEMA.sql`

## License

MIT
