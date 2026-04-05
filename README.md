# Finance Dashboard Backend API

A production-ready REST API for a finance dashboard system with role-based access control, built with **Node.js**, **Express**, and **MongoDB** (MERN stack backend).

---
## 🔗 Links
- **API Documentation:** https://documenter.getpostman.com/view/40020896/2sBXiqDTjC
- **GitHub Repository:** https://github.com/ruhnzz/finance-dashboard-backend.git
-----

## Table of Contents

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Setup & Running](#setup--running)
- [Roles & Permissions](#roles--permissions)
- [API Reference](#api-reference)
- [Assumptions & Design Decisions](#assumptions--design-decisions)
- [Testing](#testing)

---

## Tech Stack

| Layer        | Technology                         |
|--------------|------------------------------------|
| Runtime      | Node.js 18+                        |
| Framework    | Express.js                         |
| Database     | MongoDB via Mongoose                |
| Auth         | JWT (jsonwebtoken) + bcryptjs       |
| Validation   | express-validator                   |
| Rate Limiting| express-rate-limit                  |
| Testing      | Jest + Supertest                    |

---

## Project Structure

```
finance-backend/
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js     # Login, register, /me
│   │   ├── userController.js     # CRUD for users (admin)
│   │   ├── recordController.js   # CRUD for financial records
│   │   └── dashboardController.js# Aggregation / analytics
│   ├── middleware/
│   │   ├── auth.js               # JWT authenticate + authorize()
│   │   └── errorHandler.js       # Validation + global error handler
│   ├── models/
│   │   ├── User.js               # User schema (bcrypt pre-save hook)
│   │   └── FinancialRecord.js    # Record schema (soft delete)
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   ├── utils/
│   │   └── seed.js               # Demo data seeder
│   ├── app.js                    # Express app configuration
│   └── server.js                 # Entry point
├── tests/
│   ├── auth.test.js
│   └── records.test.js
├── .env.example
├── package.json
└── README.md
```

---

## Setup & Running

### Prerequisites

- Node.js 18+
- MongoDB running locally on port `27017` (or a MongoDB Atlas URI)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
```

### 3. Seed the database (optional but recommended)

```bash
npm run seed
```

This creates 3 demo users and 60 sample financial records.

**Demo credentials:**

| Role    | Email                 | Password    |
|---------|-----------------------|-------------|
| Admin   | admin@finance.com     | admin123    |
| Analyst | analyst@finance.com   | analyst123  |
| Viewer  | viewer@finance.com    | viewer123   |

### 4. Start the server

```bash
# Development (with auto-reload by nodemon)
npm run dev

# Production
npm start
```

Server runs at: `http://localhost:5000`

---

## Roles & Permissions

| Action                        | Viewer | Analyst | Admin |
|-------------------------------|:------:|:-------:|:-----:|
| View financial records        | ✅     | ✅      | ✅    |
| Create / update records       | ❌     | ❌      | ✅    |
| Delete records (soft delete)  | ❌     | ❌      | ✅    |
| View dashboard summary        | ❌     | ✅      | ✅    |
| View category breakdown       | ❌     | ✅      | ✅    |
| View monthly/weekly trends    | ❌     | ✅      | ✅    |
| Manage users                  | ❌     | ❌      | ✅    |

---

## API Reference

All protected routes require:
```
Authorization: Bearer <token>
```

---

### Auth

#### `POST /api/auth/register`
Register a new user.

**Body:**
```json
{
  "name": "Jane Doe",
  "email": "jane@example.com",
  "password": "secret123",
  "role": "viewer"
}
```

**Response `201`:**
```json
{
  "success": true,
  "token": "eyJhbGciOi...",
  "user": { "id": "...", "name": "Jane Doe", "role": "viewer" }
}
```

---

#### `POST /api/auth/login`
**Body:** `{ "email", "password" }`

**Response `200`:** Same shape as register.

---

#### `GET /api/auth/me` 🔒
Returns the authenticated user's profile.

---

### Users (Admin only)

#### `GET /api/users`
Query params: `role`, `status`, `page`, `limit`

#### `GET /api/users/:id`

#### `PATCH /api/users/:id`
**Body:** Any of `{ name, role, status }`

#### `DELETE /api/users/:id`

---

### Financial Records

#### `GET /api/records` 🔒 (all roles)

Query params:

| Param       | Description                          |
|-------------|--------------------------------------|
| `type`      | `income` or `expense`                |
| `category`  | e.g. `salary`, `groceries`           |
| `startDate` | ISO date string                      |
| `endDate`   | ISO date string                      |
| `search`    | Search in notes                      |
| `page`      | Page number (default: 1)             |
| `limit`     | Items per page (default: 10, max: 100)|
| `sort`      | e.g. `-date`, `amount` (default: `-date`)|

**Response:**
```json
{
  "success": true,
  "total": 60,
  "page": 1,
  "pages": 6,
  "records": [...]
}
```

#### `GET /api/records/:id` 🔒 (all roles)

#### `POST /api/records` 🔒 (admin only)
**Body:**
```json
{
  "amount": 3500,
  "type": "income",
  "category": "salary",
  "date": "2024-07-01",
  "notes": "July salary"
}
```

**Valid categories:** `salary`, `freelance`, `investment`, `rent`, `utilities`, `groceries`, `transport`, `healthcare`, `entertainment`, `education`, `taxes`, `insurance`, `other`

#### `PUT /api/records/:id` 🔒 (admin only)

#### `DELETE /api/records/:id` 🔒 (admin only)
Performs a **soft delete** — the record is marked `isDeleted: true` and excluded from all queries automatically.

---

### Dashboard (Analyst + Admin)

#### `GET /api/dashboard/summary`
Returns total income, expenses, net balance, and record count.

Query params: `startDate`, `endDate`

**Response:**
```json
{
  "success": true,
  "summary": {
    "totalIncome": 45000,
    "totalExpenses": 28000,
    "netBalance": 17000,
    "totalRecords": 60
  }
}
```

---

#### `GET /api/dashboard/category-breakdown`
Totals grouped by category and type.

Query params: `type`, `startDate`, `endDate`

---

#### `GET /api/dashboard/monthly-trends`
Returns 12-month income vs expense breakdown for a given year.

Query params: `year` (default: current year)

**Response:**
```json
{
  "success": true,
  "year": 2024,
  "trends": [
    { "month": 1, "monthName": "January", "income": 5000, "expenses": 3200, "net": 1800 },
    ...
  ]
}
```

---

#### `GET /api/dashboard/weekly-trends`
Returns income/expense totals per ISO week for the past 12 weeks.

---

#### `GET /api/dashboard/recent-activity`
Returns the most recently created records.

Query params: `limit` (default: 10, max: 50)

---

### Health Check

#### `GET /api/health`
Returns server status and available endpoint list.

---

## Assumptions & Design Decisions

1. **Open registration defaults to `viewer` role.** Admins can update roles via `PATCH /api/users/:id`. This avoids privilege escalation on signup.

2. **Soft delete for records.** Financial records are never hard-deleted — they are flagged `isDeleted: true`. This preserves audit history. The Mongoose query middleware automatically excludes soft-deleted records from all standard queries.

3. **Dashboard access requires `analyst` or `admin`.** Viewers can browse records but should not access aggregated financial insights by design.

4. **JWT-based stateless auth.** No refresh token mechanism is implemented (out of scope), but the token expiry is configurable via `JWT_EXPIRES_IN` in `.env`.

5. **Rate limiting** is set to 100 requests per 15 minutes per IP, applied to all `/api/*` routes.

6. **Pagination** is applied to all list endpoints (`/api/records`, `/api/users`).

7. **MongoDB indexes** are defined on frequently queried fields (`date`, `type`, `category`, `isDeleted`) for performance.

---

## Testing

Tests use a separate test database (`finance_dashboard_test`) and clean up after themselves.

```bash
npm test
```

Test coverage includes:
- Registration and login flows
- Token authentication and rejection
- Role-based access control for all 3 roles
- Soft delete behavior
- Dashboard access control
- Input validation (bad amount, invalid type/category)
