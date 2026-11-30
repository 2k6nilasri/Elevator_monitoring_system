# Deployment

The Docker image serves the React frontend and FastAPI backend from the same
origin. The frontend uses `/api` by default, so login requests reach the backend
without a separate frontend API URL.

Build and run:

```sh
docker build -t elevator-monitoring .
docker run --rm -p 8000:8000 -e SECRET_KEY="your-long-random-secret" elevator-monitoring
```

Open `http://localhost:8000`. The API documentation is at
`http://localhost:8000/docs`.

For production, set `SECRET_KEY` in the hosting provider and attach persistent
storage for `/app/backend/elevator_system.db`; the default SQLite database is otherwise
lost when the container is replaced. If frontend and backend are deployed
separately instead, set `VITE_API_BASE_URL` at frontend build time to the
backend origin ending in `/api`, and allow the frontend origin in backend CORS.
