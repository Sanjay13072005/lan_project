// utils/gazeAnalyzer.js
// Core math for converting raw gaze points into attention states

// ─── Constants ────────────────────────────────────────────────────────────────
const FIXATION_VELOCITY_THRESHOLD = 0.025  // normalized units/frame
const FIXATION_DURATION_MS        = 150    // min ms to count as fixation
const DWELL_FOCUSED_MS            = 3000   // ms on one zone → FOCUSED
const SACCADE_RATE_CONFUSED       = 6      // saccades/sec → CONFUSED
const BLINK_RATE_CONFUSED         = 22     // blinks/min → CONFUSED
const VELOCITY_DISTRACTED         = 0.08   // high velocity → DISTRACTED

// ─── Types ────────────────────────────────────────────────────────────────────
// GazePoint: { x: 0-1, y: 0-1, timestamp: ms }
// AttentionState: 'FOCUSED' | 'INTERESTED' | 'CONFUSED' | 'DISTRACTED'

// ─── Velocity Calculator ──────────────────────────────────────────────────────
export function calcVelocity(prev, curr) {
  if (!prev) return 0
  const dt = (curr.timestamp - prev.timestamp) / 1000
  if (dt === 0) return 0
  const dx = curr.x - prev.x
  const dy = curr.y - prev.y
  return Math.sqrt(dx * dx + dy * dy) / dt
}

// ─── Fixation Detector ────────────────────────────────────────────────────────
// Returns array of fixations from a window of gaze points
export function detectFixations(gazeWindow) {
  const fixations = []
  let fixStart = null

  for (let i = 1; i < gazeWindow.length; i++) {
    const vel = calcVelocity(gazeWindow[i - 1], gazeWindow[i])

    if (vel < FIXATION_VELOCITY_THRESHOLD) {
      if (!fixStart) fixStart = gazeWindow[i - 1]
    } else {
      if (fixStart) {
        const duration = gazeWindow[i].timestamp - fixStart.timestamp
        if (duration >= FIXATION_DURATION_MS) {
          fixations.push({
            x: fixStart.x,
            y: fixStart.y,
            duration,
            timestamp: fixStart.timestamp,
          })
        }
        fixStart = null
      }
    }
  }
  return fixations
}

// ─── Saccade Rate Calculator ──────────────────────────────────────────────────
export function calcSaccadeRate(gazeWindow) {
  if (gazeWindow.length < 2) return 0

  let saccadeCount = 0
  let inSaccade = false

  for (let i = 1; i < gazeWindow.length; i++) {
    const vel = calcVelocity(gazeWindow[i - 1], gazeWindow[i])
    if (vel > FIXATION_VELOCITY_THRESHOLD && !inSaccade) {
      saccadeCount++
      inSaccade = true
    } else if (vel <= FIXATION_VELOCITY_THRESHOLD) {
      inSaccade = false
    }
  }

  const windowSec = (gazeWindow[gazeWindow.length - 1].timestamp - gazeWindow[0].timestamp) / 1000
  return windowSec > 0 ? saccadeCount / windowSec : 0
}

// ─── Dwell Time Calculator ────────────────────────────────────────────────────
// Returns ms spent in a given screen zone (0-1 normalized rect)
export function calcDwellTime(gazeWindow, zone) {
  const { x, y, w, h } = zone
  let dwellMs = 0

  for (let i = 1; i < gazeWindow.length; i++) {
    const pt = gazeWindow[i]
    const inZone = pt.x >= x && pt.x <= x + w && pt.y >= y && pt.y <= y + h
    if (inZone) {
      dwellMs += gazeWindow[i].timestamp - gazeWindow[i - 1].timestamp
    }
  }
  return dwellMs
}

// ─── Attention State Machine ──────────────────────────────────────────────────
/**
 * Derives attention state from gaze metrics
 * Priority: DISTRACTED > CONFUSED > FOCUSED > INTERESTED
 *
 * @param {object} metrics
 * @param {number} metrics.velocity        - current gaze velocity
 * @param {number} metrics.saccadeRate     - saccades per second
 * @param {number} metrics.dwellMs         - ms on current zone
 * @param {number} metrics.blinkRate       - blinks per minute
 * @returns {AttentionState}
 */
export function deriveAttentionState({ velocity, saccadeRate, dwellMs, blinkRate }) {
  if (velocity > VELOCITY_DISTRACTED) return 'DISTRACTED'
  if (saccadeRate > SACCADE_RATE_CONFUSED || blinkRate > BLINK_RATE_CONFUSED) return 'CONFUSED'
  if (dwellMs > DWELL_FOCUSED_MS) return 'FOCUSED'
  return 'INTERESTED'
}

// ─── Gaze Window Manager ──────────────────────────────────────────────────────
const WINDOW_SIZE_MS = 2000

export class GazeWindowManager {
  constructor() {
    this.window = []
  }

  push(gazePoint) {
    this.window.push(gazePoint)
    const cutoff = gazePoint.timestamp - WINDOW_SIZE_MS
    this.window = this.window.filter(p => p.timestamp >= cutoff)
  }

  getWindow() {
    return [...this.window]
  }

  getLatestVelocity() {
    const w = this.window
    if (w.length < 2) return 0
    return calcVelocity(w[w.length - 2], w[w.length - 1])
  }

  clear() {
    this.window = []
  }
}
