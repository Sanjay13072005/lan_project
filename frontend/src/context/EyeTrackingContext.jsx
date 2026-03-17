// context/EyeTrackingContext.jsx
// Global context for eye tracking data and engagement metrics

import React, { createContext, useContext, useState, useCallback } from 'react'

const EyeTrackingContext = createContext(null)

export function EyeTrackingProvider({ children }) {
  // Engagement metrics
  const [engagementMetrics, setEngagementMetrics] = useState({
    total_focus_time: 0,
    products_viewed: [],
    focus_per_product: {},
    engagement_score: 0,
    session_duration: 0,
    comparison_count: 0,
    badge_count: 0,
    current_streak: 0,
    max_streak: 0,
  })

  // Gaze patterns
  const [gazePattern, setGazePattern] = useState({
    product_interest: {},
    category_preference: {},
    avg_focus_duration: 0,
    viewing_sequence: [],
    repeat_views: {},
    last_viewed_product: null,
  })

  // Gamification state
  const [gamificationState, setGamificationState] = useState({
    user_badges: [],
    current_level: 1,
    points_earned: 0,
    streak_active: false,
    recent_achievements: [],
    leaderboard_rank: null,
  })

  // Predictions and recommendations
  const [predictions, setPredictions] = useState({
    predicted_next_product: null,
    prediction_confidence: 0,
    predicted_category: null,
  })

  const [recommendations, setRecommendations] = useState({
    products: [],
    reasons: {},
  })

  // Badge notifications queue
  const [badgeNotifications, setBadgeNotifications] = useState([])

  // Update engagement metrics
  const updateEngagementMetrics = useCallback((metrics) => {
    setEngagementMetrics(prev => ({
      ...prev,
      ...metrics
    }))
  }, [])

  // Update gaze pattern
  const updateGazePattern = useCallback((pattern) => {
    setGazePattern(prev => ({
      ...prev,
      ...pattern
    }))
  }, [])

  // Update gamification
  const updateGamificationState = useCallback((gamif) => {
    setGamificationState(prev => ({
      ...prev,
      ...gamif
    }))
  }, [])

  // Update predictions
  const updatePredictions = useCallback((pred) => {
    setPredictions(prev => ({
      ...prev,
      ...pred
    }))
  }, [])

  // Update recommendations
  const updateRecommendations = useCallback((recs) => {
    setRecommendations(recs)
  }, [])

  // Add badge notification
  const addBadgeNotification = useCallback((badgeId) => {
    const id = Date.now()
    setBadgeNotifications(prev => [...prev, { id, badgeId }])
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
      setBadgeNotifications(prev => prev.filter(n => n.id !== id))
    }, 4000)
  }, [])

  const value = {
    // Metrics
    engagementMetrics,
    gazePattern,
    gamificationState,
    predictions,
    recommendations,
    badgeNotifications,
    
    // Updaters
    updateEngagementMetrics,
    updateGazePattern,
    updateGamificationState,
    updatePredictions,
    updateRecommendations,
    addBadgeNotification,
  }

  return (
    <EyeTrackingContext.Provider value={value}>
      {children}
    </EyeTrackingContext.Provider>
  )
}

export function useEyeTracking() {
  const context = useContext(EyeTrackingContext)
  if (!context) {
    throw new Error('useEyeTracking must be used within EyeTrackingProvider')
  }
  return context
}
