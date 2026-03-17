// utils/gazeAnalyzerPro.js
// Enhanced gaze analysis with Kalman filtering, calibration, and improved fixation detection
// For maximum hackathon impact

// ─── Constants ────────────────────────────────────────────────────────────────
const FIXATION_VELOCITY_THRESHOLD = 0.022  // Tighter threshold for accuracy
const FIXATION_DURATION_MS        = 120    // 120ms minimum fixation
const DWELL_FOCUSED_MS            = 2500   // 2.5s to trigger FOCUSED
const SACCADE_RATE_CONFUSED       = 7      // saccades/sec
const BLINK_RATE_CONFUSED         = 25     // blinks/min
const VELOCITY_DISTRACTED         = 0.10   // high velocity → DISTRACTED

// Kalman filter constants
const KALMAN_PROCESS_NOISE = 0.0001  // How much we trust the model
const KALMAN_MEASUREMENT_NOISE = 0.0001  // How much we trust measurements

// ─── Kalman Filter for Gaze Smoothing ─────────────────────────────────────────
export class KalmanFilterGaze {
  constructor(processNoise = KALMAN_PROCESS_NOISE, measurementNoise = KALMAN_MEASUREMENT_NOISE) {
    // Separate filters for X and Y
    this.x = new KalmanFilter1D(processNoise, measurementNoise)
    this.y = new KalmanFilter1D(processNoise, measurementNoise)
  }

  update(measurement) {
    return {
      x: this.x.update(measurement.x),
      y: this.y.update(measurement.y),
      timestamp: measurement.timestamp,
    }
  }

  reset() {
    this.x.reset()
    this.y.reset()
  }
}

class KalmanFilter1D {
  constructor(q, r) {
    this.Q = q  // Process noise
    this.R = r  // Measurement noise
    this.x = 0.5  // Initial state (middle of screen)
    this.P = 1    // Initial covariance
    this.K = 0    // Kalman gain
  }

  update(z) {
    // Predict
    this.P = this.P + this.Q

    // Update
    this.K = this.P / (this.P + this.R)
    this.x = this.x + this.K * (z - this.x)
    this.P = (1 - this.K) * this.P

    return this.x
  }

  reset() {
    this.x = 0.5
    this.P = 1
    this.K = 0
  }
}

// ─── Gaze Calibration System ──────────────────────────────────────────────────
export class GazeCalibration {
  constructor() {
    this.calibrationPoints = []  // [{screen: {x,y}, gaze: {x,y}}, ...]
    this.transformer = null      // Affine transformation matrix
    this.isCalibrated = false
  }

  // Record a calibration point when user looks at known screen location
  recordPoint(screenX, screenY, gazeX, gazeY) {
    this.calibrationPoints.push({
      screen: { x: screenX, y: screenY },
      gaze: { x: gazeX, y: gazeY },
      timestamp: Date.now(),
    })
  }

  // Compute affine transformation from calibration points
  computeTransformation() {
    if (this.calibrationPoints.length < 5) {
      console.warn('Need at least 5 calibration points')
      return false
    }

    // Simple least-squares affine transformation
    // gaze_screen = A * gaze_raw + b
    this.transformer = this._fitAffineTransform()
    this.isCalibrated = !!this.transformer
    return this.isCalibrated
  }

  // Apply calibration to raw gaze point
  calibrate(rawX, rawY) {
    if (!this.isCalibrated || !this.transformer) {
      return { x: rawX, y: rawY }
    }

    const { a, b, c, d, tx, ty } = this.transformer
    return {
      x: a * rawX + b * rawY + tx,
      y: c * rawX + d * rawY + ty,
    }
  }

  _fitAffineTransform() {
    // Basic 2D affine: [a b tx] [x]   [x']
    //                 [c d ty] [y] = [y']
    const n = this.calibrationPoints.length
    let sumX = 0, sumY = 0, sumGX = 0, sumGY = 0
    let sumGX2 = 0, sumGY2 = 0, sumGXY = 0
    let sumXGX = 0, sumYGX = 0, sumXGY = 0, sumYGY = 0

    this.calibrationPoints.forEach(p => {
      const sx = p.screen.x, sy = p.screen.y
      const gx = p.gaze.x, gy = p.gaze.y

      sumX += sx
      sumY += sy
      sumGX += gx
      sumGY += gy
      sumGX2 += gx * gx
      sumGY2 += gy * gy
      sumGXY += gx * gy
      sumXGX += sx * gx
      sumYGX += sy * gx
      sumXGY += sx * gy
      sumYGY += sy * gy
    })

    // Solve using normal equations
    const detA = sumGX2 * sumGY2 - sumGXY * sumGXY
    if (Math.abs(detA) < 1e-10) return null

    const a = (sumXGX * sumGY2 - sumXGY * sumGXY) / detA
    const b = (sumXGY * sumGX2 - sumXGX * sumGXY) / detA
    const c = (sumYGX * sumGY2 - sumYGY * sumGXY) / detA
    const d = (sumYGY * sumGX2 - sumYGX * sumGXY) / detA
    const tx = (sumX - a * sumGX - b * sumGY) / n
    const ty = (sumY - c * sumGX - d * sumGY) / n

    return { a, b, c, d, tx, ty }
  }

  reset() {
    this.calibrationPoints = []
    this.transformer = null
    this.isCalibrated = false
  }

  getCalibrationProgress() {
    return Math.min(this.calibrationPoints.length / 9, 1) // 9 points for full coverage
  }
}

// ─── Enhanced Fixation Detector ───────────────────────────────────────────────
export function detectFixationsEnhanced(gazeWindow, velocities = null) {
  if (gazeWindow.length < 3) return []

  const fixations = []
  let fixStart = null
  let fixPoints = []

  for (let i = 1; i < gazeWindow.length; i++) {
    const vel = velocities ? velocities[i] : calcVelocity(gazeWindow[i - 1], gazeWindow[i])

    // Object detection: very low velocity
    if (vel < FIXATION_VELOCITY_THRESHOLD) {
      if (!fixStart) {
        fixStart = gazeWindow[i - 1]
        fixPoints = [gazeWindow[i - 1]]
      }
      fixPoints.push(gazeWindow[i])
    } else {
      // End of potential fixation
      if (fixStart && fixPoints.length > 0) {
        const duration = gazeWindow[i].timestamp - fixStart.timestamp

        if (duration >= FIXATION_DURATION_MS) {
          // Compute fixation center (centroid of points)
          const centerX = fixPoints.reduce((s, p) => s + p.x, 0) / fixPoints.length
          const centerY = fixPoints.reduce((s, p) => s + p.y, 0) / fixPoints.length

          // Compute dispersion (how spread out the fixation is)
          const dispersion = Math.sqrt(
            fixPoints.reduce((s, p) => s + (p.x - centerX) ** 2 + (p.y - centerY) ** 2, 0) /
              fixPoints.length
          )

          fixations.push({
            x: centerX,
            y: centerY,
            duration,
            timestamp: fixStart.timestamp,
            dispersion,  // Lower = more stable fixation
            pointCount: fixPoints.length,
          })
        }
      }
      fixStart = null
      fixPoints = []
    }
  }

  return fixations
}

// ─── Eye Dominance Detection ──────────────────────────────────────────────────
export function detectEyeDominance(leftEAR, rightEAR, calibrationX) {
  // If one eye has significantly higher visibility/openness, it's dominant
  if (leftEAR > rightEAR * 1.15) return 'left'
  if (rightEAR > leftEAR * 1.15) return 'right'
  return 'both'  // Balanced/both eyes open
}

// ─── Enhanced Velocity Calculator ─────────────────────────────────────────────
export function calcVelocity(prev, curr) {
  if (!prev) return 0
  const dt = Math.max((curr.timestamp - prev.timestamp) / 1000, 0.001)
  const dx = curr.x - prev.x
  const dy = curr.y - prev.y
  return Math.sqrt(dx * dx + dy * dy) / dt
}

// ─── Saccade Detection ────────────────────────────────────────────────────────
export function detectSaccades(gazeWindow) {
  const saccades = []
  let saccadeStart = null

  for (let i = 1; i < gazeWindow.length; i++) {
    const vel = calcVelocity(gazeWindow[i - 1], gazeWindow[i])

    if (vel > FIXATION_VELOCITY_THRESHOLD * 2) {  // Higher threshold for saccades
      if (!saccadeStart) {
        saccadeStart = i - 1
      }
    } else {
      if (saccadeStart !== null && i - saccadeStart > 1) {
        saccades.push({
          startIndex: saccadeStart,
          endIndex: i,
          duration: gazeWindow[i].timestamp - gazeWindow[saccadeStart].timestamp,
          amplitude: Math.sqrt(
            (gazeWindow[i].x - gazeWindow[saccadeStart].x) ** 2 +
            (gazeWindow[i].y - gazeWindow[saccadeStart].y) ** 2
          ),
        })
      }
      saccadeStart = null
    }
  }

  return saccades
}

export function calcSaccadeRate(gazeWindow) {
  if (gazeWindow.length < 2) return 0
  const saccades = detectSaccades(gazeWindow)
  const windowSec = (gazeWindow[gazeWindow.length - 1].timestamp - gazeWindow[0].timestamp) / 1000
  return windowSec > 0 ? saccades.length / windowSec : 0
}

// ─── Dwell Time Calculator ────────────────────────────────────────────────────
export function calcDwellTime(gazeWindow, zone) {
  const { x, y, w, h } = zone
  let dwellMs = 0

  for (let i = 1; i < gazeWindow.length; i++) {
    const pt = gazeWindow[i]
    const inZone = pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h
    if (inZone) {
      dwellMs += Math.max(gazeWindow[i].timestamp - gazeWindow[i - 1].timestamp, 0)
    }
  }
  return dwellMs
}

// ─── Enhanced Attention State (Confidence-based) ──────────────────────────────
export function deriveAttentionStateEnhanced({ velocity, saccadeRate, dwellMs, blinkRate }) {
  let state = 'INTERESTED'
  let confidence = 0.5

  if (velocity > VELOCITY_DISTRACTED) {
    state = 'DISTRACTED'
    confidence = Math.min((velocity / VELOCITY_DISTRACTED) * 0.8 + 0.2, 1.0)
  } else if (saccadeRate > SACCADE_RATE_CONFUSED || blinkRate > BLINK_RATE_CONFUSED) {
    state = 'CONFUSED'
    confidence = Math.min((saccadeRate / SACCADE_RATE_CONFUSED) * 0.8 + 0.2, 1.0)
  } else if (dwellMs > DWELL_FOCUSED_MS) {
    state = 'FOCUSED'
    confidence = Math.min((dwellMs / (DWELL_FOCUSED_MS * 2)) * 0.8 + 0.2, 1.0)
  } else if (dwellMs > DWELL_FOCUSED_MS / 2) {
    state = 'INTERESTED'
    confidence = Math.min((dwellMs / DWELL_FOCUSED_MS) * 0.8 + 0.2, 1.0)
  }

  return { state, confidence }
}

// ─── Gaze Window Manager (with velocity tracking) ───────────────────────────
const WINDOW_SIZE_MS = 2000

export class GazeWindowManager {
  constructor() {
    this.window = []
    this.velocities = []  // Parallel array of velocities
  }

  push(gazePoint) {
    this.window.push(gazePoint)

    // Calculate velocity for this point
    const vel = this.window.length > 1
      ? calcVelocity(this.window[this.window.length - 2], gazePoint)
      : 0
    this.velocities.push(vel)

    // Trim old points
    const cutoff = gazePoint.timestamp - WINDOW_SIZE_MS
    const keepFrom = this.window.findIndex(p => p.timestamp >= cutoff)
    
    if (keepFrom > 0) {
      this.window = this.window.slice(keepFrom)
      this.velocities = this.velocities.slice(keepFrom)
    }
  }

  getWindow() {
    return [...this.window]
  }

  getVelocities() {
    return [...this.velocities]
  }

  getLatestVelocity() {
    return this.velocities.length > 0 ? this.velocities[this.velocities.length - 1] : 0
  }

  getMeanVelocity() {
    if (this.velocities.length === 0) return 0
    return this.velocities.reduce((a, b) => a + b, 0) / this.velocities.length
  }

  getMaxVelocity() {
    return this.velocities.length > 0 ? Math.max(...this.velocities) : 0
  }

  clear() {
    this.window = []
    this.velocities = []
  }
}

// Legacy exports for backward compatibility
export const WINDOW_SIZE = WINDOW_SIZE_MS
