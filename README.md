# Adbrew Test Solution

This repository contains a completed Docker-based full-stack TODO application built with:

- React for the frontend
- Django REST Framework for the backend
- MongoDB for persistence
- Docker Compose for local orchestration

The app includes a production-style implementation of the original assignment requirements, with stronger validation, pagination, structured API responses, loading and error handling, and a cleaner separation of frontend and backend responsibilities.

## What Was Implemented

### Core Assignment Requirements

- A React UI at `http://localhost:3000`
- A Django API at `http://localhost:8000`
- TODO creation via `POST /todos` and `POST /todos/`
- TODO listing via `GET /todos` and `GET /todos/`
- MongoDB-backed persistence
- Automatic list refresh after a successful create
- React hooks only
- Docker-based setup using the provided project structure

### Backend Concepts Added

- Input validation for request payloads
- Validation for empty descriptions
- Validation for non-string descriptions
- Validation for unexpected request fields
- Validation for maximum description length
- Pagination with `page` and `page_size`
- Validation for pagination query parameters
- Structured success and error response shapes
- Consistent HTTP status codes
- Separation of view logic from todo business logic
- Mongo indexing for sorted reads
- Legacy-safe timestamp serialization for older documents

### Frontend Concepts Added

- React hooks-based state management
- Initial loading state
- Refreshing state during pagination and reloads
- Submission loading state
- Client-side input validation
- Separate list and form error handling
- Pagination controls
- Character count feedback
- Refresh after successful form submission

## API Shape

### Successful List Response

```json
{
  "data": {
    "todos": [
      {
        "id": "example-id",
        "description": "Learn Docker",
        "created_at": "2026-06-30T21:01:54.635000Z"
      }
    ]
  },
  "meta": {
    "page": 1,
    "page_size": 5,
    "total_items": 1,
    "total_pages": 1,
    "has_next": false,
    "has_previous": false
  },
  "error": null
}
```

### Successful Create Response

```json
{
  "data": {
    "todo": {
      "id": "example-id",
      "description": "Learn Docker",
      "created_at": "2026-06-30T21:01:54.635000Z"
    }
  },
  "meta": null,
  "error": null
}
```

### Validation Error Response

```json
{
  "data": null,
  "meta": null,
  "error": {
    "code": "validation_error",
    "message": "description is required.",
    "details": {
      "field": "description"
    }
  }
}
```

## Project Structure

```text
.
├── docker-compose.yml
├── Dockerfile
├── src
│   ├── app
│   │   └── src
│   │       ├── App.js
│   │       ├── App.css
│   │       └── App.test.js
│   ├── rest
│   │   └── rest
│   │       ├── settings.py
│   │       ├── urls.py
│   │       ├── views.py
│   │       └── todos.py
│   └── requirements.txt
└── README.md
```

## Where The Main Logic Lives

- Frontend UI and state flow: `src/app/src/App.js`
- Frontend styling: `src/app/src/App.css`
- Frontend tests: `src/app/src/App.test.js`
- Backend request handling: `src/rest/rest/views.py`
- Backend validation, serialization, pagination, and Mongo logic: `src/rest/rest/todos.py`
- Backend settings: `src/rest/rest/settings.py`
- Route definitions: `src/rest/rest/urls.py`

## How To Run

### 1. Set the repository path

From the repository root:

```bash
export ADBREW_CODEBASE_PATH="/absolute/path/to/adb_test/src"
```

Example:

```bash
export ADBREW_CODEBASE_PATH="/Users/yagnesh/Desktop/adb_test/src"
```

### 2. Build the containers

```bash
docker-compose build
```

### 3. Start the app

```bash
docker-compose up -d
```

### 4. Verify containers are running

```bash
docker ps
```

You should see these containers:

- `app`
- `api`
- `mongo`

### 5. Open the app

- Frontend: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:8000/todos](http://localhost:8000/todos)

## Useful Commands

### Stop everything

```bash
docker-compose down
```

### Restart just the frontend

```bash
docker restart app
```

### Restart just the backend

```bash
docker restart api
```

### View frontend logs

```bash
docker logs -f --tail=100 app
```

### View backend logs

```bash
docker logs -f --tail=100 api
```

### Enter a container shell

```bash
docker exec -it app bash
docker exec -it api bash
```

## Validation Rules

### Create TODO

- Request body must be a JSON object
- Only `description` is accepted
- `description` must be a string
- `description` cannot be empty
- `description` is normalized before storage
- `description` must be 200 characters or fewer

### Pagination

- `page` defaults to `1`
- `page_size` defaults to `5`
- `page_size` maximum is `25`
- invalid pagination values return a `400` validation error

## Notes On Implementation Choices

- MongoDB is used directly through `pymongo`
- Django models and serializers are not used for TODO persistence
- The app supports both `/todos` and `/todos/` for README compatibility
- The Django default database is disabled for active app behavior
- The frontend fetches paginated data and renders the newest TODOs first

## Verification Completed

The final solution was verified with:

- `docker-compose build`
- `docker-compose up -d`
- live frontend testing on `http://localhost:3000`
- live API testing on `http://localhost:8000/todos`
- successful `GET /todos`
- successful `POST /todos`
- successful `GET /todos/`
- successful `POST /todos/`
- frontend test execution with `yarn test`
- Django system check with `python manage.py check`
