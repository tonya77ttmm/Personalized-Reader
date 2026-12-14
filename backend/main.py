from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from contextlib import asynccontextmanager, closing
import os
import asyncio

from app.api.documents import router as documents_router
from app.api.explanations import router as explanations_router
from app.database import init_db
import app.models.db_models

from app.workers.gaze_writer import gaze_db_writer
from app.queues.gaze_queue import gaze_log_queue


# Load environment variables
load_dotenv()
frontend_url = os.getenv("FRONTEND_URL")


@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.services.confusion_service.confusion_service import ConfusionService

    # Startup
    init_db()

    with closing(ConfusionService()) as confusion_service:
        app.state.confusion_service = confusion_service
        writer_task = asyncio.create_task(gaze_db_writer())

        try:
            yield
        finally:
            # Shutdown
            await gaze_log_queue.join()

            writer_task.cancel()

            try:
                await writer_task
            except asyncio.CancelledError:
                pass


app = FastAPI(
    title="AI Reader Agent API",
    description="Backend API for AI Reader Agent - personalized reading assistance",
    version="1.0.0",
    lifespan=lifespan
)


# Include routers
app.include_router(documents_router)
app.include_router(explanations_router)


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url] if frontend_url else [],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "AI Reader Agent API is running"}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True
    )
