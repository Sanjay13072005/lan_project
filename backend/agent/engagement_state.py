# agent/engagement_state.py
# Extended agent state for gamification and engagement tracking

from typing import TypedDict, Optional, List, Dict, Any
from dataclasses import dataclass, field
from enum import Enum


class EngagementMetrics(TypedDict):
    """User engagement and gamification metrics"""
    total_focus_time: float  # Total seconds of FOCUSED state
    products_viewed: List[str]  # Product IDs gazed at
    focus_per_product: Dict[str, float]  # Product ID -> seconds focused
    engagement_score: int  # Points accumulated in session
    session_duration: float  # Session time in seconds
    comparison_count: int  # How many products were compared
    badge_count: int  # Number of badges earned
    current_streak: int  # Consecutive product views
    max_streak: int  # Best streak this session


class GazePattern(TypedDict):
    """Pattern analysis for gaze behavior"""
    product_interest: Dict[str, float]  # Product ID -> interest score (0-100)
    category_preference: Dict[str, float]  # Category -> preference score
    avg_focus_duration: float  # Average dwell time per product
    viewing_sequence: List[str]  # Order of products viewed
    repeat_views: Dict[str, int]  # Product ID -> view count
    last_viewed_product: Optional[str]


class PredictionState(TypedDict):
    """State for predictive intent agent"""
    predicted_next_product: Optional[str]  # AI prediction for next interest
    prediction_confidence: float  # 0-1 confidence score
    predicted_category: Optional[str]  # Likely category
    time_to_prediction: float  # Time since last prediction update
    pre_loaded_reviews: Dict[str, List[str]]  # Reviews ready for predicted products
    pre_loaded_offers: Dict[str, Dict[str, Any]]  # Offers ready for predictions


class GamificationState(TypedDict):
    """Gamification and achievement state"""
    user_badges: List[str]  # List of earned badge IDs
    current_level: int  # User engagement level (1-10)
    points_earned: int  # Total points this session
    streak_active: bool  # If currently on a streak
    recent_achievements: List[str]  # Latest earned badge IDs (for notifications)
    leaderboard_rank: Optional[int]  # User's rank if multi-user


class ExtendedAgentState(TypedDict):
    """Complete extended agent state for high-interactivity"""
    # Original state fields
    gaze_x: float
    gaze_y: float
    attention_state: str
    active_zone: Optional[str]
    metrics: Dict[str, Any]
    state_changed: bool
    previous_state: Optional[str]
    consecutive_frames: int
    reasoning: str
    confidence: float
    selected_tool: Optional[str]
    tool_args: Dict[str, Any]
    ui_action: Optional[Dict[str, Any]]
    tool_result: Optional[str]
    should_act: bool
    error: Optional[str]
    
    # Extended engagement metrics
    engagement_metrics: EngagementMetrics
    gaze_pattern: GazePattern
    prediction_state: PredictionState
    gamification_state: GamificationState
    
    # Coult API context
    coult_user_profile: Optional[Dict[str, Any]]  # User behavior profile from Coult
    coult_insights: Optional[Dict[str, Any]]  # Enriched insights from Coult
    
    # Recommendation context
    recommended_products: List[str]  # Products recommended based on gaze
    recommendation_reasons: Dict[str, str]  # Product ID -> reason for recommendation
    
    # Engagement triggers
    focus_milestone_reached: bool  # 4+ seconds focus triggered
    engagement_level_increased: bool  # User level increased
    badge_earned: Optional[str]  # Badge earned this frame


@dataclass
class Badge:
    """Gamification badge definition"""
    id: str
    name: str
    description: str
    icon: str
    requirement: str
    points_reward: int = 50


# Badge definitions
BADGES = {
    "explorer": Badge(
        id="explorer",
        name="Explorer",
        description="Viewed 10+ products",
        icon="🔍",
        requirement="10+ products viewed",
        points_reward=100
    ),
    "focused_viewer": Badge(
        id="focused_viewer",
        name="Focused Viewer",
        description="Maintained 4+ seconds focus on a product",
        icon="👁️",
        requirement="4+ seconds single focus",
        points_reward=75
    ),
    "comparison_pro": Badge(
        id="comparison_pro",
        name="Comparison Pro",
        description="Compared 5+ products in detail",
        icon="⚖️",
        requirement="5+ product comparisons",
        points_reward=100
    ),
    "fast_scroller": Badge(
        id="fast_scroller",
        name="Fast Scroller",
        description="Viewed products with high velocity",
        icon="⚡",
        requirement="High saccade rate",
        points_reward=50
    ),
    "decision_maker": Badge(
        id="decision_maker",
        name="Decision Maker",
        description="Reached 500+ engagement points",
        icon="🎯",
        requirement="500+ points",
        points_reward=200
    ),
    "streak_master": Badge(
        id="streak_master",
        name="Streak Master",
        description="Maintained 10+ consecutive focused views",
        icon="🔥",
        requirement="10+ streak",
        points_reward=150
    ),
}


# Engagement scoring rules
ENGAGEMENT_SCORING = {
    "focus_per_second": 10,  # Points per second of focused viewing
    "product_view": 5,  # Points per product view
    "comparison": 15,  # Points for product comparison
    "long_focus_4s": 50,  # Bonus for 4+ seconds focus
    "long_focus_8s": 100,  # Bonus for 8+ seconds focus
    "category_switch": 20,  # Points for viewing new category
}
