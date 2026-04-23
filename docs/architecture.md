# CampusGear — System Architecture

## High-Level Architecture

CampusGear follows a **microservice architecture** with an API Gateway pattern. Each backend service is independently deployable with its own codebase and database collection.

```
                        ┌─────────────────────────────────────────┐
                        │         React Frontend (Port 3000)       │
                        │  React Router + Context API + Axios      │
                        └──────────────────┬──────────────────────┘
                                           │ HTTP/REST
                        ┌──────────────────▼──────────────────────┐
                        │         API Gateway (Port 8000)          │
                        │  Express.js — routing, JWT validation    │
                        │  Swagger UI at /api-docs                 │
                        └──┬─────────────┬───────────────┬────────┘
                           │             │               │
              ┌────────────▼───┐  ┌──────▼──────┐  ┌────▼──────────┐
              │  Auth Service  │  │  Equipment  │  │  Booking      │
              │  (Port 8001)   │  │  Service    │  │  Service      │
              │  JWT + bcrypt  │  │  (Port 8002)│  │  (Port 8003)  │
              └────────┬───────┘  └──────┬──────┘  └────┬──────────┘
                       │                 │               │
              ┌────────▼─────────────────▼───────────────▼──────────┐
              │               MongoDB (Port 27017)                   │
              │   DB: campusgear                                     │
              │   Collections: users, equipment, bookings            │
              └──────────────────────────────────────────────────────┘
```

## Service Responsibilities

| Service | Port | Responsibility |
|---|---|---|
| **API Gateway** | 8000 | Routes requests to appropriate service, validates JWT tokens, serves Swagger UI |
| **Auth Service** | 8001 | User registration, login, JWT token generation, user profile |
| **Equipment Service** | 8002 | CRUD operations for equipment items, search/filter |
| **Booking Service** | 8003 | Booking lifecycle management, conflict detection, approval workflow |

## Communication Flow

1. **Frontend → Gateway**: All HTTP requests from React go through the API Gateway on port 8000
2. **Gateway → Services**: The gateway validates JWT tokens and proxies requests to the appropriate service, forwarding user info as custom headers (`x-user-id`, `x-user-role`, `x-user-name`)
3. **Service → MongoDB**: Each service connects to the same MongoDB instance but operates on its own collection
4. **Booking → Equipment (inter-service)**: The Booking Service makes direct HTTP calls to the Equipment Service to check availability and update quantities

## Technology Choices & Rationale

### Why Microservices? (CS2 — Application Architecture)
- **Separation of concerns**: Each service handles a distinct business domain
- **Independent scalability**: Services can be scaled based on load (e.g., booking service under heavy usage during exam season)
- **Loose coupling**: Changes to one service don't require redeploying others

### Why REST over GraphQL? (CS7 — REST API Design, CS9 — GraphQL/gRPC)
- **Simplicity**: REST's resource-oriented design maps naturally to CRUD operations
- **Tooling**: Swagger/OpenAPI provides excellent documentation support
- **Caching**: HTTP caching mechanisms work natively with REST
- GraphQL would be considered if the frontend needed complex nested queries, which is not the case here

### Why JWT for Authentication? (CS5/6 — HTTPS & Security)
- **Stateless**: Aligns with REST's stateless constraint — no server-side sessions needed
- **Scalable**: Any service can verify a token without contacting the auth service
- **Self-contained**: Token carries user info (id, role) reducing database lookups

### Why React with Context API? (CS10/11 — Frontend)
- **Component-based**: Modular, reusable UI components
- **Context API**: Sufficient for auth state management at this scale (Redux would be over-engineering)
- **React Router v6**: Client-side routing for SPA experience without page reloads

## Security Measures

1. **Password hashing** with bcrypt (12 salt rounds)
2. **JWT token validation** at the gateway level before any service receives the request
3. **Role-based access control** enforced both on frontend (ProtectedRoute) and backend (header checks)
4. **Input validation** using express-validator on all POST/PUT endpoints
5. **CORS configuration** to restrict cross-origin requests
