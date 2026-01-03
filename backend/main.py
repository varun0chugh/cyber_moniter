from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .database import create_db_and_tables
from .ingest import router as ingest_router

app = FastAPI(title="Cyber Monitor AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    create_db_and_tables()

app.include_router(ingest_router, prefix="/api")

app.mount("/", StaticFiles(directory="frontend", html=True), name="static")

