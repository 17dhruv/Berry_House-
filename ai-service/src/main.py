from fastapi import FastAPI, HTTPException, Security, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import os

from src.api.v1 import optimize, priority, agent
from src.core.config import settings
from src.core.security import verify_api_key

app = FastAPI(
    title="WOS AI Service",
    description="Warehouse Optimization AI Microservice - Task assignment and route optimization",
    version="0.1.0",
    docs_url="/docs" if settings.ENVIRONMENT == "development" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT == "development" else None,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """Health check endpoint - does not require API key"""
    return {
        "status": "ok",
        "service": "wos-ai-service",
        "version": "0.1.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/health/detailed")
async def detailed_health_check():
    """Detailed health check with service status - does not require API key"""
    # TODO: Add database and Redis health checks
    return {
        "status": "ok",
        "service": "wos-ai-service",
        "services": {
            "api": "healthy",
            "database": "pending",
            "redis": "pending",
        },
    }


# Include routers with API key authentication
app.include_router(
    optimize.router,
    prefix="/api/v1/optimize",
    dependencies=[Security(verify_api_key)],
)

app.include_router(
    priority.router,
    prefix="/api/v1/priority",
    dependencies=[Security(verify_api_key)],
)

app.include_router(
    agent.router,
    prefix="/api/v1/agent",
    dependencies=[Security(verify_api_key)],
)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.ENVIRONMENT == "development",
    )
