# integrations/coult_client.py
# Coult API client for real-time user behavior analytics

import os
import json
import httpx
from typing import Optional, Dict, Any, List
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()


class CoultClient:
    """
    Client for Coult real-time behavior analytics API.
    
    Tracks:
    - Eye tracking metrics (gaze patterns, focus duration)
    - User engagement (time on product, interactions)
    - Session insights (user interests, behavioral patterns)
    - Predictive signals (next likely actions)
    """
    
    def __init__(
        self,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: int = 10,
    ):
        self.api_key = api_key or os.getenv("COULT_API_KEY")
        self.base_url = base_url or os.getenv("COULT_BASE_URL", "https://api.coult.ai")
        self.timeout = timeout
        self.enabled = bool(self.api_key)
        self._session = None
        
    async def get_session(self) -> httpx.AsyncClient:
        """Get or create async HTTP client"""
        if self._session is None:
            self._session = httpx.AsyncClient(
                base_url=self.base_url,
                timeout=self.timeout,
                headers={"Authorization": f"Bearer {self.api_key}"} if self.api_key else {}
            )
        return self._session
    
    async def close(self):
        """Close HTTP session"""
        if self._session:
            await self._session.aclose()
            self._session = None
    
    async def __aenter__(self):
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb):
        await self.close()
    
    async def track_gaze_event(
        self,
        user_id: str,
        product_id: str,
        gaze_x: float,
        gaze_y: float,
        dwell_ms: float,
        attention_state: str,
    ) -> Dict[str, Any]:
        """
        Track a single gaze event
        
        Args:
            user_id: Unique user identifier
            product_id: Product being gazed at
            gaze_x, gaze_y: Gaze coordinates
            dwell_ms: Dwell time in milliseconds
            attention_state: FOCUSED, INTERESTED, CONFUSED, DISTRACTED
            
        Returns:
            Analytics response or empty dict if disabled
        """
        if not self.enabled:
            return {}
        
        try:
            client = await self.get_session()
            payload = {
                "user_id": user_id,
                "event_type": "gaze_event",
                "product_id": product_id,
                "gaze_coordinates": {"x": gaze_x, "y": gaze_y},
                "dwell_ms": dwell_ms,
                "attention_state": attention_state,
                "timestamp": datetime.utcnow().isoformat(),
            }
            
            response = await client.post("/events/gaze", json=payload)
            if response.status_code == 200:
                return response.json()
            return {}
        except Exception as e:
            print(f"[Coult] Gaze tracking error: {e}")
            return {}
    
    async def batch_gaze_events(
        self,
        user_id: str,
        events: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """
        Send batch of gaze events for efficiency
        
        Args:
            user_id: User identifier
            events: List of gaze event dictionaries
            
        Returns:
            Batch response or empty dict
        """
        if not self.enabled or not events:
            return {}
        
        try:
            client = await self.get_session()
            payload = {
                "user_id": user_id,
                "events": events,
                "timestamp": datetime.utcnow().isoformat(),
            }
            
            response = await client.post("/events/batch", json=payload)
            if response.status_code == 200:
                return response.json()
            return {}
        except Exception as e:
            print(f"[Coult] Batch tracking error: {e}")
            return {}
    
    async def get_user_profile(self, user_id: str) -> Dict[str, Any]:
        """
        Get enriched user profile from Coult
        
        Returns:
            {
                "interests": ["audio", "wearables"],
                "engagement_level": "high",
                "predicted_category": "electronics",
                "behavior_score": 0.87,
                "last_active": "2025-03-18T10:30:00",
                "purchase_propensity": 0.72
            }
        """
        if not self.enabled:
            return self._default_profile()
        
        try:
            client = await self.get_session()
            response = await client.get(f"/users/{user_id}/profile")
            if response.status_code == 200:
                return response.json()
            return self._default_profile()
        except Exception as e:
            print(f"[Coult] Profile fetch error: {e}")
            return self._default_profile()
    
    async def get_behavior_insights(self, user_id: str) -> Dict[str, Any]:
        """
        Get behavioral insights and patterns
        
        Returns:
            {
                "top_interests": [("audio", 0.95), ("wearables", 0.82)],
                "viewing_pattern": "comparison_focused",
                "avg_focus_duration_ms": 3200,
                "comparison_frequency": "high",
                "impulse_score": 0.45,
                "decision_confidence": 0.78
            }
        """
        if not self.enabled:
            return self._default_insights()
        
        try:
            client = await self.get_session()
            response = await client.get(f"/users/{user_id}/insights")
            if response.status_code == 200:
                return response.json()
            return self._default_insights()
        except Exception as e:
            print(f"[Coult] Insights fetch error: {e}")
            return self._default_insights()
    
    async def predict_next_interest(self, user_id: str) -> Dict[str, Any]:
        """
        Get ML prediction for next product interest
        
        Returns:
            {
                "predicted_product_id": "p2",
                "predicted_category": "audio",
                "confidence": 0.87,
                "reason": "Similar viewing pattern to users interested in audio",
                "recommended_products": ["p2", "p5", "p8"]
            }
        """
        if not self.enabled:
            return {}
        
        try:
            client = await self.get_session()
            response = await client.get(f"/users/{user_id}/predict-interest")
            if response.status_code == 200:
                return response.json()
            return {}
        except Exception as e:
            print(f"[Coult] Prediction error: {e}")
            return {}
    
    async def track_engagement_event(
        self,
        user_id: str,
        event_type: str,
        product_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Track engagement events (comparison, badge earned, etc.)
        
        Args:
            user_id: User identifier
            event_type: "comparison", "badge_earned", "purchase", "wishlist_add", etc.
            product_id: Related product ID if applicable
            metadata: Additional event metadata
        """
        if not self.enabled:
            return {}
        
        try:
            client = await self.get_session()
            payload = {
                "user_id": user_id,
                "event_type": event_type,
                "product_id": product_id,
                "metadata": metadata or {},
                "timestamp": datetime.utcnow().isoformat(),
            }
            
            response = await client.post("/events/engagement", json=payload)
            if response.status_code == 200:
                return response.json()
            return {}
        except Exception as e:
            print(f"[Coult] Engagement tracking error: {e}")
            return {}
    
    def _default_profile(self) -> Dict[str, Any]:
        """Fallback profile when Coult unavailable"""
        return {
            "interests": [],
            "engagement_level": "new",
            "predicted_category": None,
            "behavior_score": 0.5,
            "last_active": datetime.utcnow().isoformat(),
            "purchase_propensity": 0.5
        }
    
    def _default_insights(self) -> Dict[str, Any]:
        """Fallback insights when Coult unavailable"""
        return {
            "top_interests": [],
            "viewing_pattern": "exploratory",
            "avg_focus_duration_ms": 2000,
            "comparison_frequency": "low",
            "impulse_score": 0.5,
            "decision_confidence": 0.5
        }


# Global Coult client instance
_coult_client: Optional[CoultClient] = None


def get_coult_client() -> CoultClient:
    """Get global Coult client instance"""
    global _coult_client
    if _coult_client is None:
        _coult_client = CoultClient()
    return _coult_client


def init_coult_client(api_key: Optional[str] = None, base_url: Optional[str] = None):
    """Initialize global Coult client"""
    global _coult_client
    _coult_client = CoultClient(api_key=api_key, base_url=base_url)
    return _coult_client
