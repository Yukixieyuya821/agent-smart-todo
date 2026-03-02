# Todo Assistant Backend

Go backend service for the smart todo assistant application.

## Tech Stack

- Go + Gin web framework
- GORM + SQLite (pure-Go driver, no CGO required)
- JWT authentication (golang-jwt/jwt/v5)
- CORS configured for http://localhost:5173

## Quick Start

```bash
cd backend
go build -o todo-assistant.exe .
./todo-assistant.exe
```

Server runs on http://localhost:8080 by default.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| JWT_SECRET | todo-assistant-secret-key-2024 | JWT signing secret |
| DB_PATH | todo.db | SQLite database file path |
| SERVER_PORT | 8080 | Server port |

## API Endpoints

### Auth (public)
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login

### Todos (requires JWT)
- `GET /api/todos` - List todos (query: status, priority, category)
- `POST /api/todos` - Create todo
- `PUT /api/todos/:id` - Update todo
- `DELETE /api/todos/:id` - Delete todo
- `PATCH /api/todos/:id/complete` - Toggle completion

### AI (requires JWT)
- `POST /api/ai/parse` - Parse natural language into todo fields

### Stats (requires JWT)
- `GET /api/stats/summary` - Get statistics summary
