# main.py — FastAPI entry point
import os
from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from api.routes import router
from api.websocket import gaze_websocket_handler

app = FastAPI(
    title="GazeShift Agent API",
    description="LangGraph-powered eye tracking AI agent for adaptive ecommerce UI",
    version="1.0.0",
)

# CORS — allow React dev server
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv("FRONTEND_URL", "http://localhost:5173"),
        "http://localhost:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# REST routes
app.include_router(router)

# WebSocket endpoint
@app.websocket("/ws/gaze")
async def websocket_endpoint(websocket: WebSocket):
    await gaze_websocket_handler(websocket)


@app.get("/")
def root():
    return {
        "app": "GazeShift",
        "docs": "/docs",
        "ws":   "ws://localhost:8000/ws/gaze",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
