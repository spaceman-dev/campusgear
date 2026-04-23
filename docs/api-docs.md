# CampusGear — REST API Documentation

**Base URL:** `http://localhost:8000/api/v1`

All protected endpoints require `Authorization: Bearer <JWT_TOKEN>` header.

---

## Auth Service — `/api/v1/auth`

### POST `/api/v1/auth/register`
Register a new user account.

**Auth Required:** No

**Request Body:**
```json
{
  "name": "Ravi Kumar",
  "email": "ravi@bits.com",
  "password": "pass123",
  "role": "student"
}
```

**Response `201`:**
```json
{
  "message": "User registered successfully",
  "token": "<JWT>",
  "user": { "id": "...", "name": "Ravi Kumar", "email": "ravi@bits.com", "role": "student" }
}
```

**Error `400`:** Validation error or user already exists.

---

### POST `/api/v1/auth/login`
Login and receive a JWT token.

**Auth Required:** No

**Request Body:**
```json
{ "email": "admin@campus.com", "password": "password123" }
```

**Response `200`:**
```json
{
  "token": "<JWT>",
  "user": { "id": "...", "name": "Admin User", "email": "admin@campus.com", "role": "admin" }
}
```

**Error `401`:** Invalid email or password.

---

### GET `/api/v1/auth/me`
Get current authenticated user profile.

**Auth Required:** Yes (JWT)

**Response `200`:**
```json
{
  "user": { "id": "...", "name": "Admin User", "email": "admin@campus.com", "role": "admin" }
}
```

---

## Equipment Service — `/api/v1/equipment`

### GET `/api/v1/equipment`
List all equipment with optional filters.

**Auth Required:** Yes

**Query Parameters:**
| Param | Type | Description |
|---|---|---|
| `category` | string | Filter by category (e.g., `laptop`, `camera`) |
| `available` | string | `true` to show only available items |
| `search` | string | Text search on name/description |

**Response `200`:** Array of equipment objects.

---

### GET `/api/v1/equipment/:id`
Get a single equipment item by ID.

**Auth Required:** Yes

**Response `200`:** Equipment object.
**Error `404`:** Equipment not found.

---

### POST `/api/v1/equipment`
Add new equipment item.

**Auth Required:** Yes | **Role:** admin

**Request Body:**
```json
{
  "name": "MacBook Pro 14\"",
  "category": "laptop",
  "description": "Apple MacBook Pro with M3 chip",
  "condition": "excellent",
  "totalQuantity": 3
}
```

**Response `201`:** Created equipment object.
**Error `403`:** Only admins can add equipment.

---

### PUT `/api/v1/equipment/:id`
Update an existing equipment item.

**Auth Required:** Yes | **Role:** admin

**Response `200`:** Updated equipment object.

---

### DELETE `/api/v1/equipment/:id`
Delete an equipment item.

**Auth Required:** Yes | **Role:** admin

**Response `200`:** `{ "message": "Equipment deleted successfully" }`

---

## Booking Service — `/api/v1/bookings`

### POST `/api/v1/bookings`
Create a new booking request.

**Auth Required:** Yes | **Role:** student, staff

**Request Body:**
```json
{
  "equipmentId": "665a1b2c3d4e5f6a7b8c9d0e",
  "quantityRequested": 1,
  "borrowDate": "2026-05-01T09:00:00Z",
  "returnDate": "2026-05-03T17:00:00Z",
  "purpose": "CS Lab project demo"
}
```

**Response `201`:** Created booking with status `pending`.
**Error `409`:** Booking conflict — overlapping dates or insufficient quantity.
**Error `404`:** Equipment not found.

---

### GET `/api/v1/bookings/my`
Get current user's own bookings.

**Auth Required:** Yes

**Response `200`:** Array of booking objects.

---

### GET `/api/v1/bookings`
Get all bookings (admin/staff only).

**Auth Required:** Yes | **Role:** admin, staff

**Query Parameters:**
| Param | Type | Description |
|---|---|---|
| `status` | string | Filter by status (`pending`, `approved`, etc.) |

**Response `200`:** Array of all bookings.

---

### GET `/api/v1/bookings/conflicts`
Check for booking conflicts for a given equipment and date range.

**Auth Required:** Yes

**Query Parameters:**
| Param | Type | Required |
|---|---|---|
| `equipmentId` | string | Yes |
| `borrowDate` | string (ISO) | Yes |
| `returnDate` | string (ISO) | Yes |

**Response `200`:**
```json
{
  "hasConflict": true,
  "conflictingBookings": [...],
  "totalConflictingQuantity": 2
}
```

---

### PUT `/api/v1/bookings/:id/approve`
Approve a pending booking.

**Auth Required:** Yes | **Role:** admin, staff

**Request Body (optional):**
```json
{ "adminNotes": "Approved for lab project" }
```

**Response `200`:** Updated booking with status `approved`.
**Error `409`:** Cannot approve — would exceed available quantity.

---

### PUT `/api/v1/bookings/:id/reject`
Reject a pending booking.

**Auth Required:** Yes | **Role:** admin, staff

**Request Body (optional):**
```json
{ "adminNotes": "Equipment reserved for maintenance" }
```

**Response `200`:** Updated booking with status `rejected`.

---

### PUT `/api/v1/bookings/:id/return`
Mark an approved booking as returned.

**Auth Required:** Yes | **Role:** admin, staff

**Response `200`:** Updated booking with status `returned`. Equipment available quantity is incremented.

---

## HTTP Status Codes Used

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Not Found |
| 409 | Conflict (booking overlap) |
| 500 | Internal Server Error |

## Swagger UI

Interactive API documentation is available at: **http://localhost:8000/api-docs**
