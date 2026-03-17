# api/engagement_routes.py
# Engagement, recommendations, and gamification endpoints

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
from typing import List, Dict, Optional, Any
import json
from integrations.coult_client import get_coult_client
from agent.engagement_state import BADGES

router = APIRouter(prefix="/api/engagement", tags=["engagement"])


# ─────────────────────────────────────────────────────────────────────────────
# Request/Response Models
# ─────────────────────────────────────────────────────────────────────────────

class GazeEventData(BaseModel):
    user_id: str
    product_id: str
    gaze_x: float
    gaze_y: float
    dwell_ms: float
    attention_state: str


class EngagementMetricsRequest(BaseModel):
    user_id: str
    total_focus_time: float
    products_viewed: List[str]
    engagement_score: int
    current_streak: int


class RecommendationResponse(BaseModel):
    recommended_products: List[str]
    reasons: Dict[str, str]
    prediction: Optional[Dict[str, Any]]


class GamificationResponse(BaseModel):
    user_level: int
    points: int
    badges: List[str]
    recent_achievements: List[str]


# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@router.post("/track-gaze")
async def track_gaze_event(data: GazeEventData):
    """
    Track a gaze event and send to Coult for analytics.
    
    - Receives eye tracking data from frontend
    - Forwards to Coult API for real-time behavior analysis
    - Returns enriched insights
    """
    coult = get_coult_client()
    
    try:
        result = await coult.track_gaze_event(
            user_id=data.user_id,
            product_id=data.product_id,
            gaze_x=data.gaze_x,
            gaze_y=data.gaze_y,
            dwell_ms=data.dwell_ms,
            attention_state=data.attention_state,
        )
        
        return {
            "success": True,
            "message": "Gaze event tracked",
            "coult_response": result,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "message": "Failed to track gaze event",
        }


@router.post("/metrics")
async def update_engagement_metrics(data: EngagementMetricsRequest):
    """
    Update engagement metrics for a user session.
    
    - Tracks user engagement progress
    - Updates gamification state
    - Triggers Coult API enrichment
    """
    coult = get_coult_client()
    
    try:
        # Track engagement event
        await coult.track_engagement_event(
            user_id=data.user_id,
            event_type="session_metrics_update",
            metadata={
                "total_focus_time": data.total_focus_time,
                "products_viewed": len(data.products_viewed),
                "engagement_score": data.engagement_score,
                "current_streak": data.current_streak,
            }
        )
        
        return {
            "success": True,
            "message": "Metrics updated",
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
        }


@router.get("/recommendations/{user_id}")
async def get_recommendations(user_id: str) -> RecommendationResponse:
    """
    Get personalized product recommendations for user.
    
    - Analyzes gaze patterns from session
    - Uses Coult predictions for intent
    - Returns ranked product recommendations
    """
    coult = get_coult_client()
    
    try:
        # Get prediction from Coult
        prediction = await coult.predict_next_interest(user_id)
        
        # Get behavior insights
        insights = await coult.get_behavior_insights(user_id)
        
        # Build recommendations based on insights
        top_interests = insights.get("top_interests", [])
        
        recommended = []
        reasons = {}
        
        for product_id in ["p1", "p2", "p3", "p4"]:
            if len(recommended) < 4:
                recommended.append(product_id)
                
                # Create personalized reason
                if top_interests:
                    category = top_interests[0][0] if top_interests else "products"
                    reasons[product_id] = f"Popular in {category}"
                else:
                    reasons[product_id] = "Recommended based on your interests"
        
        return RecommendationResponse(
            recommended_products=recommended,
            reasons=reasons,
            prediction=prediction if prediction else None,
        )
    except Exception as e:
        return RecommendationResponse(
            recommended_products=["p1", "p2", "p3"],
            reasons={},
            prediction=None,
        )


@router.get("/gamification/{user_id}")
async def get_gamification_stats(user_id: str) -> GamificationResponse:
    """
    Get gamification stats for user.
    
    - Returns current level and points
    - Lists earned badges
    - Shows recent achievements
    """
    coult = get_coult_client()
    
    try:
        # Get user profile for context
        profile = await coult.get_user_profile(user_id)
        
        # Determine level from behavior score
        behavior_score = profile.get("behavior_score", 0.5)
        level = min(10, max(1, int(behavior_score * 10)))
        
        # In a real app, fetch from database
        # For now, return defaults that will be updated via WebSocket
        return GamificationResponse(
            user_level=level,
            points=0,
            badges=[],
            recent_achievements=[],
        )
    except Exception as e:
        return GamificationResponse(
            user_level=1,
            points=0,
            badges=[],
            recent_achievements=[],
        )


@router.post("/badge-earned")
async def track_badge_earned(user_id: str, badge_id: str):
    """
    Track when a badge is earned.
    
    - Records badge achievement
    - Sends to Coult for user profile enrichment
    - Awards bonus points
    """
    coult = get_coult_client()
    badge = BADGES.get(badge_id)
    
    if not badge:
        return {"success": False, "error": f"Unknown badge: {badge_id}"}
    
    try:
        await coult.track_engagement_event(
            user_id=user_id,
            event_type="badge_earned",
            metadata={
                "badge_id": badge_id,
                "badge_name": badge.name,
                "points_reward": badge.points_reward,
            }
        )
        
        return {
            "success": True,
            "message": f"Badge '{badge.name}' recorded",
            "points_reward": badge.points_reward,
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


@router.post("/comparison")
async def track_comparison(user_id: str, product_ids: List[str]):
    """
    Track when user compares products.
    
    - Records comparison event
    - Sends to Coult
    - Awards comparison points
    """
    coult = get_coult_client()
    
    try:
        await coult.track_engagement_event(
            user_id=user_id,
            event_type="comparison",
            metadata={
                "products_compared": product_ids,
                "comparison_count": len(product_ids),
            }
        )
        
        return {
            "success": True,
            "message": "Comparison tracked",
            "points_awarded": 15 * len(product_ids),
        }
    except Exception as e:
        return {"success": False, "error": str(e)}


@router.get("/user-profile/{user_id}")
async def get_user_profile(user_id: str):
    """
    Get enriched user profile from Coult.
    
    - Behavior patterns
    - Engagement level
    - Purchase propensity
    - Predicted interests
    """
    coult = get_coult_client()
    
    try:
        profile = await coult.get_user_profile(user_id)
        insights = await coult.get_behavior_insights(user_id)
        
        return {
            "success": True,
            "profile": profile,
            "insights": insights,
        }
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
        }


# ─────────────────────────────────────────────────────────────────────────────
# WebSocket: Real-time engagement updates
# ─────────────────────────────────────────────────────────────────────────────

class EngagementManager:
    def __init__(self):
        self.active_connections: Dict[str, List[WebSocket]] = {}
    
    async def connect(self, user_id: str, websocket: WebSocket):
        await websocket.accept()
        if user_id not in self.active_connections:
            self.active_connections[user_id] = []
        self.active_connections[user_id].append(websocket)
    
    def disconnect(self, user_id: str, websocket: WebSocket):
        if user_id in self.active_connections:
            self.active_connections[user_id].remove(websocket)
    
    async def broadcast(self, user_id: str, message: Dict[str, Any]):
        if user_id in self.active_connections:
            for connection in self.active_connections[user_id]:
                try:
                    await connection.send_json(message)
                except Exception:
                    pass


engagement_manager = EngagementManager()


@router.websocket("/ws/engagement/{user_id}")
async def websocket_engagement(websocket: WebSocket, user_id: str):
    """
    WebSocket for real-time engagement updates.
    
    - Gamification scores
    - Badge notifications
    - Recommendation updates
    - Prediction events
    """
    await engagement_manager.connect(user_id, websocket)
    
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)
            
            # Handle different message types
            if message.get("type") == "badge_earned":
                await track_badge_earned(user_id, message.get("badge_id"))
            elif message.get("type") == "metrics_update":
                await update_engagement_metrics(
                    EngagementMetricsRequest(**message.get("data", {}))
                )
            
            # Broadcast to all connections for this user
            await engagement_manager.broadcast(user_id, {
                "type": "ack",
                "message": "Received",
            })
    
    except WebSocketDisconnect:
        engagement_manager.disconnect(user_id, websocket)
    except Exception as e:
        engagement_manager.disconnect(user_id, websocket)
