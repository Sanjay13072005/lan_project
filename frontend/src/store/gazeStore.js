// store/gazeStore.js
import { create } from 'zustand'

export const useGazeStore = create((set, get) => ({
  // Raw gaze output from MediaPipe
  gazeX: 0.5,
  gazeY: 0.5,
  gazeConfidence: 0,

  // Processed metrics
  velocity: 0,
  fixationCount: 0,
  saccadeRate: 0,
  dwellMs: 0,
  blinkRate: 0,

  // Current active zone
  activeZone: null,

  // Attention state
  attentionState: 'INTERESTED',  // FOCUSED | INTERESTED | CONFUSED | DISTRACTED
  stateConfidence: 0.5,  // 0-1 confidence in current state (PRO enhancement)
  stateHistory: [],

  // Tracking status
  isTracking: false,
  isCalibrated: false,

  // Actions
  setGaze: (x, y, confidence) => set({ gazeX: x, gazeY: y, gazeConfidence: confidence }),

  setMetrics: (metrics) => set(metrics),

  setActiveZone: (zoneId) => set({ activeZone: zoneId }),

  setAttentionState: (state, confidence = 0.5) => {
    const prev = get().attentionState
    if (prev === state) return
    set({
      attentionState: state,
      stateConfidence: confidence,
      stateHistory: [
        ...get().stateHistory.slice(-49),
        { state, timestamp: Date.now(), confidence }
      ]
    })
  },

  setTracking: (isTracking) => set({ isTracking }),

  setCalibrated: (isCalibrated) => set({ isCalibrated }),

  reset: () => set({
    gazeX: 0.5, gazeY: 0.5, gazeConfidence: 0,
    velocity: 0, fixationCount: 0, saccadeRate: 0, dwellMs: 0, blinkRate: 0,
    activeZone: null, attentionState: 'INTERESTED', stateConfidence: 0.5, stateHistory: [],
    isTracking: false, isCalibrated: false,
  }),
}))
