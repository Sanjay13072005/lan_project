// hooks/useFocusTracking.js
// Hook for tracking 4+ second focus milestones and triggering engagement updates

import { useEffect, useRef } from 'react'
import { useEyeTracking } from '../context/EyeTrackingContext'
import { useGazeStore } from '../store/gazeStore'
import { useEngagement } from './useEngagement'

const FOCUS_MILESTONE_TIME = 4000  // 4 seconds in milliseconds

export function useFocusTracking(userId = 'session_user') {
  const {
    engagementMetrics,
    updateEngagementMetrics,
    updateGazePattern,
    gazePattern,
  } = useEyeTracking()

  const { trackGazeEvent, trackBadgeEarned } = useEngagement(userId)

  const { activeZone, attentionState, dwellMs } = useGazeStore()
  const focusTimersRef = useRef({})
  const focusMilestoneRef = useRef({})

  // Monitor focus duration and trigger milestone at 4 seconds
  useEffect(() => {
    if (attentionState !== 'FOCUSED' || !activeZone) {
      // Clear timers if not focused
      Object.values(focusTimersRef.current).forEach(timer => clearTimeout(timer))
      focusTimersRef.current = {}
      return
    }

    // Track current focus for this product
    const focusTime = engagementMetrics.focus_per_product?.[activeZone] || 0
    
    // Check if milestone already triggered
    if (focusTime >= 4 && !focusMilestoneRef.current[activeZone]) {
      focusMilestoneRef.current[activeZone] = true
      
      // Trigger milestone
      console.log(`[v0] Focus milestone reached for ${activeZone}`)
      
      // Send to backend
      trackGazeEvent(activeZone, dwellMs || 4000, attentionState)
      
      // Check for focused viewer badge
      if (focusTime >= 4 && focusTime < 8) {
        const badges = engagementMetrics.engagement_score ? [] : []
        if (!badges.includes('focused_viewer')) {
          trackBadgeEarned('focused_viewer')
        }
      }
    }

    // Set next milestone check if not at 4 seconds yet
    if (focusTime < 4) {
      const remainingTime = (4 - focusTime) * 1000
      
      if (focusTimersRef.current[activeZone]) {
        clearTimeout(focusTimersRef.current[activeZone])
      }

      focusTimersRef.current[activeZone] = setTimeout(() => {
        console.log(`[v0] 4-second focus milestone reached for ${activeZone}`)
        focusMilestoneRef.current[activeZone] = true
        trackGazeEvent(activeZone, 4000, 'FOCUSED')
      }, remainingTime)
    }

    return () => {
      Object.values(focusTimersRef.current).forEach(timer => {
        if (timer) clearTimeout(timer)
      })
    }
  }, [attentionState, activeZone, engagementMetrics, dwellMs, trackGazeEvent, trackBadgeEarned])

  // Reset milestone when focus lost
  useEffect(() => {
    if (attentionState !== 'FOCUSED') {
      focusMilestoneRef.current = {}
    }
  }, [attentionState])

  // Detect pattern changes
  useEffect(() => {
    if (!activeZone || !engagementMetrics.products_viewed) return

    const newPattern = {
      ...gazePattern,
      product_interest: engagementMetrics.focus_per_product || {},
      viewing_sequence: engagementMetrics.products_viewed,
    }

    // Calculate category preferences
    const categoryPref = {}
    const products = {
      p1: 'running shoes',
      p2: 'wireless headphones',
      p3: 'smart watch',
      p4: 'android tablet',
    }

    engagementMetrics.products_viewed?.forEach(productId => {
      const category = products[productId] || 'other'
      const focusTime = engagementMetrics.focus_per_product?.[productId] || 0
      categoryPref[category] = (categoryPref[category] || 0) + focusTime
    })

    newPattern.category_preference = categoryPref

    // Calculate average focus
    if (engagementMetrics.products_viewed?.length > 0) {
      newPattern.avg_focus_duration =
        engagementMetrics.total_focus_time / engagementMetrics.products_viewed.length
    }

    updateGazePattern(newPattern)
  }, [
    activeZone,
    engagementMetrics.products_viewed,
    engagementMetrics.focus_per_product,
    engagementMetrics.total_focus_time,
    gazePattern,
    updateGazePattern,
  ])
}
