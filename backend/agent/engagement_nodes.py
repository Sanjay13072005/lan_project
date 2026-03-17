# agent/engagement_nodes.py
# LangGraph nodes for engagement tracking, recommendations, and predictive intelligence

import os
from typing import Optional, Dict, List
from datetime import datetime
from agent.engagement_state import (
    ExtendedAgentState, EngagementMetrics, GazePattern, GamificationState,
    PredictionState, BADGES, ENGAGEMENT_SCORING
)
from integrations.coult_client import get_coult_client

# Product catalog
PRODUCTS = {
    "p1": {"name": "Air Glide X9", "category": "running shoes"},
    "p2": {"name": "SoundPro 360", "category": "wireless headphones"},
    "p3": {"name": "ChronoFit Smart", "category": "smart watch"},
    "p4": {"name": "FlexTab Lite", "category": "android tablet"},
}

CATEGORIES = ["running shoes", "wireless headphones", "smart watch", "android tablet"]


# ─────────────────────────────────────────────────────────────────────────────
# Node: track_engagement_metrics
# ─────────────────────────────────────────────────────────────────────────────
def track_engagement_metrics(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Track engagement metrics based on gaze data and attention state.
    Updates focus time, product views, and engagement scoring.
    """
    dwell_ms = state.get("metrics", {}).get("dwell_ms", 0)
    active_zone = state.get("active_zone")
    attention_state = state.get("attention_state")
    
    # Get current metrics
    metrics = state.get("engagement_metrics", {})
    if not metrics:
        metrics = {
            "total_focus_time": 0,
            "products_viewed": [],
            "focus_per_product": {},
            "engagement_score": 0,
            "session_duration": 0,
            "comparison_count": 0,
            "badge_count": 0,
            "current_streak": 0,
            "max_streak": 0,
        }
    
    # Update focus time
    if attention_state == "FOCUSED" and active_zone:
        focus_increment = dwell_ms / 1000  # Convert to seconds
        metrics["total_focus_time"] = metrics.get("total_focus_time", 0) + focus_increment
        
        # Track per-product focus
        focus_dict = metrics.get("focus_per_product", {})
        focus_dict[active_zone] = focus_dict.get(active_zone, 0) + focus_increment
        metrics["focus_per_product"] = focus_dict
        
        # Award points for focus time
        points = int(focus_increment * ENGAGEMENT_SCORING["focus_per_second"])
        
        # Bonus for long focus (4+ seconds)
        if focus_dict[active_zone] >= 4 and focus_dict[active_zone] < 8:
            points += ENGAGEMENT_SCORING["long_focus_4s"]
        elif focus_dict[active_zone] >= 8:
            points += ENGAGEMENT_SCORING["long_focus_8s"]
        
        metrics["engagement_score"] = metrics.get("engagement_score", 0) + points
    
    # Track product views
    if active_zone and active_zone not in metrics.get("products_viewed", []):
        products_viewed = metrics.get("products_viewed", [])
        products_viewed.append(active_zone)
        metrics["products_viewed"] = products_viewed
        metrics["engagement_score"] = metrics.get("engagement_score", 0) + ENGAGEMENT_SCORING["product_view"]
        
        # Update streak
        metrics["current_streak"] = metrics.get("current_streak", 0) + 1
        if metrics["current_streak"] > metrics.get("max_streak", 0):
            metrics["max_streak"] = metrics["current_streak"]
    
    state["engagement_metrics"] = metrics
    
    # Track focus milestone (4+ seconds)
    if active_zone and metrics.get("focus_per_product", {}).get(active_zone, 0) >= 4:
        state["focus_milestone_reached"] = True
    else:
        state["focus_milestone_reached"] = False
    
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Node: analyze_gaze_patterns
# ─────────────────────────────────────────────────────────────────────────────
def analyze_gaze_patterns(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Analyze gaze patterns to understand user interests and preferences.
    Calculates interest scores per product and category.
    """
    metrics = state.get("engagement_metrics", {})
    active_zone = state.get("active_zone")
    dwell_ms = state.get("metrics", {}).get("dwell_ms", 0)
    
    # Initialize pattern
    pattern = state.get("gaze_pattern", {})
    if not pattern:
        pattern = {
            "product_interest": {},
            "category_preference": {},
            "avg_focus_duration": 0,
            "viewing_sequence": [],
            "repeat_views": {},
            "last_viewed_product": None,
        }
    
    # Update viewing sequence and repeat views
    if active_zone:
        viewing_seq = pattern.get("viewing_sequence", [])
        if viewing_seq != active_zone:
            viewing_seq.append(active_zone)
            pattern["viewing_sequence"] = viewing_seq
        
        repeat_views = pattern.get("repeat_views", {})
        repeat_views[active_zone] = repeat_views.get(active_zone, 0) + 1
        pattern["repeat_views"] = repeat_views
        pattern["last_viewed_product"] = active_zone
    
    # Calculate product interest scores (0-100 based on focus time)
    focus_per_product = metrics.get("focus_per_product", {})
    product_interest = {}
    max_focus = max(focus_per_product.values()) if focus_per_product else 1
    
    for product_id, focus_time in focus_per_product.items():
        score = min(100, (focus_time / max_focus) * 100) if max_focus > 0 else 0
        product_interest[product_id] = score
    
    pattern["product_interest"] = product_interest
    
    # Calculate category preferences
    category_pref = {}
    for product_id, interest_score in product_interest.items():
        product = PRODUCTS.get(product_id, {})
        category = product.get("category", "other")
        category_pref[category] = category_pref.get(category, 0) + interest_score
    
    pattern["category_preference"] = category_pref
    
    # Calculate average focus duration
    products_viewed = len(metrics.get("products_viewed", []))
    if products_viewed > 0:
        pattern["avg_focus_duration"] = metrics.get("total_focus_time", 0) / products_viewed
    
    state["gaze_pattern"] = pattern
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Node: predict_user_intent
# ─────────────────────────────────────────────────────────────────────────────
async def predict_user_intent(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Use gaze patterns and Coult insights to predict next product interest.
    Pre-loads reviews and offers for predicted products.
    """
    gaze_pattern = state.get("gaze_pattern", {})
    active_zone = state.get("active_zone")
    
    prediction = state.get("prediction_state", {})
    if not prediction:
        prediction = {
            "predicted_next_product": None,
            "prediction_confidence": 0,
            "predicted_category": None,
            "time_to_prediction": 0,
            "pre_loaded_reviews": {},
            "pre_loaded_offers": {},
        }
    
    # Get Coult insights
    coult = get_coult_client()
    user_id = state.get("user_id", "session_user")
    coult_prediction = await coult.predict_next_interest(user_id)
    
    if coult_prediction:
        prediction["predicted_next_product"] = coult_prediction.get("predicted_product_id")
        prediction["prediction_confidence"] = coult_prediction.get("confidence", 0)
        prediction["predicted_category"] = coult_prediction.get("predicted_category")
        
        # Pre-load reviews for predicted product
        pred_product = prediction.get("predicted_next_product")
        if pred_product:
            # In a real system, fetch reviews from database
            prediction["pre_loaded_reviews"][pred_product] = [
                "⭐⭐⭐⭐⭐ Great quality!",
                "⭐⭐⭐⭐⭐ Highly recommended",
            ]
            prediction["pre_loaded_offers"][pred_product] = {
                "discount": 15,
                "savings": 1000,
                "expires_in_minutes": 60,
            }
    else:
        # Fallback: predict based on gaze patterns
        product_interest = gaze_pattern.get("product_interest", {})
        if product_interest:
            # Find least viewed product in popular category
            viewed_products = set(gaze_pattern.get("viewing_sequence", []))
            category_pref = gaze_pattern.get("category_preference", {})
            
            if category_pref:
                top_category = max(category_pref, key=category_pref.get)
                # Find unviewed product in top category
                for prod_id, prod in PRODUCTS.items():
                    if prod.get("category") == top_category and prod_id not in viewed_products:
                        prediction["predicted_next_product"] = prod_id
                        prediction["prediction_confidence"] = 0.65
                        prediction["predicted_category"] = top_category
                        break
    
    state["prediction_state"] = prediction
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Node: generate_recommendations
# ─────────────────────────────────────────────────────────────────────────────
async def generate_recommendations(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Generate personalized product recommendations based on gaze patterns
    and engagement level.
    """
    gaze_pattern = state.get("gaze_pattern", {})
    engagement_metrics = state.get("engagement_metrics", {})
    
    # Get category preferences
    category_pref = gaze_pattern.get("category_preference", {})
    top_categories = sorted(category_pref.items(), key=lambda x: x[1], reverse=True)[:2]
    
    # Build recommendation list
    recommended = []
    viewed = set(gaze_pattern.get("viewing_sequence", []))
    
    for category, _ in top_categories:
        for prod_id, prod in PRODUCTS.items():
            if prod.get("category") == category and prod_id not in viewed:
                if prod_id not in recommended:
                    recommended.append(prod_id)
    
    # If not enough recommendations, add all unviewed
    for prod_id in PRODUCTS.keys():
        if prod_id not in viewed and len(recommended) < 3:
            recommended.append(prod_id)
    
    state["recommended_products"] = recommended[:4]  # Limit to 4
    
    # Build reasons
    reasons = {}
    for prod_id in recommended[:4]:
        prod = PRODUCTS.get(prod_id, {})
        category = prod.get("category", "")
        reasons[prod_id] = f"Similar to products you viewed in '{category}'"
    
    state["recommendation_reasons"] = reasons
    
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Node: evaluate_gamification
# ─────────────────────────────────────────────────────────────────────────────
def evaluate_gamification(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Evaluate badges earned and update gamification state.
    Triggers achievement notifications.
    """
    metrics = state.get("engagement_metrics", {})
    gamification = state.get("gamification_state", {})
    
    if not gamification:
        gamification = {
            "user_badges": [],
            "current_level": 1,
            "points_earned": 0,
            "streak_active": False,
            "recent_achievements": [],
            "leaderboard_rank": None,
        }
    
    # Update points
    gamification["points_earned"] = metrics.get("engagement_score", 0)
    
    # Calculate level (1-10 based on points)
    points = metrics.get("engagement_score", 0)
    gamification["current_level"] = min(10, 1 + (points // 100))
    
    # Check badge conditions
    earned_badges = []
    current_badges = gamification.get("user_badges", [])
    
    # Explorer badge (10+ products)
    if len(metrics.get("products_viewed", [])) >= 10 and "explorer" not in current_badges:
        earned_badges.append("explorer")
    
    # Focused Viewer badge (4+ seconds)
    if state.get("focus_milestone_reached") and "focused_viewer" not in current_badges:
        earned_badges.append("focused_viewer")
    
    # Comparison Pro (5+ comparisons) - would be tracked separately in real app
    if metrics.get("comparison_count", 0) >= 5 and "comparison_pro" not in current_badges:
        earned_badges.append("comparison_pro")
    
    # Streak Master (10+ streak)
    if metrics.get("max_streak", 0) >= 10 and "streak_master" not in current_badges:
        earned_badges.append("streak_master")
    
    # Decision Maker (500+ points)
    if points >= 500 and "decision_maker" not in current_badges:
        earned_badges.append("decision_maker")
    
    # Add new badges
    for badge_id in earned_badges:
        if badge_id not in current_badges:
            current_badges.append(badge_id)
            gamification["recent_achievements"].append(badge_id)
            # Bonus points for badge
            gamification["points_earned"] += BADGES[badge_id].points_reward
    
    gamification["user_badges"] = current_badges
    gamification["streak_active"] = metrics.get("current_streak", 0) > 0
    
    # Set earned badge for notification
    if earned_badges:
        state["badge_earned"] = earned_badges[0]
        state["engagement_level_increased"] = True
    
    state["gamification_state"] = gamification
    return state


# ─────────────────────────────────────────────────────────────────────────────
# Node: update_coult_profile
# ─────────────────────────────────────────────────────────────────────────────
async def update_coult_profile(state: ExtendedAgentState) -> ExtendedAgentState:
    """
    Send engagement data to Coult API for behavior analytics enrichment.
    """
    coult = get_coult_client()
    if not coult.enabled:
        return state
    
    user_id = state.get("user_id", "session_user")
    active_zone = state.get("active_zone")
    dwell_ms = state.get("metrics", {}).get("dwell_ms", 0)
    attention_state = state.get("attention_state", "")
    
    # Track gaze event
    if active_zone:
        await coult.track_gaze_event(
            user_id=user_id,
            product_id=active_zone,
            gaze_x=state.get("gaze_x", 0),
            gaze_y=state.get("gaze_y", 0),
            dwell_ms=dwell_ms,
            attention_state=attention_state,
        )
    
    # Track engagement events
    if state.get("badge_earned"):
        await coult.track_engagement_event(
            user_id=user_id,
            event_type="badge_earned",
            metadata={"badge_id": state.get("badge_earned")},
        )
    
    # Get enriched profile
    profile = await coult.get_user_profile(user_id)
    state["coult_user_profile"] = profile
    
    # Get insights
    insights = await coult.get_behavior_insights(user_id)
    state["coult_insights"] = insights
    
    return state
