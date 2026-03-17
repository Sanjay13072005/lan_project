# Quick Setup Guide - High-Interactive AI Solution

## What's New

This enhanced version includes:
- Eye tracking with 4+ second focus triggers for offers and reviews
- LangGraph multi-agent framework for engagement AI
- Coult API integration for real-time behavior analytics
- Dynamic color-coded offer animations (discount tier-based)
- Comprehensive gamification (points, badges, levels, streaks)
- Personalized recommendations from gaze patterns
- Predictive intent agent for anticipating user interests
- Real-time engagement metrics dashboard

## 5-Minute Setup

### 1. Install Dependencies

**Backend:**
```bash
cd backend
pip install -r requirements.txt
```

**Frontend:**
```bash
cd frontend
npm install
```

### 2. Configure Environment

Copy and edit the environment file:
```bash
cp .env.example .env
```

**Add your Coult API credentials:**
```env
COULT_API_KEY=your_api_key_here
COULT_BASE_URL=https://api.coult.ai
TAVILY_API_KEY=your_tavily_key  # Existing
```

### 3. Start Services

**Terminal 1 - Backend:**
```bash
cd backend
python main.py
# Runs on http://localhost:8000
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

### 4. Test It

1. Open http://localhost:5173 in browser
2. Focus on product "SoundPro 360" for 4+ seconds
3. Reviews appear automatically
4. Offer badge pulses with intense animation
5. Check "Your Stats" panel (right side) for engagement metrics
6. Check "Recommended for You" (bottom-left) for suggestions

## File Structure

### Backend Changes
```
backend/
├── agent/
│   ├── engagement_state.py        (NEW - engagement state schema)
│   ├── engagement_nodes.py        (NEW - 6 engagement agents)
│   └── graph.py                   (MODIFIED - extended pipeline)
├── integrations/
│   ├── __init__.py                (NEW)
│   └── coult_client.py            (NEW - Coult API client)
├── api/
│   └── engagement_routes.py       (NEW - engagement endpoints)
└── main.py                        (MODIFIED - add routes + init)
```

### Frontend Changes
```
frontend/src/
├── context/
│   └── EyeTrackingContext.jsx     (NEW - global engagement state)
├── components/
│   ├── OfferBadge.jsx            (NEW - color-coded animations)
│   ├── UserStatsPanel.jsx        (NEW - engagement dashboard)
│   ├── BadgeNotification.jsx     (NEW - achievement notifications)
│   ├── RecommendationCarousel.jsx (NEW - gaze-based suggestions)
│   └── ProductGrid.jsx           (MODIFIED - 4s trigger + OfferBadge)
└── hooks/
    ├── useEngagement.js          (NEW - backend sync)
    └── useFocusTracking.js       (NEW - 4s milestone detection)
```

## Key Features at a Glance

### Focus Trigger (4 Seconds)
When user focuses on product for 4+ seconds:
- Reviews auto-appear
- Offer badge animates with intensity matching discount
- Engagement metrics update
- Coult API receives event
- Recommendation algorithm updates

### Color-Coded Offers
- **<12% discount**: Blue/cyan - subtle pulse
- **12-18% discount**: Orange/yellow - wave motion  
- **20%+ discount**: Red/magenta - fast pulse + glow

### Badges (6 Total)
Unlock by:
- **Explorer**: View 10+ products
- **Focused Viewer**: 4+ second focus
- **Comparison Pro**: Compare 5+ products
- **Fast Scroller**: High velocity viewing
- **Decision Maker**: 500+ points
- **Streak Master**: 10+ consecutive focuses

### Engagement Scoring
```
Per second of focus      → 10 points
Product view            → 5 points
Comparison              → 15 points
4-second focus bonus    → 50 points
8-second focus bonus    → 100 points
Category switch         → 20 points
```

### Recommendations
Based on:
- Products viewed longest
- Category preferences
- Gaze pattern analysis
- Coult behavior insights

Shows:
- 4 recommended products
- Reason for each recommendation
- Auto-rotating carousel (4s intervals)
- Manual navigation controls

## Coult API Integration Points

**Tracked Events:**
- Gaze event (product, coordinates, dwell time)
- Engagement metrics (focus time, points, streak)
- Badge earned (with point rewards)
- Product comparison (with product IDs)

**Data Retrieved:**
- User behavior profile
- Top interests/categories
- Engagement level
- Predicted next product
- Purchase propensity

## Customization

### Change 4-Second Trigger
Edit `frontend/src/components/ProductGrid.jsx`:
```javascript
setTimeout(() => {
  setShowReviews(prev => ({ ...prev, [activeZone]: true }))
}, 4000)  // Change to desired milliseconds
```

### Adjust Engagement Scoring
Edit `backend/agent/engagement_state.py`:
```python
ENGAGEMENT_SCORING = {
    "focus_per_second": 10,      # Change these
    "product_view": 5,
    # ... etc
}
```

### Customize Badges
Edit `backend/agent/engagement_state.py` in `BADGES` dictionary:
```python
BADGES = {
    "your_badge": Badge(
        id="your_badge",
        name="Your Badge",
        description="Your requirement",
        icon="🎯",
        requirement="requirement text",
        points_reward=100
    ),
    # ... more badges
}
```

### Change Offer Colors
Edit `frontend/src/components/OfferBadge.jsx`:
```javascript
const getColorScheme = (discount) => {
    if (discount < 12) {
        return { colors: ['#0ea5e9', ...], ... }  // Your colors
    }
    // ... etc
}
```

## Debug Mode

Check browser console for debug logs:
```
[v0] Focus milestone reached for p2
[v0] Badge tracked: { success: true, ... }
[v0] Metrics synced
[v0] Gaze event tracked: { ... }
```

## Performance Tips

1. **Optimize Coult calls**: Currently batched every 5 seconds
2. **Reduce animation complexity**: Fewer particles = better performance
3. **Lazy load recommendations**: Load on demand instead of always
4. **Use memoization**: React.memo for heavy components

## Troubleshooting

**Q: Offers not animating?**
A: Check Framer Motion import, ensure CSS transforms enabled

**Q: Badges not triggering?**
A: Check engagement metrics updating in console, verify conditions

**Q: No recommendations showing?**
A: Need to view products first, check backend logs

**Q: Coult API errors?**
A: Verify API key, check Coult dashboard status

## Next Steps

1. **Test thoroughly** - Try all badges, focus durations, comparisons
2. **Configure Coult** - Set up API for full behavior analytics
3. **Customize branding** - Colors, badges, messages for your brand
4. **Deploy** - Push to production with environment variables
5. **Monitor** - Track engagement metrics via Coult dashboard

## Documentation

- **Full Guide**: See `INTERACTIVE_FEATURES.md` for complete documentation
- **Original Guide**: See `HACKATHON_IMPLEMENTATION.md` for base features
- **Architecture**: See diagrams and flow in `INTERACTIVE_FEATURES.md`

## Support

Check these files for more info:
- `README.md` - Project overview
- `ARCHITECTURE.md` - System architecture
- `.env.example` - Configuration reference
- Backend logs (port 8000)
- Browser console logs [v0] prefix
