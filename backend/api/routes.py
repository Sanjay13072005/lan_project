# api/routes.py
from fastapi import APIRouter
from models.schemas import AttentionState

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"status": "ok", "agent": "langgraph", "version": "1.0.0"}


@router.get("/products")
def get_products():
    return {
        "products": [
            {"id": "p1", "name": "Air Glide X9",    "price": 4299,  "category": "Footwear",  "emoji": "👟", "rating": 4.8, "stock": 3},
            {"id": "p2", "name": "SoundPro 360",    "price": 7499,  "category": "Audio",     "emoji": "🎧", "rating": 4.6, "stock": 12},
            {"id": "p3", "name": "ChronoFit Smart", "price": 12999, "category": "Wearables", "emoji": "⌚", "rating": 4.4, "stock": 8},
            {"id": "p4", "name": "FlexTab Lite",    "price": 18499, "category": "Tablets",   "emoji": "📱", "rating": 4.2, "stock": 20},
        ]
    }


@router.get("/states")
def get_states():
    """Return all attention states and their trigger conditions"""
    return {
        "states": [
            {
                "state": AttentionState.FOCUSED,
                "trigger": "dwell > 3000ms, low velocity < 0.025",
                "ui_action": "expand product, show offer, CTA",
                "color": "#22c55e",
            },
            {
                "state": AttentionState.INTERESTED,
                "trigger": "moderate dwell, exploring pattern",
                "ui_action": "show recommendations, highlight reviews",
                "color": "#3b82f6",
            },
            {
                "state": AttentionState.CONFUSED,
                "trigger": "saccade rate > 6/s, blink rate > 22/min",
                "ui_action": "simplify layout, show comparison, chatbot",
                "color": "#f59e0b",
            },
            {
                "state": AttentionState.DISTRACTED,
                "trigger": "velocity > 0.08 units/frame",
                "ui_action": "attention hook, flash deal",
                "color": "#ef4444",
            },
        ]
    }
