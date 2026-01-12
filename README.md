# Secure Task Management API

A RESTful API for task management with JWT-based authentication and strict data isolation. This project demonstrates production-ready backend engineering practices including secure authentication, input validation, error handling, and multi-tenant data separation.

## Overview

This API provides a secure backend service for managing user tasks with complete data isolation. Each user can only access and modify their own tasks, ensuring privacy and security at the database query level. The system implements stateless authentication using JSON Web Tokens, comprehensive input validation, and centralized error handling.

## Key Features

- JWT-based stateless authentication with configurable token expiration
- Complete data isolation: users can only access their own resources
- Input validation using Zod schemas with type inference
- Centralized error handling with appropriate HTTP status codes
- Password hashing using bcrypt with salt rounds
- Rate limiting to prevent API abuse (100 requests per 15 minutes per IP)
- TypeScript for type safety and improved maintainability
- MongoDB with Mongoose ODM for data persistence
- Database indexing for query optimization
- Health check endpoint for monitoring
- Docker containerization with multi-stage builds

## Tech Stack

**Runtime & Framework:**

- Node.js
- Express.js
- TypeScript

**Database:**

- MongoDB
- Mongoose ODM

**Authentication & Security:**

- JSON Web Tokens (JWT)
- bcryptjs for password hashing
- express-rate-limit for rate limiting

**Validation:**

- Zod for runtime type validation and schema definition

**Development:**

- tsx for development with hot reload
- ESLint for code quality
- TypeScript compiler for type checking

**Deployment:**

- Docker for containerization
- Docker Compose for local development stack

## Architecture Overview

The project follows a layered architecture with clear separation of concerns:

```
┌─────────────────────────────────────────┐
│         HTTP Layer (Express)            │
│  - Request parsing                       │
│  - CORS handling                        │
│  - Rate limiting                        │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Middleware Layer                     │
│  - Authentication (JWT verification)     │
│  - Input validation (Zod)                │
│  - Error handling                        │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Controller Layer                    │
│  - Business logic                        │
│  - Request/response handling            │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Model Layer (Mongoose)               │
│  - Data schemas                          │
│  - Database operations                   │
│  - Pre-save hooks (password hashing)    │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Database (MongoDB)                  │
│  - User collection                       │
│  - Task collection                       │
└─────────────────────────────────────────┘
```

**Directory Structure:**

```
src/
├── config/          # Database configuration
├── controllers/     # Business logic handlers
├── middleware/      # Authentication, validation, error handling
├── models/          # Mongoose schemas and models
├── routes/          # Route definitions
├── schemas/         # Zod validation schemas
├── utils/           # Utility functions (JWT, error handler)
└── server.ts        # Application entry point
```

## API Overview

### Authentication Endpoints

**POST /api/auth/register**

- Creates a new user account
- Validates input (name, email, password)
- Hashes password before storage
- Returns user data and JWT token
- Status codes: 201 (created), 400 (validation error), 409 (email exists)

**POST /api/auth/login**

- Authenticates existing user
- Validates credentials
- Returns user data and JWT token
- Status codes: 200 (success), 401 (invalid credentials), 400 (validation error)

**GET /api/auth/me**

- Returns authenticated user information
- Requires valid JWT token
- Status codes: 200 (success), 401 (unauthorized)

### Task Management Endpoints

All task endpoints require JWT authentication via `Authorization: Bearer <token>` header.

**POST /api/tasks**

- Creates a new task for the authenticated user
- Validates input (title, optional description)
- Automatically associates task with authenticated user
- Status codes: 201 (created), 400 (validation error), 401 (unauthorized)

**GET /api/tasks**

- Retrieves all tasks belonging to the authenticated user
- Returns tasks sorted by creation date (newest first)
- Status codes: 200 (success), 401 (unauthorized)

**GET /api/tasks/:id**

- Retrieves a specific task by ID
- Only returns task if it belongs to the authenticated user
- Status codes: 200 (success), 404 (not found), 401 (unauthorized)

**PUT /api/tasks/:id**

- Updates a task (partial updates supported)
- Only updates if task belongs to the authenticated user
- Validates input fields
- Status codes: 200 (success), 404 (not found), 400 (validation error), 401 (unauthorized)

**DELETE /api/tasks/:id**

- Deletes a task by ID
- Only deletes if task belongs to the authenticated user
- Status codes: 200 (success), 404 (not found), 401 (unauthorized)

### Health Check

**GET /health**

- Returns API status and timestamp
- No authentication required
- Status code: 200 (success)

## Data Flow

### User Registration Flow

1. Client sends POST request to `/api/auth/register` with user data
2. Validation middleware checks data against Zod schema
3. Controller checks if email already exists in database
4. If email is unique, password is hashed using bcrypt (pre-save hook)
5. User document is saved to MongoDB
6. JWT token is generated containing userId and email
7. Response returned with user data (password excluded) and token

### Task Creation Flow

1. Client sends POST request to `/api/tasks` with task data and JWT token
2. Authentication middleware extracts and verifies JWT token
3. User is retrieved from database using userId from token
4. User object is attached to request (`req.user`)
5. Validation middleware checks task data against Zod schema
6. Controller creates task document with `user` field set to authenticated user's ID
7. Task is saved to MongoDB
8. Response returned with created task data

### Data Isolation Implementation

Data isolation is enforced at multiple levels:

1. **Route Level**: All task routes use the `authenticate` middleware which attaches the authenticated user to the request
2. **Query Level**: All database queries filter by `user: req.user._id`
   ```typescript
   Task.find({ user: req.user._id });
   Task.findOne({ _id: id, user: req.user._id });
   ```
3. **Model Level**: Task schema includes indexed `user` field for efficient filtering
4. **Controller Level**: Ownership verification before update/delete operations

This multi-layer approach ensures that even if a user attempts to access another user's task ID, the query will return no results, effectively returning a 404 response.

## Error Handling & Reliability

The API implements centralized error handling through a custom error handler middleware:

**Error Types Handled:**

- Validation errors (Mongoose): Returns 400 with field-specific messages
- Cast errors (invalid IDs): Returns 404
- Duplicate key errors (email already exists): Returns 409
- JWT errors (invalid/expired tokens): Returns 401
- Generic errors: Returns 500 with error message

**Error Response Format:**

```json
{
  "success": false,
  "message": "Error description"
}
```

**Development Mode:**

- Stack traces included in error responses for debugging
- Production mode excludes stack traces for security

**Reliability Features:**

- Database connection error handling with graceful shutdown
- Environment variable validation on startup
- Type-safe error handling with TypeScript
- Consistent error response format across all endpoints

## Security Considerations

### Authentication

- JWT tokens signed with secret key stored in environment variables
- Token expiration configurable via `JWT_EXPIRES_IN` (default: 7 days)
- Token verification on every protected route
- User lookup on each request to ensure user still exists

### Password Security

- Passwords hashed using bcrypt with 10 salt rounds
- Passwords never returned in API responses
- Password field excluded from queries by default (`select: false`)
- Password comparison uses bcrypt's secure comparison method

### Input Validation

- All inputs validated using Zod schemas
- Type-safe validation with TypeScript type inference
- Prevents injection attacks through strict type checking
- Field length limits enforced (name: 2-50, title: 1-200, description: max 1000)

### Data Isolation

- User ownership verified on every task operation
- Database queries always filter by authenticated user ID
- No direct ID-based access without ownership check
- Compound indexes on `(user, createdAt)` for efficient queries

### Rate Limiting

- 100 requests per 15 minutes per IP address
- Prevents brute force attacks and API abuse
- Configurable limits via express-rate-limit

### CORS

- CORS enabled for cross-origin requests
- Configurable for production environments

### Environment Variables

- Sensitive data (JWT secret, database URI) stored in environment variables
- `.env` file excluded from version control
- Environment variable validation on application startup

## Setup & Installation

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- MongoDB (local instance or MongoDB Atlas)
- Git
- Docker and Docker Compose (optional, for containerized deployment)

### Installation Steps

1. Clone the repository:

```bash
git clone <repository-url>
cd secureAPitask/backend
```

2. Install dependencies:

```bash
npm install
```

3. Configure environment variables:

```bash
cp env.example .env
```

4. Edit `.env` file with your configuration:

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/taskdb
JWT_SECRET=your-secret-key-here
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

5. Start the development server:

```bash
npm run dev
```

The server will start on `http://localhost:3000` (or the port specified in `.env`).

### Docker Deployment (Recommended)

The project includes Docker configuration for easy deployment:

**Note:** Docker Desktop must be installed and running. Use `docker compose` (without hyphen) for newer Docker versions, or `docker-compose` for older versions.

```bash
# Build and start all services (API + MongoDB)
docker compose up -d
# OR (for older Docker versions)
# docker-compose up -d

# View logs
docker compose logs -f api

# Stop services
docker compose down

# Stop and remove volumes
docker compose down -v
```

**Troubleshooting:**
- If `docker compose` is not recognized, ensure Docker Desktop is installed and running
- On Windows, Docker Desktop includes Docker Compose
- Verify Docker is running: `docker ps`

The Docker setup includes:
- Multi-stage build for optimized production image
- Health checks for both API and MongoDB
- Persistent data volume for MongoDB
- Network isolation
- Non-root user for security

**Environment variables for Docker:**
Create a `.env` file in the `backend` directory or set environment variables in `docker-compose.yml`.

## Environment Variables

| Variable         | Description                          | Required | Default     |
| ---------------- | ------------------------------------ | -------- | ----------- |
| `PORT`           | Server port number                   | No       | 3000        |
| `MONGODB_URI`    | MongoDB connection string            | Yes      | -           |
| `JWT_SECRET`     | Secret key for JWT token signing     | Yes      | -           |
| `JWT_EXPIRES_IN` | JWT token expiration time            | No       | 7d          |
| `NODE_ENV`       | Environment (development/production) | No       | development |

**MongoDB URI Formats:**

- Local: `mongodb://localhost:27017/taskdb`
- Atlas: `mongodb+srv://username:password@cluster.mongodb.net/taskdb?retryWrites=true&w=majority`

## How to Run Locally

### Development Mode

```bash
npm run dev
```

Starts server with hot reload using `tsx watch`.

### Production Build

```bash
npm run build
npm start
```

Compiles TypeScript to JavaScript and runs the compiled code.

### Type Checking

```bash
npm run type-check
```

Validates TypeScript types without generating output.

### Linting

```bash
npm run lint
```

Runs ESLint to check code quality.

## Example Use Cases

### Registering a New User

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "securepassword123"
  }'
```

### Creating a Task

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your-jwt-token>" \
  -d '{
    "title": "Complete project documentation",
    "description": "Write comprehensive API documentation"
  }'
```

### Retrieving User Tasks

```bash
curl -X GET http://localhost:3000/api/tasks \
  -H "Authorization: Bearer <your-jwt-token>"
```

## What This Project Demonstrates

### Backend Engineering Skills

**API Design:**

- RESTful API design principles
- Consistent response formats
- Appropriate HTTP status codes
- Resource-based URL structure

**Authentication & Authorization:**

- JWT token implementation
- Stateless authentication architecture
- Middleware-based route protection
- Secure password handling

**Data Management:**

- MongoDB schema design
- Database indexing for performance
- Data isolation and multi-tenancy
- Mongoose ODM usage

**Type Safety:**

- TypeScript implementation throughout
- Type inference from Zod schemas
- Interface definitions for models
- Type-safe error handling

**Code Organization:**

- Layered architecture (routes, controllers, models)
- Separation of concerns
- Reusable middleware functions
- Modular code structure

**Security Practices:**

- Input validation and sanitization
- Password hashing
- Rate limiting
- Error message sanitization
- Environment variable management

**Error Handling:**

- Centralized error handling
- Consistent error responses
- Proper error propagation
- Development vs production error details

**Performance Considerations:**

- Database indexing (user field, compound indexes)
- Efficient queries with proper filtering
- Rate limiting to prevent abuse

## Limitations

This project is designed as a demonstration of backend engineering practices. Current limitations include:

- **Single-region deployment**: Not configured for multi-region or distributed deployment
- **No refresh tokens**: JWT tokens expire and require re-authentication (refresh token mechanism not implemented)
- **Basic role model**: Single user role (no admin/user distinction or role-based access control)
- **No pagination**: Task lists return all tasks (pagination not implemented for large datasets)
- **Basic logging**: Console logging only (structured logging system not implemented)

These limitations are acknowledged as areas for future enhancement and demonstrate awareness of production requirements.

## Possible Improvements / Future Work

**Testing:**

- Unit tests for controllers and utilities
- Integration tests for API endpoints
- Test coverage for authentication flows
- Database testing with test fixtures

**Documentation:**

- OpenAPI/Swagger documentation
- Postman collection
- API usage examples

**Features:**

- Task categories or tags
- Task due dates and reminders
- Task sharing between users
- Task search and filtering
- Pagination for task lists

**Infrastructure:**

- Docker containerization
- CI/CD pipeline setup
- Logging system (Winston, Pino)
- Monitoring and health checks
- Database migration system

**Security Enhancements:**

- Refresh token mechanism
- Password reset functionality
- Email verification
- Two-factor authentication
- API key management for service-to-service communication

**Performance:**

- Response caching for frequently accessed data
- Database connection pooling optimization
- Query optimization and profiling
- Load testing and performance benchmarks

**Developer Experience:**

- Pre-commit hooks for code quality
- Automated code formatting
- API documentation generation
- Development environment setup scripts
