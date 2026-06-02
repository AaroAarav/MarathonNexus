# Marathon Management Platform

This is a comprehensive, full-stack application built for organizing marathons, managing volunteers, registering participants, and generating real-time bibs/certificates.

## Tech Stack
- **Frontend**: React (Vite) + TailwindCSS
- **Backend**: Python FastAPI
- **Database**: PostgreSQL
- **Message Broker & Cache**: Redis
- **Background Tasks**: Celery
- **Proxy/Gateway**: Nginx

## Prerequisites
- **Docker** and **Docker Compose** installed on your system.

## Setup & Running Locally

1. **Clone the repository** (if you haven't already).
2. **Start the containers**:
   Run the following command in the root directory where the `docker-compose.yml` file is located:
   ```bash
   docker-compose up --build -d
   ```
   This will build the frontend, backend, celery workers, and set up postgres/redis automatically.

3. **Apply Database Migrations (Optional)**:
   Alembic is set up for database migrations. If this is your first time running, or if you modified models, apply migrations:
   ```bash
   docker-compose exec backend alembic upgrade head
   ```

4. **Seed the Database with Dummy Data**:
   To populate the database with dummy events, participants, and volunteers, run the seed script:
   ```bash
   docker-compose exec -e PYTHONPATH=/app backend python seed.py
   ```
   This script will also create roughly 13 volunteers and assign them random tasks so you can immediately test out the dashboards.

## Accessing the Platform

The whole stack is reverse-proxied through Nginx on port `8080`.
- **Frontend App**: `http://localhost:8080/`
- **Backend API Docs (Swagger UI)**: `http://localhost:8080/api/v1/docs`

## Default Credentials

You can log in to test different roles (as populated by the seed script):
- **Admin/Organizer**: `admin@marathon.local` / `admin123` 
- **Participant/Runner**: `runner@marathon.local` / `runner123` (same pass for other sample accounts)
- **Volunteer**: `volunteer@marathon.local` (or `vol4@marathon.local`, up to 13) / `volunteer123`

## Development Notes
- When working on the frontend code inside `frontend/src`, Vite's Hot Module Replacement (HMR) will automatically update the UI.
- When working on the backend, FastAPI's Uvicorn watcher will auto-reload Python files on change.
- **Troubleshooting**: If UI changes don't seem to appear on Windows/WSL due to file watching limitations in Docker, you can force a restart: `docker-compose restart frontend`.
