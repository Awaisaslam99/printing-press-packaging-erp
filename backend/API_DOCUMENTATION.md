# API Documentation - Printing Press Accounting System

Complete REST API documentation with examples and response formats.

## Base URL

```
http://localhost:5000/api
```

## Authentication

All endpoints (except `/auth/register` and `/auth/login`) require JWT authentication via the `Authorization` header:

```
Authorization: Bearer <accessToken>
```

## Response Format

All responses follow a consistent format:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { /* response data */ },
  "pagination": { /* optional pagination info */ }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "fieldName",
      "message": "Validation error message"
    }
  ],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## HTTP Status Codes

- `200 OK`: Successful GET, PUT request
- `201 Created`: Successful POST request
- `400 Bad Request`: Validation error
- `401 Unauthorized`: Missing or invalid token
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists
- `500 Internal Server Error`: Server error

## Authentication Endpoints

### POST /auth/register

Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+1-555-0000"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "viewer"
  }
}
```

**Validation Rules:**
- Email must be valid and unique
- Password must be at least 6 characters
- First name and last name required
- Phone optional

---

### POST /auth/login

Authenticate user and receive tokens.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass123"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": 1,
      "email": "user@example.com",
      "firstName": "John",
      "lastName": "Doe",
      "role": "admin"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Token Expiry:**
- Access Token: 15 minutes
- Refresh Token: 7 days

---

### POST /auth/refresh

Refresh expired access token.

**Request:**
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Token refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

---

### GET /auth/profile

Get current user profile.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Profile retrieved successfully",
  "data": {
    "id": 1,
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "+1-555-0000",
    "role": "admin",
    "status": "active",
    "lastLogin": "2024-01-15T10:30:00Z",
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

---

### POST /auth/change-password

Change user password.

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Request:**
```json
{
  "old_password": "CurrentPass123",
  "new_password": "NewPass123"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

### POST /auth/logout

Logout user (invalidates tokens on client side).

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Logout successful"
}
```

---

## Customer Endpoints

### POST /customers

Create a new customer.

**Headers:**
```
Authorization: Bearer <accessToken>
Content-Type: application/json
```

**Required Role:** admin, manager

**Request:**
```json
{
  "customer_code": "CUST001",
  "name": "ABC Company",
  "email": "contact@abc.com",
  "phone": "+1-555-1000",
  "mobile": "+1-555-1001",
  "billing_address": "123 Main Street",
  "billing_city": "New York",
  "billing_state": "NY",
  "billing_postal_code": "10001",
  "billing_country": "USA",
  "tax_id": "12-3456789",
  "credit_limit": 50000,
  "payment_terms": "Net 30",
  "discount_percentage": 5,
  "notes": "VIP customer",
  "status": "active"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Customer created successfully",
  "data": {
    "id": 1,
    "customerCode": "CUST001",
    "name": "ABC Company",
    "email": "contact@abc.com",
    "phone": "+1-555-1000",
    "mobile": "+1-555-1001",
    "billingAddress": "123 Main Street",
    "billingCity": "New York",
    "billingState": "NY",
    "billingPostalCode": "10001",
    "billingCountry": "USA",
    "taxId": "12-3456789",
    "creditLimit": 50000,
    "creditUsed": 0,
    "paymentTerms": "Net 30",
    "discountPercentage": 5,
    "notes": "VIP customer",
    "status": "active",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### GET /customers

Get all customers with pagination.

**Query Parameters:**
- `limit` (optional): Number of records per page (default: 100)
- `offset` (optional): Number of records to skip (default: 0)

**Response (200):**
```json
{
  "success": true,
  "message": "Customers retrieved successfully",
  "data": [
    {
      "id": 1,
      "customerCode": "CUST001",
      "name": "ABC Company",
      "email": "contact@abc.com",
      "status": "active",
      "creditLimit": 50000,
      "creditUsed": 15000
    }
  ],
  "pagination": {
    "limit": 100,
    "offset": 0
  }
}
```

---

### GET /customers/:id

Get customer by ID with summary.

**Response (200):**
```json
{
  "success": true,
  "message": "Customer retrieved successfully",
  "data": {
    "id": 1,
    "customerCode": "CUST001",
    "name": "ABC Company",
    "email": "contact@abc.com",
    "total_invoices": 5,
    "paid_invoices": 3,
    "total_invoiced": 50000,
    "total_paid": 30000,
    "total_due": 20000,
    "credit_limit": 50000,
    "credit_used": 15000,
    "credit_available": 35000
  }
}
```

---

### PUT /customers/:id

Update customer information.

**Required Role:** admin, manager

**Request:** (all fields optional)
```json
{
  "name": "Updated Company Name",
  "email": "newemail@abc.com",
  "credit_limit": 75000,
  "status": "active"
}
```

**Response (200):**
```json
{
  "success": true,
  "message": "Customer updated successfully",
  "data": { /* updated customer */ }
}
```

---

### DELETE /customers/:id

Delete (soft delete) a customer.

**Required Role:** admin, manager

**Response (200):**
```json
{
  "success": true,
  "message": "Customer deleted successfully"
}
```

---

### GET /customers/:id/invoices

Get all invoices for a customer.

**Query Parameters:**
- `limit` (optional): Default 100
- `offset` (optional): Default 0

**Response (200):**
```json
{
  "success": true,
  "message": "Customer invoices retrieved successfully",
  "data": [
    {
      "id": 1,
      "invoiceNumber": "INV-1234567890",
      "customerId": 1,
      "invoiceDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "totalAmount": 5000,
      "amountPaid": 3000,
      "amountDue": 2000,
      "status": "partially_paid",
      "paymentStatus": "partially_paid"
    }
  ],
  "pagination": { "limit": 100, "offset": 0 }
}
```

---

## Invoice Endpoints

### POST /invoices

Create a new invoice.

**Required Role:** admin, manager

**Request:**
```json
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
  "notes": "Payment due by due date",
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

**Response (201):**
```json
{
  "success": true,
  "message": "Invoice created successfully",
  "data": {
    "id": 1,
    "invoiceNumber": "INV-1234567890",
    "customerId": 1,
    "invoiceDate": "2024-01-15",
    "dueDate": "2024-02-15",
    "poNumber": "PO-2024-001",
    "subtotal": 1000,
    "taxAmount": 85,
    "discountAmount": 100,
    "shippingCost": 50,
    "totalAmount": 1035,
    "amountPaid": 0,
    "amountDue": 1035,
    "status": "draft",
    "paymentStatus": "unpaid",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### GET /invoices

Get all invoices.

**Query Parameters:**
- `limit` (optional): Default 100
- `offset` (optional): Default 0

**Response (200):**
```json
{
  "success": true,
  "message": "Invoices retrieved successfully",
  "data": [ /* array of invoices */ ],
  "pagination": { "limit": 100, "offset": 0 }
}
```

---

### GET /invoices/:id

Get invoice with line items.

**Response (200):**
```json
{
  "success": true,
  "message": "Invoice retrieved successfully",
  "data": {
    "id": 1,
    "invoiceNumber": "INV-1234567890",
    "customerId": 1,
    "totalAmount": 1035,
    "amountPaid": 500,
    "amountDue": 535,
    "status": "partially_paid",
    "paymentStatus": "partially_paid",
    "items": [
      {
        "id": 1,
        "description": "Business Cards (1000 units)",
        "quantity": 1,
        "unitPrice": 500,
        "taxRate": 8.5,
        "discountRate": 5,
        "lineTotal": 475
      }
    ]
  }
}
```

---

### GET /invoices/outstanding

Get all outstanding invoices.

**Response (200):**
```json
{
  "success": true,
  "message": "Outstanding invoices retrieved successfully",
  "data": [
    {
      "id": 1,
      "invoiceNumber": "INV-1234567890",
      "customerName": "ABC Company",
      "invoiceDate": "2024-01-15",
      "dueDate": "2024-02-15",
      "totalAmount": 1035,
      "amountPaid": 500,
      "amountDue": 535,
      "agingStatus": "upcoming",
      "daysOverdue": -31
    }
  ]
}
```

---

## Payment Endpoints

### POST /payments

Record a payment against an invoice.

**Required Role:** admin, manager, accountant

**Request:**
```json
{
  "invoice_id": 1,
  "customer_id": 1,
  "amount": 500,
  "payment_date": "2024-01-20",
  "payment_method": "bank_transfer",
  "reference_number": "TXN-2024-001",
  "notes": "Payment received via bank transfer"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Payment recorded successfully",
  "data": {
    "id": 1,
    "paymentNumber": "PAY-1234567890",
    "invoiceId": 1,
    "customerId": 1,
    "amount": 500,
    "paymentDate": "2024-01-20",
    "paymentMethod": "bank_transfer",
    "referenceNumber": "TXN-2024-001",
    "status": "completed",
    "reconciled": false,
    "createdAt": "2024-01-20T10:30:00Z"
  }
}
```

---

### GET /payments

Get all payments.

**Query Parameters:**
- `limit` (optional): Default 100
- `offset` (optional): Default 0

**Response (200):**
```json
{
  "success": true,
  "message": "Payments retrieved successfully",
  "data": [ /* array of payments */ ],
  "pagination": { "limit": 100, "offset": 0 }
}
```

---

### POST /payments/:id/reconcile

Mark a payment as reconciled.

**Required Role:** admin, accountant

**Response (200):**
```json
{
  "success": true,
  "message": "Payment reconciled successfully"
}
```

---

### GET /payments/unreconciled

Get all unreconciled payments.

**Required Role:** admin, accountant

**Response (200):**
```json
{
  "success": true,
  "message": "Unreconciled payments retrieved successfully",
  "data": [ /* array of unreconciled payments */ ]
}
```

---

## Expense Endpoints

### POST /expenses

Create a new expense.

**Required Role:** admin, manager

**Request:**
```json
{
  "category": "Supplies",
  "description": "Office supplies purchase",
  "amount": 250,
  "expense_date": "2024-01-15",
  "payment_method": "credit_card",
  "vendor_name": "Office Depot",
  "reference_number": "INV-2024-001",
  "notes": "Monthly office supplies"
}
```

**Response (201):**
```json
{
  "success": true,
  "message": "Expense created successfully",
  "data": {
    "id": 1,
    "expenseNumber": "EXP-1234567890",
    "category": "Supplies",
    "description": "Office supplies purchase",
    "amount": 250,
    "expenseDate": "2024-01-15",
    "paymentMethod": "credit_card",
    "vendorName": "Office Depot",
    "referenceNumber": "INV-2024-001",
    "status": "pending",
    "approved": false,
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

---

### GET /expenses

Get all expenses.

**Query Parameters:**
- `limit` (optional): Default 100
- `offset` (optional): Default 0

**Response (200):**
```json
{
  "success": true,
  "message": "Expenses retrieved successfully",
  "data": [ /* array of expenses */ ],
  "pagination": { "limit": 100, "offset": 0 }
}
```

---

### GET /expenses/pending

Get pending expenses awaiting approval.

**Required Role:** admin, manager

**Response (200):**
```json
{
  "success": true,
  "message": "Pending expenses retrieved successfully",
  "data": [ /* array of pending expenses */ ]
}
```

---

### POST /expenses/:id/approve

Approve an expense.

**Required Role:** admin, manager

**Response (200):**
```json
{
  "success": true,
  "message": "Expense approved successfully"
}
```

---

### POST /expenses/:id/reject

Reject an expense.

**Required Role:** admin, manager

**Response (200):**
```json
{
  "success": true,
  "message": "Expense rejected successfully"
}
```

---

## Report Endpoints

### GET /reports/dashboard/metrics

Get dashboard metrics summary.

**Response (200):**
```json
{
  "success": true,
  "message": "Dashboard metrics retrieved successfully",
  "data": {
    "outstanding_invoices": 5,
    "outstanding_amount": 25000,
    "overdue_invoices": 2,
    "today_revenue": 5000,
    "today_collected": 3000
  }
}
```

---

### GET /reports/daily/:date

Get daily report for specific date.

**Parameters:**
- `date`: YYYY-MM-DD format

**Response (200):**
```json
{
  "success": true,
  "message": "Daily report retrieved successfully",
  "data": {
    "date": "2024-01-15",
    "revenue": {
      "date": "2024-01-15",
      "invoice_count": 3,
      "total_revenue": 5000,
      "amount_collected": 3000,
      "amount_outstanding": 2000
    },
    "payments": [ /* array of payments */ ],
    "expenses": [ /* array of expenses */ ]
  }
}
```

---

### GET /reports/monthly/:year/:month

Get monthly report.

**Parameters:**
- `year`: YYYY format
- `month`: MM format (01-12)

**Response (200):**
```json
{
  "success": true,
  "message": "Monthly report retrieved successfully",
  "data": {
    "period": "2024-01",
    "revenue": { /* monthly revenue data */ },
    "payments": { /* monthly payment data */ },
    "expenses": [ /* expenses by category */ ]
  }
}
```

---

### GET /reports/outstanding-invoices

Get outstanding invoices report.

**Response (200):**
```json
{
  "success": true,
  "message": "Outstanding invoices report retrieved successfully",
  "data": {
    "summary": {
      "total_invoices": 10,
      "total_outstanding": 50000,
      "overdue": 3,
      "due_today": 1,
      "upcoming": 6
    },
    "invoices": [ /* array of outstanding invoices */ ]
  }
}
```

---

### GET /reports/revenue

Get revenue report for date range.

**Query Parameters:**
- `startDate`: YYYY-MM-DD format
- `endDate`: YYYY-MM-DD format

**Response (200):**
```json
{
  "success": true,
  "message": "Revenue report retrieved successfully",
  "data": {
    "summary": {
      "start_date": "2024-01-01",
      "end_date": "2024-01-31",
      "total_invoices": 30,
      "total_revenue": 150000,
      "total_collected": 100000,
      "total_outstanding": 50000
    },
    "daily_data": [ /* daily breakdown */ ]
  }
}
```

---

### GET /reports/expenses

Get expense report for date range.

**Query Parameters:**
- `startDate`: YYYY-MM-DD format
- `endDate`: YYYY-MM-DD format

**Response (200):**
```json
{
  "success": true,
  "message": "Expense report retrieved successfully",
  "data": {
    "summary": {
      "start_date": "2024-01-01",
      "end_date": "2024-01-31",
      "total_amount": 25000,
      "categories": 8
    },
    "by_category": [
      {
        "category": "Supplies",
        "expense_count": 5,
        "total_amount": 5000
      }
    ]
  }
}
```

---

### GET /reports/payments

Get payment report for date range.

**Query Parameters:**
- `startDate`: YYYY-MM-DD format
- `endDate`: YYYY-MM-DD format

**Response (200):**
```json
{
  "success": true,
  "message": "Payment report retrieved successfully",
  "data": {
    "summary": {
      "start_date": "2024-01-01",
      "end_date": "2024-01-31",
      "total_amount": 100000,
      "total_payments": 25
    },
    "by_method": [
      {
        "payment_method": "bank_transfer",
        "payment_count": 15,
        "total_amount": 75000
      }
    ]
  }
}
```

---

### GET /reports/customers

Get customer summary report.

**Response (200):**
```json
{
  "success": true,
  "message": "Customer report retrieved successfully",
  "data": {
    "summary": {
      "total_customers": 50,
      "total_invoiced": 500000,
      "total_paid": 350000,
      "total_outstanding": 150000
    },
    "customers": [ /* customer summaries */ ]
  }
}
```

---

## Health Check

### GET /health

Check API health status.

**Response (200):**
```json
{
  "success": true,
  "message": "Server is running",
  "timestamp": "2024-01-15T10:30:00Z",
  "environment": "production"
}
```

---

## Error Examples

### Validation Error (400)
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Email is required"
    },
    {
      "field": "password",
      "message": "Password must be at least 6 characters long"
    }
  ],
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Unauthorized (401)
```json
{
  "success": false,
  "message": "Invalid or expired token",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Forbidden (403)
```json
{
  "success": false,
  "message": "Insufficient permissions",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Not Found (404)
```json
{
  "success": false,
  "message": "Customer not found",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

### Conflict (409)
```json
{
  "success": false,
  "message": "Email already registered",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Rate Limiting

API implements rate limiting:
- **Limit**: 100 requests per 15 minutes per IP
- **Header**: `RateLimit-Remaining` shows remaining requests
- **Response**: 429 Too Many Requests when limit exceeded

---

## Pagination

List endpoints support pagination:

**Query Parameters:**
- `limit`: Items per page (default: 100, max: 1000)
- `offset`: Items to skip (default: 0)

**Response:**
```json
{
  "success": true,
  "data": [ /* array of items */ ],
  "pagination": {
    "limit": 100,
    "offset": 0
  }
}
```

---

## Sorting & Filtering

Endpoints support sorting and filtering via query parameters:

```
GET /invoices?status=paid&orderBy=invoice_date&orderDir=DESC
```

---

## Timestamps

All timestamps are in ISO 8601 format (UTC):
```
2024-01-15T10:30:00Z
```

---

## Version

Current API Version: **1.0.0**

---

## Support

For API issues or questions, refer to:
- Backend README: `README.md`
- Deployment Guide: `DEPLOYMENT.md`
- Architecture: `../ARCHITECTURE.md`
