// hooks/useEngagement.js
// Hook for syncing engagement metrics with backend and managing gamification

import { useEffect, useCallback, useRef } from 'react'
import { useEyeTracking } from '../context/EyeTrackingContext'
import { useGazeStore } from '../store/gazeStore'

const BACKEND_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000'

export function useEngagement(userId = 'session_user') {
  const {
    engagementMetrics,
    updateEngagementMetrics,
    updateGazePattern,
    updateGamificationState,
    updateRecommendations,
    updatePredictions,
    addBadgeNotification,
  } = useEyeTracking()

  const gazeStore = useGazeStore()
  const syncIntervalRef = useRef(null)
  const metricsQueueRef = useRef([])

  // Track gaze event
  const trackGazeEvent = useCallback(async (product_id, dwell_ms, attention_state) => {
    if (!product_id) return

    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/track-gaze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          product_id,
          gaze_x: gazeStore.gazeX,
          gaze_y: gazeStore.gazeY,
          dwell_ms,
          attention_state,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('[v0] Gaze event tracked:', data)
      }
    } catch (error) {
      console.error('[v0] Failed to track gaze event:', error)
    }
  }, [userId, gazeStore.gazeX, gazeStore.gazeY])

  // Sync metrics periodically
  const syncMetrics = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          total_focus_time: engagementMetrics.total_focus_time,
          products_viewed: engagementMetrics.products_viewed,
          engagement_score: engagementMetrics.engagement_score,
          current_streak: engagementMetrics.current_streak,
        }),
      })

      if (response.ok) {
        console.log('[v0] Metrics synced')
      }
    } catch (error) {
      console.error('[v0] Failed to sync metrics:', error)
    }
  }, [userId, engagementMetrics])

  // Fetch recommendations
  const fetchRecommendations = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/recommendations/${userId}`)
      if (response.ok) {
        const data = await response.json()
        updateRecommendations({
          products: data.recommended_products,
          reasons: data.reasons,
        })
        
        if (data.prediction) {
          updatePredictions({
            predicted_next_product: data.prediction.predicted_product_id,
            prediction_confidence: data.prediction.confidence,
            predicted_category: data.prediction.predicted_category,
          })
        }
      }
    } catch (error) {
      console.error('[v0] Failed to fetch recommendations:', error)
    }
  }, [userId, updateRecommendations, updatePredictions])

  // Track badge earned
  const trackBadgeEarned = useCallback(async (badgeId) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/badge-earned`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId, badge_id: badgeId }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log('[v0] Badge tracked:', data)
        addBadgeNotification(badgeId)
        // Add points
        if (data.points_reward) {
          updateGamificationState({
            points_earned: (engagementMetrics.engagement_score || 0) + data.points_reward,
          })
        }
      }
    } catch (error) {
      console.error('[v0] Failed to track badge:', error)
    }
  }, [userId, updateGamificationState, engagementMetrics.engagement_score, addBadgeNotification])

  // Track comparison
  const trackComparison = useCallback(async (productIds) => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/comparison`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          product_ids: productIds,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.points_awarded) {
          updateEngagementMetrics({
            engagement_score: (engagementMetrics.engagement_score || 0) + data.points_awarded,
            comparison_count: (engagementMetrics.comparison_count || 0) + 1,
          })
        }
      }
    } catch (error) {
      console.error('[v0] Failed to track comparison:', error)
    }
  }, [userId, engagementMetrics.engagement_score, engagementMetrics.comparison_count, updateEngagementMetrics])

  // Get user profile
  const getUserProfile = useCallback(async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/engagement/user-profile/${userId}`)
      if (response.ok) {
        const data = await response.json()
        return data
      }
    } catch (error) {
      console.error('[v0] Failed to fetch user profile:', error)
    }
    return null
  }, [userId])

  // Setup periodic sync
  useEffect(() => {
    syncIntervalRef.current = setInterval(() => {
      syncMetrics()
      fetchRecommendations()
    }, 5000)

    return () => {
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current)
      }
    }
  }, [syncMetrics, fetchRecommendations])

  return {
    trackGazeEvent,
    syncMetrics,
    fetchRecommendations,
    trackBadgeEarned,
    trackComparison,
    getUserProfile,
  }
}
