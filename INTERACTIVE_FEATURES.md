# High-Interactive AI Product Solution - Implementation Guide

## Overview

This document outlines the complete implementation of a high-interactive e-commerce platform with eye tracking, LangGraph agentic framework, Coult API integration, and comprehensive gamification.

## Key Features Implemented

### 1. Eye Tracking Integration with 4+ Second Focus Triggers

**Components:**
- `frontend/src/context/EyeTrackingContext.jsx` - Global engagement state management
- `frontend/src/hooks/useFocusTracking.js` - 4+ second focus milestone tracking
- Updated `frontend/src/components/ProductGrid.jsx` - Reduced review trigger from 5s to 4s

**Behavior:**
- When user focuses on product for 4+ seconds:
  - Reviews automatically display with smooth fade-in
  - Animated offer badges appear with intense animations
  - Focused Viewer badge eligible for earn
  - Event sent to Coult API for behavior tracking

**Integration Points:**
```javascript
// In ProductGrid, reviews trigger at 4 seconds
setTimeout(() => {
  setShowReviews(prev => ({ ...prev, [activeZone]: true }))
}, 4000)  // Changed from 5000ms
```

### 2. LangGraph Multi-Agent Framework Extensions

**New Agent Nodes:**
- `backend/agent/engagement_nodes.py`:
  - `track_engagement_metrics` - Scores focus time, product views, streaks
  - `analyze_gaze_patterns` - Builds interest maps from gaze data
  - `predict_user_intent` - ML prediction for next product interest
  - `generate_recommendations` - Personalized product suggestions
  - `evaluate_gamification` - Badge earning logic and level calculation
  - `update_coult_profile` - Enriches Coult user profile

**Updated Pipeline:**
```
analyze_state → decide_action → [call_tool | skip] → track_engagement 
→ analyze_patterns → predict_intent → generate_recommendations 
→ evaluate_gamification → update_coult → format_response → END
```

**State Extensions:**
- `backend/agent/engagement_state.py` - Extended AgentState with:
  - EngagementMetrics (focus time, points, streaks)
  - GazePattern (product interest, category preference)
  - GamificationState (badges, level, achievements)
  - PredictionState (predicted next product, confidence)

### 3. Coult API Integration

**Client:**
- `backend/integrations/coult_client.py` - Async Coult API client

**Capabilities:**
- Track gaze events in real-time
- Batch gaze event processing
- Get enriched user profiles
- Receive behavior insights
- ML predictions for next product interest
- Track engagement events (badges, comparisons, purchases)

**Environment Variables:**
```env
COULT_API_KEY=your_coult_api_key_here
COULT_BASE_URL=https://api.coult.ai
```

**API Routes:**
- `POST /api/engagement/track-gaze` - Send gaze event
- `POST /api/engagement/metrics` - Update engagement metrics
- `GET /api/engagement/recommendations/{user_id}` - Fetch recommendations
- `GET /api/engagement/gamification/{user_id}` - Get gamification stats
- `POST /api/engagement/badge-earned` - Track badge achievement
- `POST /api/engagement/comparison` - Track product comparison
- `GET /api/engagement/user-profile/{user_id}` - Get enriched profile
- `WS /api/engagement/ws/engagement/{user_id}` - Real-time updates

### 4. Dynamic Color-Coded Offer Animations

**Component:**
- `frontend/src/components/OfferBadge.jsx`

**Color Scheme Based on Discount Tier:**

| Discount | Colors | Animation | Intensity |
|----------|--------|-----------|-----------|
| <12% | Blue/Cyan | Subtle pulse | Subtle (scale 1.05) |
| 12-18% | Orange/Yellow | Medium wave | Medium (scale 1.08, wave motion) |
| 20%+ | Red/Magenta | Fast pulse + glow | Vivid (scale 1.12, intense glow) |

**Features:**
- Smooth gradient transitions
- Dynamic glow effects intensify with discount
- Auto-breathing animation while focused
- Framer Motion for smooth performance

```jsx
// Usage in ProductGrid
<OfferBadge discount={product_discount} isFocused={isFocused} />
```

### 5. Comprehensive Gamification System

**Components:**
- `frontend/src/components/UserStatsPanel.jsx` - Dashboard with stats
- `frontend/src/components/BadgeNotification.jsx` - Achievement notifications

**Badges:**

| Badge | Requirement | Icon | Points |
|-------|-------------|------|--------|
| Explorer | View 10+ products | 🔍 | 100 |
| Focused Viewer | 4+ seconds focus | 👁️ | 75 |
| Comparison Pro | 5+ comparisons | ⚖️ | 100 |
| Fast Scroller | High velocity | ⚡ | 50 |
| Decision Maker | 500+ points | 🎯 | 200 |
| Streak Master | 10+ consecutive | 🔥 | 150 |

**Engagement Scoring:**
```python
ENGAGEMENT_SCORING = {
    "focus_per_second": 10,      # Points per second
    "product_view": 5,           # Per view
    "comparison": 15,            # Per comparison
    "long_focus_4s": 50,         # Bonus at 4s
    "long_focus_8s": 100,        # Bonus at 8s
    "category_switch": 20,       # New category
}
```

**Level System:**
- Levels 1-10 calculated from engagement points
- Progress bar shows points to next level
- Level up notifications with celebratory animations

### 6. Personalized Recommendation Engine

**Component:**
- `frontend/src/components/RecommendationCarousel.jsx`

**Features:**
- Gaze-pattern based recommendations
- Interest-driven category suggestions
- Auto-rotating carousel (4-second intervals)
- Detailed reason for each recommendation
- Manual navigation with keyboard/buttons

**Recommendation Logic:**
1. Analyze viewed products and focus duration
2. Identify top categories of interest
3. Find unviewed products in those categories
4. Rank by user engagement level
5. Present with personalized "why" message

### 7. Predictive Intent Agent

**Integration:**
- Embedded in `backend/agent/engagement_nodes.py`
- Runs on every gaze frame
- Pre-loads reviews and offers for predicted products

**Predictions Include:**
- Predicted next product ID
- Confidence score (0-1)
- Predicted category
- Recommended products
- Pre-loaded reviews/offers

### 8. Frontend Integration Hooks

**Custom Hooks:**
- `frontend/src/hooks/useEngagement.js` - Backend sync and API calls
- `frontend/src/hooks/useFocusTracking.js` - Focus milestone detection

**Usage:**
```jsx
const { trackGazeEvent, trackBadgeEarned, fetchRecommendations } = useEngagement(userId)
useFocusTracking(userId)
```

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      Frontend (React)                            │
├─────────────────────────────────────────────────────────────────┤
│ EyeTrackingProvider (Context)                                   │
│  ├─ Engagement Metrics                                          │
│  ├─ Gaze Patterns                                               │
│  ├─ Gamification State                                          │
│  └─ Badge Notifications                                         │
│                                                                  │
│ Components:                                                     │
│  ├─ ProductGrid (4s focus trigger)                             │
│  ├─ OfferBadge (color-coded animations)                        │
│  ├─ UserStatsPanel (engagement dashboard)                      │
│  ├─ RecommendationCarousel (gaze-based)                        │
│  └─ BadgeNotificationContainer (achievements)                  │
└──────────────┬──────────────────────────────────────────────────┘
               │ WebSocket + REST API
┌──────────────▼──────────────────────────────────────────────────┐
│                   Backend (FastAPI)                             │
├─────────────────────────────────────────────────────────────────┤
│ LangGraph Agent Pipeline                                       │
│  ├─ analyze_state                                              │
│  ├─ decide_action                                              │
│  ├─ call_tool                                                  │
│  ├─ track_engagement_metrics                                   │
│  ├─ analyze_gaze_patterns                                      │
│  ├─ predict_user_intent                                        │
│  ├─ generate_recommendations                                   │
│  ├─ evaluate_gamification                                      │
│  ├─ update_coult_profile                                       │
│  └─ format_response                                            │
│                                                                  │
│ API Routes:                                                    │
│  ├─ /api/engagement/track-gaze                                 │
│  ├─ /api/engagement/metrics                                    │
│  ├─ /api/engagement/recommendations/{user_id}                  │
│  ├─ /api/engagement/gamification/{user_id}                     │
│  ├─ /api/engagement/badge-earned                               │
│  └─ /api/engagement/comparison                                 │
└──────────────┬──────────────────────────────────────────────────┘
               │ HTTP API Calls
┌──────────────▼──────────────────────────────────────────────────┐
│              Coult API (Real-time Analytics)                    │
├─────────────────────────────────────────────────────────────────┤
│ • Gaze event tracking                                          │
│ • User behavior profiling                                      │
│ • Engagement analytics                                         │
│ • Predictive ML models                                         │
│ • Behavior insights                                            │
└──────────────────────────────────────────────────────────────────┘
```

## Setup & Installation

### Backend Setup

1. **Install dependencies:**
```bash
cd backend
pip install -r requirements.txt
```

2. **Configure environment:**
```bash
cp ../.env.example .env
# Edit .env with your Coult API credentials
```

3. **Run backend:**
```bash
python main.py
# Server runs on http://localhost:8000
```

### Frontend Setup

1. **Install dependencies:**
```bash
cd frontend
npm install
```

2. **Run development server:**
```bash
npm run dev
# Server runs on http://localhost:5173
```

## Testing the Features

### Test 4+ Second Focus Trigger

1. Open app and focus on "SoundPro 360" product
2. After 4 seconds:
   - Reviews should appear with fade-in animation
   - Offer badge should pulse with intense animation
   - Backend receives gaze event

### Test Color-Coded Offers

Check each product's discount and confirm animation intensity:
- Air Glide X9 (18%): Red/magenta with fast pulse
- SoundPro 360 (15%): Orange/yellow with wave motion
- ChronoFit Smart (20%): Red/magenta with intense glow
- FlexTab Lite (12%): Blue/cyan with subtle pulse

### Test Gamification

1. View 10+ products → Explorer badge
2. Focus 4+ seconds on one product → Focused Viewer badge
3. Reach 500+ points → Decision Maker badge
4. Check Level progress bar and badge panel

### Test Recommendations

1. View multiple products in one category
2. Check RecommendationCarousel (bottom-left)
3. Should recommend products in similar category
4. Navigate carousel manually or let it auto-rotate

## Performance Optimization

**Key Optimizations:**
- Batched Coult API calls (5-second intervals)
- Debounced state updates
- Memoized components (React.memo)
- Framer Motion GPU acceleration
- Lazy loading recommendations

## Security & Privacy

**Important Notes:**
1. Eye tracking data is processed locally first
2. Only aggregated metrics sent to Coult
3. PII never transmitted
4. Coult API calls use HTTPS
5. User consent recommended via privacy notice

## Environment Variables Reference

```env
# Coult Integration
COULT_API_KEY=                    # Required for Coult features
COULT_BASE_URL=https://api.coult.ai

# Tavily (existing)
TAVILY_API_KEY=                   # For product research

# Frontend
FRONTEND_URL=http://localhost:5173

# Gamification Thresholds
ENGAGEMENT_POINTS_PER_SECOND=10
ENGAGEMENT_POINTS_COMPARISON=15
ENGAGEMENT_BONUS_4SEC=50
ENGAGEMENT_BONUS_8SEC=100
```

## Future Enhancements

1. **A/B Testing** - Test different offer strategies
2. **Multi-user Leaderboards** - Competitive engagement
3. **Custom Badge System** - Brand-specific achievements
4. **Advanced ML** - Coult model training
5. **Mobile Optimization** - Responsive eye tracking
6. **Analytics Dashboard** - Full engagement analytics
7. **Export Reports** - User engagement history
8. **Webhook Integrations** - External system notifications

## Troubleshooting

**Issue:** Offers not showing animations
- **Solution:** Ensure Framer Motion is properly imported and browser supports transforms

**Issue:** Badges not triggering
- **Solution:** Check console logs, verify engagement metrics are updating

**Issue:** Coult API not responding
- **Solution:** Verify API key in .env, check Coult dashboard for status

**Issue:** Recommendations empty
- **Solution:** Ensure products viewed first, check backend logs for errors

## Support

For issues or questions:
1. Check browser console for [v0] debug logs
2. Review backend logs at port 8000
3. Verify all environment variables set
4. Check Coult API dashboard for errors

## License

Proprietary - for authorized use only
