"""
Main FastAPI application entry point.
This file starts the server, wires up all the routes (auth, datasets, query),
configures CORS so the frontend (Next.js) can call the backend, and sets up
rate limiting to protect against abuse and runaway API costs.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler
from slowapi.middleware import SlowAPIMiddleware

from app.database.connection import engine, Base
from app.database import models  # noqa: F401 - models import zaroori hai taake Base unhe register kare
from app.auth.routes import router as auth_router
from app.datasets.routes import router as datasets_router
from app.ai.routes import router as query_router
from app.middleware.rate_limiter import limiter

# Database tables banao agar already nahi hain (users table already Supabase mein bani hai,
# lekin ye line future tables ke liye safe hai - existing tables ko nahi chhedti)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="DataTalk API",
    description="AI-powered natural language to SQL query system",
    version="0.1.0",
)

# Rate limiting - protects against abuse and runaway Gemini API costs.
# Default limit (100/minute per IP) is set in app/middleware/rate_limiter.py.
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS - frontend (Next.js, localhost:3000) ko backend call karne ki permission deta hai
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Next.js dev server
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes jodo
app.include_router(auth_router)
app.include_router(datasets_router)
app.include_router(query_router)


@app.get("/")
def root():
    """Health check - server zinda hai ya nahi check karne ke liye."""
    return {"status": "ok", "message": "DataTalk API chal rahi hai!"}