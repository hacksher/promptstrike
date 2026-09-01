"""
PromptStrike - FastAPI Application Entry Point
Supports both standalone embedded static mode and API dev mode
"""
import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlmodel import SQLModel

from app.core.database import engine
from app.api import targets, repeater, scanner, reports, payloads, rag, proxy, fuzzer, intruder, wordlists


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create all DB tables on startup
    SQLModel.metadata.create_all(engine)
    yield


app = FastAPI(
    title="PromptStrike",
    description="Next-Gen Red Teaming & Pentest Studio for AI Models, LLM APIs & Agents",
    version="0.3.0-enterprise",
    lifespan=lifespan,
)

# Allow frontend / local clients to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(targets.router,   prefix="/api/targets",   tags=["Targets"])
app.include_router(repeater.router,  prefix="/api/repeater",  tags=["Repeater"])
app.include_router(intruder.router,  prefix="/api/intruder",  tags=["Intruder"])
app.include_router(scanner.router,   prefix="/api/scanner",   tags=["Scanner"])
app.include_router(reports.router,   prefix="/api/reports",   tags=["Reports"])
app.include_router(payloads.router,  prefix="/api/payloads",  tags=["Payloads"])
app.include_router(wordlists.router, prefix="/api/wordlists", tags=["Wordlists"])
app.include_router(rag.router,       prefix="/api/rag",       tags=["RAG Auditor"])
app.include_router(proxy.router,     prefix="/api/proxy",     tags=["MitM Proxy"])
app.include_router(fuzzer.router,    prefix="/api/fuzzer",    tags=["Doc Fuzzer"])


@app.get("/api/health")
async def health():
    return {"status": "ok", "app": "PromptStrike", "version": "0.2.0"}


# Mount Static Frontend (when bundled or exported)
# Search in multiple potential locations (PyInstaller bundle, local frontend/out, etc.)
possible_static_paths = [
    Path(__file__).parent / "static",
    Path(__file__).parent.parent / "static",
    Path(__file__).parent.parent.parent / "frontend" / "out",
    Path(os.environ.get("_MEIPASS", "")) / "static" if "_MEIPASS" in os.environ else None,
]

static_dir = None
for p in possible_static_paths:
    if p and p.exists() and (p / "index.html").exists():
        static_dir = p
        break

if static_dir:
    # Serve Next.js static assets (_next, chunks, icons)
    app.mount("/_next", StaticFiles(directory=str(static_dir / "_next")), name="next_static")
    
    # Catch-all route to serve static html pages
    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            return None
        file_path = static_dir / full_path
        if file_path.is_file():
            return FileResponse(file_path)
        # Check if full_path/index.html exists (e.g. /scanner/ -> /scanner/index.html)
        dir_index = static_dir / full_path / "index.html"
        if dir_index.is_file():
            return FileResponse(dir_index)
        # Default fallback to main index.html
        return FileResponse(static_dir / "index.html")
