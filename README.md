# CampusGear — College Equipment Lending Portal

> **SE ZG503 Full Stack Application Development Assignment | BITS Pilani WILP**

## Problem Statement

Colleges often manage shared resources (laptops, projectors, lab kits, cameras, Arduino sets) through paper registers or WhatsApp groups — causing conflicts, missing records, and zero accountability. **CampusGear** digitises the entire borrowing lifecycle for campus equipment with role-based access for students, staff, and administrators.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Context API, Axios, React Hook Form |
| API Gateway | Express.js with JWT middleware |
| Backend Services | Node.js + Express.js (3 microservices) |
| Database | MongoDB + Mongoose |
| Auth | JWT + bcryptjs |
| API Docs | Swagger UI (OpenAPI 3.0) |

## Architecture

```
React Frontend (3000) → API Gateway (8000) → Auth Service (8001)
                                           → Equipment Service (8002)
                                           → Booking Service (8003)
                                           ↓
                                      MongoDB (27017)
```

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally on port 27017

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd campusgear

# Install all dependencies
npm run install:all

# Seed the database with sample data
npm run seed
```

### Running the Application

Open 5 terminal tabs/windows:

```bash
# Terminal 1: Auth Service
cd services/auth-service && node server.js

# Terminal 2: Equipment Service
cd services/equipment-service && node server.js

# Terminal 3: Booking Service
cd services/booking-service && node server.js

# Terminal 4: API Gateway
cd gateway && node server.js

# Terminal 5: React Frontend
cd frontend && npm start
```

The app will be available at **http://localhost:3000**

### Test Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@campus.com | password123 |
| Staff | staff@campus.com | password123 |
| Student | student@campus.com | password123 |

## API Documentation

Swagger UI is available at **http://localhost:8000/api-docs** when the gateway is running.

Full API reference: [docs/api-docs.md](docs/api-docs.md)

## Core Features

1. **User Authentication & Roles** — JWT-based auth with student/staff/admin roles
2. **Equipment Management** — CRUD operations for equipment items (admin only)
3. **Borrowing & Return Workflow** — Full lifecycle: request → approve/reject → return
4. **Conflict Detection** — Prevents overlapping bookings for the same equipment
5. **Dashboard** — Role-based statistics and recent activity
6. **Search & Filter** — Equipment catalog with category, availability, and text search

## Project Structure

```
campusgear/
├── gateway/             # API Gateway (port 8000)
├── services/
│   ├── auth-service/    # Authentication (port 8001)
│   ├── equipment-service/ # Equipment CRUD (port 8002)
│   └── booking-service/ # Booking management (port 8003)
├── frontend/            # React SPA (port 3000)
├── docs/                # Documentation
├── seed.js              # Database seed script
└── README.md
```

## Documentation

- [Architecture](docs/architecture.md)
- [Database Schema](docs/db-schema.md)
- [API Reference](docs/api-docs.md)
- [AI Usage Log](docs/ai-usage-log.md)
- [Reflection Report](docs/reflection-report.md)

## License

Academic project — BITS Pilani WILP SE ZG503
