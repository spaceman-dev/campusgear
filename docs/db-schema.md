# CampusGear — Database Schema

## Database: MongoDB (`campusgear`)

All services share a single MongoDB database (`campusgear`) with separate collections per service domain.

---

## Collection: `users`

**Service:** Auth Service (port 8001)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated | Primary key |
| `name` | String | Required, 2-100 chars | User's full name |
| `email` | String | Required, unique, lowercase | Login email |
| `password` | String | Required, min 6 chars, bcrypt hashed | Hashed password (excluded from queries by default) |
| `role` | String | Enum: `student`, `staff`, `admin` | User role for access control |
| `createdAt` | Date | Auto (timestamps) | Account creation time |
| `updatedAt` | Date | Auto (timestamps) | Last update time |

---

## Collection: `equipment`

**Service:** Equipment Service (port 8002)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated | Primary key |
| `name` | String | Required, max 200 chars | Equipment name |
| `category` | String | Enum: `laptop`, `projector`, `lab-kit`, `sports`, `camera`, `arduino`, `other` | Equipment category |
| `description` | String | Optional, max 500 chars | Equipment description |
| `condition` | String | Enum: `excellent`, `good`, `fair`, `under-repair` | Physical condition |
| `totalQuantity` | Number | Required, min 1 | Total number of this item owned |
| `availableQuantity` | Number | Min 0 | Currently available count |
| `imageUrl` | String | Optional | URL to equipment image |
| `addedBy` | String | Required | User ID of the admin who added it |
| `createdAt` | Date | Auto | Creation timestamp |
| `updatedAt` | Date | Auto | Update timestamp |

**Indexes:** Text index on `name` and `description` for search.

---

## Collection: `bookings`

**Service:** Booking Service (port 8003)

| Field | Type | Constraints | Description |
|---|---|---|---|
| `_id` | ObjectId | Auto-generated | Primary key |
| `equipmentId` | String | Required | Reference to equipment `_id` |
| `equipmentName` | String | Required | Denormalized equipment name for display |
| `requestedBy` | String | Required | User ID of the requester |
| `requestedByName` | String | Required | Denormalized user name |
| `requestedByRole` | String | Default: `student` | Requester's role |
| `quantityRequested` | Number | Required, min 1 | Number of items requested |
| `borrowDate` | Date | Required | Start of borrowing period |
| `returnDate` | Date | Required | End of borrowing period |
| `purpose` | String | Required, max 500 chars | Reason for borrowing |
| `status` | String | Enum: `pending`, `approved`, `rejected`, `returned`, `overdue` | Current booking state |
| `approvedBy` | String | Nullable | Admin/staff user ID who acted on it |
| `adminNotes` | String | Optional | Notes from admin on approval/rejection |
| `createdAt` | Date | Auto | Booking creation timestamp |
| `updatedAt` | Date | Auto | Last status update |

---

## Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        date createdAt
        date updatedAt
    }
    
    EQUIPMENT {
        ObjectId _id PK
        string name
        string category
        string description
        string condition
        int totalQuantity
        int availableQuantity
        string addedBy FK
        date createdAt
        date updatedAt
    }
    
    BOOKINGS {
        ObjectId _id PK
        string equipmentId FK
        string equipmentName
        string requestedBy FK
        string requestedByName
        int quantityRequested
        date borrowDate
        date returnDate
        string purpose
        string status
        string approvedBy FK
        string adminNotes
        date createdAt
        date updatedAt
    }
    
    USERS ||--o{ BOOKINGS : "requests"
    USERS ||--o{ EQUIPMENT : "adds"
    USERS ||--o{ BOOKINGS : "approves"
    EQUIPMENT ||--o{ BOOKINGS : "booked in"
```

## Design Decisions

1. **Denormalization**: `equipmentName` and `requestedByName` are stored in bookings to avoid cross-service joins. This follows microservice best practices where each service owns its data.
2. **String references** instead of Mongoose `ObjectId` refs: Since services are independent, we store IDs as strings rather than using Mongoose population.
3. **`select: false` on password**: The User model excludes the password field from queries by default for security.
