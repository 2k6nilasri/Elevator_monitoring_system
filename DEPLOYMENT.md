# Deployment

## Vercel frontend with Render backend

The repository includes `frontend/vercel.json`. It proxies `/api/*` requests
from Vercel to the Render backend and rewrites frontend routes to the React app.
The frontend uses the same-origin `/api` path by default, so no
`VITE_API_BASE_URL` setting is required for this setup.

In Vercel, set **Root Directory** to `frontend` and deploy the project. Use
`npm run build` as the build command and `dist` as the output directory. Ensure
the Render backend service is deployed and responds at
`https://elevator-monitoring-system.onrender.com/api/health`.

After deployment, verify `https://<your-vercel-domain>/api/health` returns the
backend JSON health response, and then try signing in or registering.

## Single-service Docker deployment

The Docker image can also serve both the React frontend and FastAPI backend from
the same origin.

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
