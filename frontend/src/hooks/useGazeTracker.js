// hooks/useGazeTracker.js
// MediaPipe FaceMesh iris tracking hook
// Iris landmarks: 468 (left), 473 (right) + surrounding points

import { useEffect, useRef, useCallback } from 'react'
import { useGazeStore } from '../store/gazeStore'
import {
  GazeWindowManager,
  KalmanFilterGaze,
  GazeCalibration,
  detectFixationsEnhanced,
  calcSaccadeRate,
  calcDwellTime,
  deriveAttentionStateEnhanced,
} from '../utils/gazeAnalyzerPro'
import { getZoneAtGaze, getZoneRect, updateAllZones } from '../utils/zoneMapper'

// MediaPipe iris landmark indices
const LEFT_IRIS_CENTER  = 468
const RIGHT_IRIS_CENTER = 473
const LEFT_EYE_INNER   = 133
const LEFT_EYE_OUTER   = 33
const RIGHT_EYE_INNER  = 362
const RIGHT_EYE_OUTER  = 263

const gazeManager = new GazeWindowManager()
const kalmanFilter = new KalmanFilterGaze(0.0001, 0.00015)
const gazeCalibration = new GazeCalibration()
let blinkBuffer = []   // timestamps of blinks for rate calc

export function useGazeTracker(videoRef) {
  const faceMeshRef = useRef(null)
  const cameraRef   = useRef(null)
  const frameRef    = useRef(0)

  const setGaze          = useGazeStore(s => s.setGaze)
  const setMetrics       = useGazeStore(s => s.setMetrics)
  const setActiveZone    = useGazeStore(s => s.setActiveZone)
  const setAttentionState = useGazeStore(s => s.setAttentionState)
  const setTracking      = useGazeStore(s => s.setTracking)

  // ─── Process each FaceMesh result ────────────────────────────────────────
  const onResults = useCallback((results) => {
    if (!results.multiFaceLandmarks?.length) return

    const landmarks = results.multiFaceLandmarks[0]
    const now = Date.now()
    frameRef.current++

    // ── 1. Extract iris gaze point ─────────────────────────────────────────
    const leftIris  = landmarks[LEFT_IRIS_CENTER]
    const rightIris = landmarks[RIGHT_IRIS_CENTER]

    // Average both irises for gaze point (flip x because mirror mode)
    const rawX = 1 - ((leftIris.x + rightIris.x) / 2)
    const rawY = (leftIris.y + rightIris.y) / 2

    // ── 1b. Apply Kalman filter for smoothing (PRO enhancement) ──────────────
    const smoothedGaze = kalmanFilter.update({ x: rawX, y: rawY, timestamp: now })
    const smoothX = smoothedGaze.x
    const smoothY = smoothedGaze.y

    // ── 1c. Apply calibration if available ─────────────────────────────────
    const calibratedGaze = gazeCalibration.calibrate(smoothX, smoothY)
    const finalX = calibratedGaze.x
    const finalY = calibratedGaze.y

    // ── 2. Confidence: based on visibility of iris landmarks ───────────────
    const confidence = Math.min(
      leftIris.visibility ?? 1,
      rightIris.visibility ?? 1
    )

    setGaze(finalX, finalY, confidence)

    // ── 3. Push to gaze window (using smoothed/calibrated point) ────────────
    gazeManager.push({ x: finalX, y: finalY, timestamp: now })
    const gazeWindow = gazeManager.getWindow()
    const velocities = gazeManager.getVelocities()

    // ── 4. Detect blinks (eye aspect ratio) ───────────────────────────────
    const leftEAR  = eyeAspectRatio(landmarks, [33,160,158,133,153,144])
    const rightEAR = eyeAspectRatio(landmarks, [362,385,387,263,373,380])
    const avgEAR   = (leftEAR + rightEAR) / 2
    if (avgEAR < 0.2) {
      // Blink detected — throttle to avoid duplicates
      const lastBlink = blinkBuffer[blinkBuffer.length - 1]
      if (!lastBlink || now - lastBlink > 200) {
        blinkBuffer.push(now)
      }
    }
    // Keep only last 60s of blinks
    blinkBuffer = blinkBuffer.filter(t => now - t < 60000)
    const blinkRate = blinkBuffer.length  // blinks per last minute

    // ── 5. Compute metrics every 10 frames ────────────────────────────────
    if (frameRef.current % 10 === 0) {
      updateAllZones()

      const velocity    = gazeManager.getLatestVelocity()
      const saccadeRate = calcSaccadeRate(gazeWindow)
      const fixations   = detectFixationsEnhanced(gazeWindow, velocities)
      const activeZone  = getZoneAtGaze(finalX, finalY)
      const zoneRect    = activeZone ? getZoneRect(activeZone) : null
      const dwellMs     = zoneRect ? calcDwellTime(gazeWindow, zoneRect) : 0

      setActiveZone(activeZone)
      setMetrics({
        velocity,
        fixationCount: fixations.length,
        saccadeRate: Math.round(saccadeRate * 10) / 10,
        dwellMs,
        blinkRate,
        smoothingActive: true,
        calibrated: gazeCalibration.isCalibrated,
      })

      // ── 6. Derive attention state (with confidence) ────────────────────
      const { state, confidence: stateConfidence } = deriveAttentionStateEnhanced({ 
        velocity, 
        saccadeRate, 
        dwellMs, 
        blinkRate 
      })
      setAttentionState(state, stateConfidence)
    }
  }, [setGaze, setMetrics, setActiveZone, setAttentionState])

  // ─── Start Tracking ───────────────────────────────────────────────────────
  const startTracking = useCallback(async () => {
    if (!videoRef.current) return

    // FaceMesh setup
    const faceMesh = new window.FaceMesh({
      locateFile: (file) =>
        `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
    })

    faceMesh.setOptions({
      maxNumFaces: 1,
      refineLandmarks: true,       // enables iris tracking (468-477)
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5,
    })

    faceMesh.onResults(onResults)
    faceMeshRef.current = faceMesh

    // Camera setup
    const camera = new window.Camera(videoRef.current, {
      onFrame: async () => {
        await faceMesh.send({ image: videoRef.current })
      },
      width: 640,
      height: 480,
      facingMode: 'user',
    })

    await camera.start()
    cameraRef.current = camera
    setTracking(true)
    gazeManager.clear()
    kalmanFilter.reset()
  }, [videoRef, onResults, setTracking])

  // ─── Stop Tracking ────────────────────────────────────────────────────────
  const stopTracking = useCallback(() => {
    cameraRef.current?.stop()
    setTracking(false)
  }, [setTracking])
  
  // ─── Calibration Functions ────────────────────────────────────────────────
  const recordCalibrationPoint = useCallback((screenX, screenY) => {
    const gazeWindow = gazeManager.getWindow()
    if (gazeWindow.length === 0) return false
    
    const recentGaze = gazeWindow[gazeWindow.length - 1]
    gazeCalibration.recordPoint(screenX, screenY, recentGaze.x, recentGaze.y)
    return true
  }, [])

  const computeCalibration = useCallback(() => {
    return gazeCalibration.computeTransformation()
  }, [])

  const getCalibrationStatus = useCallback(() => ({
    isCalibrated: gazeCalibration.isCalibrated,
    pointCount: gazeCalibration.calibrationPoints.length,
    progress: gazeCalibration.getCalibrationProgress(),
  }), [])

  const resetCalibration = useCallback(() => {
    gazeCalibration.reset()
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => { cameraRef.current?.stop() }
  }, [])

  return { 
    startTracking, 
    stopTracking,
    recordCalibrationPoint,
    computeCalibration,
    getCalibrationStatus,
    resetCalibration,
  }
}

// ─── Eye Aspect Ratio (blink detection) ───────────────────────────────────────
// EAR = (|p2-p6| + |p3-p5|) / (2 * |p1-p4|)
function eyeAspectRatio(landmarks, indices) {
  const pts = indices.map(i => landmarks[i])
  const v1 = dist(pts[1], pts[5])
  const v2 = dist(pts[2], pts[4])
  const h  = dist(pts[0], pts[3])
  return h > 0 ? (v1 + v2) / (2 * h) : 0
}

function dist(a, b) {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.sqrt(dx * dx + dy * dy)
}
