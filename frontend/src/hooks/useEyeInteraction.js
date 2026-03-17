// hooks/useEyeInteraction.js
// Refined eye interaction: 5s focus triggers zoom, 3s reviews, 5s discount, head scroll to home

import { useEffect, useRef, useCallback } from 'react'
import { useGazeStore } from '../store/gazeStore'

export function useEyeInteraction(onProductFocus, onScroll, onInteract, onReturnHome) {
  const focusTimeRef = useRef(0)
  const lastFocusProductRef = useRef(null)
  const blinkCountRef = useRef(0)
  const lastBlinkTimeRef = useRef(0)
  const headStartPitchRef = useRef(null)
  const focusStartTimeRef = useRef(0)

  const gazeX = useGazeStore(s => s.gazeX)
  const gazeY = useGazeStore(s => s.gazeY)
  const gazeConfidence = useGazeStore(s => s.gazeConfidence)
  const isTracking = useGazeStore(s => s.isTracking)

  // ─── DETECT GAZE TARGET (Eyes as Mouse) ────────────────────────────────
  const getGazeTarget = useCallback(() => {
    if (gazeConfidence < 0.7) return null
    const element = document.elementFromPoint(
      gazeX * window.innerWidth,
      gazeY * window.innerHeight
    )
    if (!element) return null
    let card = element.closest('[data-product-id]')
    return card ? card.getAttribute('data-product-id') : null
  }, [gazeX, gazeY, gazeConfidence])

  // ─── 5+ SECOND FOCUS DETECTION ─────────────────────────────────────────
  useEffect(() => {
    if (!isTracking || gazeConfidence < 0.7) return

    const productId = getGazeTarget()

    if (productId && productId === lastFocusProductRef.current) {
      // Same product - accumulate focus time
      focusTimeRef.current += 50

      // ZOOM TRIGGER: 5 seconds of sustained focus
      if (focusTimeRef.current === 5000 && onProductFocus) {
        onProductFocus(productId, 'FOCUS_5SEC')
        console.log(`🎯 5-second focus on product: ${productId}`)
        focusStartTimeRef.current = Date.now()
      }
    } else if (productId) {
      // NEW PRODUCT FOCUSED
      lastFocusProductRef.current = productId
      focusTimeRef.current = 50
      focusStartTimeRef.current = Date.now()
      console.log(`👀 Eyes on product: ${productId}`)
    } else {
      // NOT LOOKING AT PRODUCT
      focusTimeRef.current = 0
      lastFocusProductRef.current = null
    }

    const timer = setTimeout(() => {}, 50)
    return () => clearTimeout(timer)
  }, [gazeX, gazeY, gazeConfidence, isTracking, getGazeTarget, onProductFocus])

  // ─── HEAD SCROLL DETECTION (for return-to-home) ─────────────────────────
  useEffect(() => {
    if (!isTracking) return

    if (gazeY < 0.2 && headStartPitchRef.current === null) {
      // Head started at top
      headStartPitchRef.current = gazeY
    } else if (gazeY > 0.9 && headStartPitchRef.current !== null && headStartPitchRef.current < 0.3) {
      // Head moved from top to bottom - RETURN HOME
      headStartPitchRef.current = null
      if (onReturnHome) {
        onReturnHome()
        console.log('🏠 Head scroll detected - returning to home')
      }
    } else if (gazeY < 0.2 || gazeY > 0.8) {
      // Still in scroll zone
      headStartPitchRef.current = gazeY
    } else {
      // Back to middle - reset
      headStartPitchRef.current = null
    }
  }, [gazeY, isTracking, onReturnHome])

  // ─── BLINK = CLICK (Switch Product) ────────────────────────────────────
  useEffect(() => {
    if (!isTracking) return

    if (gazeConfidence < 0.25) {
      // Eyes squeezed/closed
      const now = Date.now()
      const timeSinceLastBlink = now - lastBlinkTimeRef.current

      if (timeSinceLastBlink > 150) {
        // Prevent spam - min 150ms between detections
        blinkCountRef.current++
        lastBlinkTimeRef.current = now

        console.log(`👁️ Eye squint/blink #${blinkCountRef.current}`)

        // Single blink = click/interact on focused product
        const productId = lastFocusProductRef.current
        if (productId && onInteract) {
          onInteract(productId)
          console.log(`🖱️ Eye-click on ${productId}`)
          blinkCountRef.current = 0
        }

        // Double-blink in 400ms = purchase
        if (blinkCountRef.current >= 2) {
          console.log(`💳 Double-blink purchase on ${productId}`)
          blinkCountRef.current = 0
        }

        setTimeout(() => {
          blinkCountRef.current = 0
        }, 400)
      }
    }
  }, [gazeConfidence, isTracking, onInteract])

  return {
    getFocusedProduct: getGazeTarget,
    getFocusTime: () => focusTimeRef.current,
    getGazePosition: () => ({ x: gazeX, y: gazeY }),
  }
}
