import os
from pathlib import Path
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.database.session import Base, engine, SessionLocal
from app.api import auth, elevators, diagnosis, simulation, predictive, analytics, reports, ml_performance
from app.api.auth import init_demo_users
from app.services.simulation_service import simulation_engine
from app.ml.model_trainer import train_and_save_models

@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Initialize SQLite Database Schema
    print("Creating database tables if not existing...")
    Base.metadata.create_all(bind=engine)

    # 2. Seed Initial Users and Elevators
    db = SessionLocal()
    try:
        init_demo_users(db)
        simulation_engine.initialize_elevators(db)
    finally:
        db.close()

    # 3. Ensure AI models exist
    iso_model_path = os.path.join(settings.TRAINED_MODELS_DIR, "isolation_forest.joblib")
    rf_model_path = os.path.join(settings.TRAINED_MODELS_DIR, "random_forest.joblib")
    if not (os.path.exists(iso_model_path) and os.path.exists(rf_model_path)):
        print("Pre-trained models missing. Generating synthetic dataset and training AI models...")
        train_and_save_models()

    print("Backend initialization complete. Ready for requests.")
    yield
    print("Shutting down backend services.")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Autonomous Fault Isolation and Root Cause Analysis Assistant for Elevator Systems",
    lifespan=lifespan
)

FRONTEND_DIST_DIR = Path(__file__).resolve().parents[2] / "frontend" / "dist"

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix=settings.API_V1_STR)
app.include_router(elevators.router, prefix=settings.API_V1_STR)
app.include_router(diagnosis.router, prefix=settings.API_V1_STR)
app.include_router(simulation.router, prefix=settings.API_V1_STR)
app.include_router(predictive.router, prefix=settings.API_V1_STR)
app.include_router(analytics.router, prefix=settings.API_V1_STR)
app.include_router(reports.router, prefix=settings.API_V1_STR)
app.include_router(ml_performance.router, prefix=settings.API_V1_STR)

@app.get("/")
def root():
    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    return {
        "project": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "Operational",
        "docs_url": "/docs"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "database": "connected",
        "ai_engine": "loaded"
    }

if (FRONTEND_DIST_DIR / "assets").is_dir():
    app.mount(
        "/assets",
        StaticFiles(directory=FRONTEND_DIST_DIR / "assets"),
        name="frontend-assets",
    )


@app.get("/{frontend_path:path}", include_in_schema=False)
def frontend_routes(frontend_path: str):
    if frontend_path == "api" or frontend_path.startswith("api/"):
        raise HTTPException(status_code=404, detail="Not Found")

    index_file = FRONTEND_DIST_DIR / "index.html"
    if index_file.is_file():
        return FileResponse(index_file)
    raise HTTPException(status_code=404, detail="Not Found")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
