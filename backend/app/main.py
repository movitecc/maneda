"""FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import UPLOADS_DIR, INDEXES_DIR, CONFIG_DIR
from .routers import documents, query, settings

app = FastAPI(title="ManEDA", version="0.1.0")

# CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(documents.router)
app.include_router(query.router)
app.include_router(settings.router)


@app.get("/")
async def root():
    return {"service": "ManEDA", "version": "0.1.0", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health")
async def health():
    return {"status": "ok", "service": "maneda"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
