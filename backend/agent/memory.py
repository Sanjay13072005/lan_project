# agent/memory.py
# Agent memory system for tracking user behavior and personalizing decisions
# This is what makes the agent truly "agentic" - it remembers and adapts

import time
from collections import defaultdict
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass, field
from enum import Enum

class UserAction(Enum):
    FOCUSED = "focused"
    COMPARED = "compared"
    DISMISSED = "dismissed"
    PURCHASED = "purchased"
    
@dataclass
class ProductMemory:
    """Tracks user interaction history with a product"""
    product_id: str
    focus_count: int = 0
    total_dwell_ms: int = 0
    last_seen: float = field(default_factory=time.time)
    comparisons: List[str] = field(default_factory=list)
    actions: List[Tuple[float, UserAction]] = field(default_factory=list)
    
    def get_interest_score(self) -> float:
        """0-1 score indicating user interest (based on behavior history)"""
        base_score = min(self.focus_count * 0.2, 0.7)
        dwell_bonus = min(self.total_dwell_ms / 10000, 0.3)
        comparison_bonus = min(len(set(self.comparisons)) * 0.05, 0.15)
        return min(base_score + dwell_bonus + comparison_bonus, 1.0)
    
    def is_hot(self) -> bool:
        """Product is "hot" if user has shown sustained interest"""
        return self.focus_count >= 2 and self.total_dwell_ms > 3000
    
    def time_since_seen(self) -> float:
        """Seconds since last interaction"""
        return time.time() - self.last_seen

@dataclass
class UserSession:
    """Tracks session-level behavior and preferences"""
    session_id: str
    start_time: float = field(default_factory=time.time)
    
    # Per-product interaction history
    products: Dict[str, ProductMemory] = field(default_factory=dict)
    
    # Session state
    attention_state_changes: List[Tuple[float, str]] = field(default_factory=list)
    confused_count: int = 0
    distracted_count: int = 0
    focused_count: int = 0
    
    # Recommendations
    last_recommendation_time: float = 0
    viewed_recommendation: bool = False
    
    def update_product_attention(self, product_id: str, state: str, dwell_ms: int):
        """Update product memory when user pays attention"""
        if product_id not in self.products:
            self.products[product_id] = ProductMemory(product_id=product_id)
        
        pm = self.products[product_id]
        pm.last_seen = time.time()
        pm.total_dwell_ms += dwell_ms
        
        if state == "FOCUSED":
            pm.focus_count += 1
            self.focused_count += 1
            pm.actions.append((time.time(), UserAction.FOCUSED))
    
    def record_state_change(self, new_state: str):
        """Track attention state transitions"""
        self.attention_state_changes.append((time.time(), new_state))
        if new_state == "CONFUSED":
            self.confused_count += 1
        elif new_state == "DISTRACTED":
            self.distracted_count += 1
        elif new_state == "FOCUSED":
            self.focused_count += 1
    
    def get_primary_interest_ids(self, top_k: int = 3) -> List[str]:
        """Get products with highest interest scores"""
        scored = [
            (pid, pm.get_interest_score()) 
            for pid, pm in self.products.items()
        ]
        scored.sort(key=lambda x: x[1], reverse=True)
        return [pid for pid, _ in scored[:top_k]]
    
    def is_user_confused(self) -> bool:
        """Detect if user seems overwhelmed or confused"""
        return self.confused_count >= 2 or (
            len(self.products) > 4 and self.focused_count == 0
        )
    
    def get_session_duration_sec(self) -> float:
        """How long has the user been in session"""
        return time.time() - self.start_time
    
    def get_engagement_metrics(self) -> Dict:
        """Summary of user engagement"""
        is_hot = any(pm.is_hot() for pm in self.products.values())
        return {
            "total_products_viewed": len(self.products),
            "primary_interests": self.get_primary_interest_ids(),
            "session_duration_sec": self.get_session_duration_sec(),
            "focus_sessions": self.focused_count,
            "confusion_episodes": self.confused_count,
            "is_hot": is_hot,
            "attention_pattern": self._get_attention_pattern(),
        }
    
    def _get_attention_pattern(self) -> str:
        """Classify user's attention pattern"""
        if self.focused_count >= 3:
            return "highly_engaged"
        elif self.confused_count > self.focused_count:
            return "overwhelmed"
        elif self.distracted_count > self.focused_count:
            return "scattered"
        else:
            return "browsing"

class AgentMemory:
    """Global agent memory for personalization and learning"""
    
    def __init__(self, max_sessions: int = 100):
        self.sessions: Dict[str, UserSession] = {}
        self.max_sessions = max_sessions
        self.current_session_id: Optional[str] = None
        
        # Global statistics for fallback decisions
        self.product_view_counts = defaultdict(int)
        self.product_focus_counts = defaultdict(int)
        self.popular_comparisons = defaultdict(int)
    
    def new_session(self, session_id: str) -> UserSession:
        """Start a new user session"""
        # Clean old sessions if at capacity
        if len(self.sessions) >= self.max_sessions:
            oldest_id = min(
                self.sessions.keys(),
                key=lambda sid: self.sessions[sid].start_time
            )
            del self.sessions[oldest_id]
        
        session = UserSession(session_id=session_id)
        self.sessions[session_id] = session
        self.current_session_id = session_id
        return session
    
    def get_session(self, session_id: Optional[str] = None) -> Optional[UserSession]:
        """Get session, defaulting to current"""
        sid = session_id or self.current_session_id
        return self.sessions.get(sid) if sid else None
    
    def update_user_attention(self, product_id: str, state: str, dwell_ms: int):
        """Record user's attention on a product"""
        if not self.current_session_id:
            return
        
        session = self.get_session()
        if session:
            session.update_product_attention(product_id, state, dwell_ms)
            self.product_view_counts[product_id] += 1
            if state == "FOCUSED":
                self.product_focus_counts[product_id] += 1
    
    def record_comparison(self, product_id: str, compared_with: str):
        """Track when user compares products"""
        if not self.current_session_id:
            return
        
        session = self.get_session()
        if session and product_id in session.products:
            session.products[product_id].comparisons.append(compared_with)
        
        comparison_pair = tuple(sorted([product_id, compared_with]))
        self.popular_comparisons[comparison_pair] += 1
    
    def get_recommendation_context(self, product_id: str) -> Dict:
        """Get recommendation context based on session history"""
        session = self.get_session()
        if not session:
            return {"recommendation_type": "cold_start"}
        
        interests = session.get_primary_interest_ids()
        metrics = session.get_engagement_metrics()
        
        return {
            "user_interests": interests,
            "engagement": metrics,
            "attention_pattern": metrics["attention_pattern"],
            "is_confused": session.is_user_confused(),
            "session_products": list(session.products.keys()),
        }
    
    def get_global_trends(self) -> Dict:
        """Get global trending products and popular comparisons"""
        if not self.product_view_counts:
            return {"trending": [], "popular_comparisons": []}
        
        trending = sorted(
            self.product_view_counts.items(),
            key=lambda x: x[1],
            reverse=True
        )[:5]
        
        comparisons = sorted(
            self.popular_comparisons.items(),
            key=lambda x: x[1],
            reverse=True
        )[:5]
        
        return {
            "trending": [pid for pid, _ in trending],
            "popular_comparisons": [list(pair) for pair, _ in comparisons],
        }

# Global agent memory instance
agent_memory = AgentMemory()
