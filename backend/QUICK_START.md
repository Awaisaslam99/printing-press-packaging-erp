# Quick Start Guide - Backend Setup

Get the Printing Press Accounting System backend running in 5 minutes.

## Prerequisites

- Node.js 18+ ([Download](https://nodejs.org/))
- npm (comes with Node.js)
- Git (optional)

## Installation Steps

### 1. Navigate to Backend Directory

```bash
cd backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Setup Environment Variables

```bash
cp .env.example .env
```

Edit `.env` and set your values (optional for development):

```env
NODE_ENV=development
PORT=5000
JWT_SECRET=your_secret_key_here
```

### 4. Initialize Database

```bash
npm run migrate
```

This creates the SQLite database and runs all migrations.

### 5. Seed Initial Data

```bash
npm run seed
```

This creates default users and sample data:

| Email | Password | Role |
|-------|----------|------|
| admin@printingpress.com | Admin@123 | Admin |
| manager@printingpress.com | Manager@123 | Manager |
| accountant@printingpress.com | Accountant@123 | Accountant |

### 6. Start Development Server

```bash
npm run dev
```

You should see:
```
✓ Server started successfully
✓ API available at http://localhost:5000
✓ Health check: http://localhost:5000/health
```

## Test the API

### 1. Check Server Health

```bash
curl http://localhost:5000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:30:00Z",
  "environment": "development"
}
```

### 2. Login

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@printingpress.com",
    "password": "Admin@123"
  }'
```

Expected response:
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "admin@printingpress.com",
      "firstName": "Admin",
      "lastName": "User",
      "role": "admin"
    },
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc..."
  }
}
```

### 3. Get Customers

Use the `accessToken` from login response:

```bash
curl http://localhost:5000/api/customers \
  -H "Authorization: Bearer <accessToken>"
```

## Available Commands

```bash
# Development
npm run dev              # Start with auto-reload

# Production
npm start                # Start server

# Database
npm run migrate          # Run migrations
npm run seed             # Seed initial data
npm run backup           # Create database backup

# Code Quality
npm run lint             # Check code style
npm run format           # Format code
npm test                 # Run tests
npm run test:watch      # Run tests in watch mode
```

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration
│   ├── middleware/      # Express middleware
│   ├── routes/          # API routes
│   ├── controllers/     # Request handlers
│   ├── services/        # Business logic
│   ├── repositories/    # Data access
│   ├── validators/      # Input validation
│   ├── utils/           # Utilities
│   ├── migrations/      # Database schema
│   └── app.js           # Express app
├── scripts/             # Utility scripts
├── data/                # SQLite database
├── logs/                # Application logs
├── package.json         # Dependencies
└── server.js            # Entry point
```

## Database

SQLite database is created at `data/accounting.db`

### View Database

```bash
sqlite3 data/accounting.db

# Inside sqlite3 shell:
.tables                  # List tables
.schema users            # View table schema
SELECT * FROM users;     # Query data
.quit                    # Exit
```

### Backup Database

```bash
npm run backup
```

Backups are saved to `data/backups/`

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh token
- `GET /api/auth/profile` - Get profile
- `POST /api/auth/logout` - Logout

### Customers
- `GET /api/customers` - List customers
- `POST /api/customers` - Create customer
- `GET /api/customers/:id` - Get customer
- `PUT /api/customers/:id` - Update customer
- `DELETE /api/customers/:id` - Delete customer

### Invoices
- `GET /api/invoices` - List invoices
- `POST /api/invoices` - Create invoice
- `GET /api/invoices/:id` - Get invoice
- `PUT /api/invoices/:id` - Update invoice
- `DELETE /api/invoices/:id` - Delete invoice
- `GET /api/invoices/outstanding` - Outstanding invoices

### Payments
- `GET /api/payments` - List payments
- `POST /api/payments` - Record payment
- `GET /api/payments/:id` - Get payment
- `PUT /api/payments/:id` - Update payment
- `DELETE /api/payments/:id` - Delete payment
- `POST /api/payments/:id/reconcile` - Reconcile payment

### Expenses
- `GET /api/expenses` - List expenses
- `POST /api/expenses` - Create expense
- `GET /api/expenses/:id` - Get expense
- `PUT /api/expenses/:id` - Update expense
- `DELETE /api/expenses/:id` - Delete expense
- `POST /api/expenses/:id/approve` - Approve expense
- `POST /api/expenses/:id/reject` - Reject expense

### Reports
- `GET /api/reports/dashboard/metrics` - Dashboard metrics
- `GET /api/reports/daily/:date` - Daily report
- `GET /api/reports/monthly/:year/:month` - Monthly report
- `GET /api/reports/outstanding-invoices` - Outstanding invoices
- `GET /api/reports/revenue` - Revenue report
- `GET /api/reports/expenses` - Expense report
- `GET /api/reports/payments` - Payment report
- `GET /api/reports/customers` - Customer report

## Logs

Application logs are saved to `logs/` directory:

- `combined.log` - All logs
- `error.log` - Error logs only

View logs:

```bash
tail -f logs/combined.log
```

## Troubleshooting

### Port Already in Use

```bash
# Change port in .env
PORT=5001

# Or kill process using port 5000
lsof -i :5000
kill -9 <PID>
```

### Database Locked

```bash
# Remove database and recreate
rm data/accounting.db
npm run migrate
npm run seed
```

### Dependencies Issue

```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Permission Denied

```bash
# Fix permissions
chmod +x scripts/*.js
chmod +x server.js
```

## Next Steps

1. **Connect Frontend**: Update frontend API URL to `http://localhost:5000/api`
2. **Read Documentation**: See `README.md` for complete documentation
3. **API Testing**: Use Postman or curl to test endpoints
4. **Deployment**: See `DEPLOYMENT.md` for production setup

## Support

- **Documentation**: `README.md`
- **API Docs**: `API_DOCUMENTATION.md`
- **Deployment**: `DEPLOYMENT.md`
- **Architecture**: `../ARCHITECTURE.md`

## Common Tasks

### Create a Customer

```bash
curl -X POST http://localhost:5000/api/customers \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_code": "CUST001",
    "name": "ABC Company",
    "email": "contact@abc.com",
    "credit_limit": 50000
  }'
```

### Create an Invoice

```bash
curl -X POST http://localhost:5000/api/invoices \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "customer_id": 1,
    "invoice_date": "2024-01-15",
    "due_date": "2024-02-15",
    "total_amount": 1000,
    "items": [
      {
        "description": "Printing Service",
        "quantity": 1,
        "unit_price": 1000
      }
    ]
  }'
```

### Record a Payment

```bash
curl -X POST http://localhost:5000/api/payments \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{
    "invoice_id": 1,
    "customer_id": 1,
    "amount": 500,
    "payment_date": "2024-01-20",
    "payment_method": "bank_transfer"
  }'
```

### Get Dashboard Metrics

```bash
curl http://localhost:5000/api/reports/dashboard/metrics \
  -H "Authorization: Bearer <token>"
```

## Performance Tips

1. **Use pagination**: Add `?limit=50&offset=0` to list endpoints
2. **Filter results**: Use query parameters to reduce data
3. **Cache responses**: Frontend should cache API responses
4. **Batch operations**: Group related operations together

## Security Reminders

- ✓ Change `JWT_SECRET` in production
- ✓ Use HTTPS in production
- ✓ Keep dependencies updated: `npm update`
- ✓ Use strong passwords
- ✓ Enable CORS only for trusted origins
- ✓ Rotate database backups

## Ready to Go!

Your backend is now running and ready for development. Connect your frontend and start building!

For questions, refer to the full documentation in `README.md` and `API_DOCUMENTATION.md`.
