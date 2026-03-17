// components/GazeTracker.jsx
import { useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGazeTracker } from '../hooks/useGazeTracker'
import { useGazeStore } from '../store/gazeStore'

export function GazeTracker() {
  const videoRef  = useRef(null)
  const canvasRef = useRef(null)

  const { startTracking, stopTracking } = useGazeTracker(videoRef)

  const gazeX      = useGazeStore(s => s.gazeX)
  const gazeY      = useGazeStore(s => s.gazeY)
  const confidence = useGazeStore(s => s.gazeConfidence)
  const isTracking = useGazeStore(s => s.isTracking)
  const state      = useGazeStore(s => s.attentionState)

  const stateColors = {
    FOCUSED:    '#22c55e',
    INTERESTED: '#3b82f6',
    CONFUSED:   '#f59e0b',
    DISTRACTED: '#ef4444',
  }

  const dotColor = stateColors[state] || '#e8ff47'

  return (
    <div style={styles.wrapper}>
      {/* Hidden video element for MediaPipe */}
      <video
        ref={videoRef}
        style={styles.video}
        autoPlay
        muted
        playsInline
      />

      {/* Gaze point overlay */}
      <AnimatePresence>
        {isTracking && (
          <motion.div
            key="gaze-dot"
            style={{
              ...styles.gazeDot,
              left: `${gazeX * 100}%`,
              top:  `${gazeY * 100}%`,
              border: `2px solid ${dotColor}`,
              boxShadow: `0 0 0 4px ${dotColor}22`,
            }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: confidence > 0.5 ? 1 : 0.3 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          />
        )}
      </AnimatePresence>

      {/* Confidence bar */}
      <div style={styles.confBar}>
        <div style={{ ...styles.confFill, width: `${confidence * 100}%`, background: dotColor }} />
      </div>

      {/* Controls */}
      <div style={styles.controls}>
        {!isTracking ? (
          <button style={{ ...styles.btn, background: '#e8ff47', color: '#0b0b10' }} onClick={startTracking}>
            ⊙ Start Eye Tracking
          </button>
        ) : (
          <button style={{ ...styles.btn, background: '#1c1c28', color: '#f0f0f8' }} onClick={stopTracking}>
            ◻ Stop
          </button>
        )}
      </div>

      {/* Status badge */}
      {isTracking && (
        <div style={{ ...styles.badge, background: dotColor + '22', color: dotColor }}>
          ● {state}
        </div>
      )}
    </div>
  )
}

const styles = {
  wrapper: {
    position: 'relative',
    width: '100%',
    aspectRatio: '4/3',
    background: '#0a0a14',
    borderRadius: 12,
    overflow: 'hidden',
  },
  video: {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: 'scaleX(-1)',   // mirror for natural feel
    opacity: 0.6,
  },
  gazeDot: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: '50%',
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
    transition: 'left 0.08s linear, top 0.08s linear',
  },
  confBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    background: 'rgba(255,255,255,0.1)',
  },
  confFill: {
    height: '100%',
    borderRadius: 2,
    transition: 'width 0.3s',
  },
  controls: {
    position: 'absolute',
    bottom: 12,
    left: 12,
  },
  btn: {
    fontFamily: "'Syne', sans-serif",
    fontWeight: 700,
    fontSize: 12,
    padding: '7px 14px',
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
  },
  badge: {
    position: 'absolute',
    top: 10,
    right: 10,
    fontSize: 11,
    fontWeight: 700,
    padding: '4px 10px',
    borderRadius: 999,
    letterSpacing: '0.05em',
  },
}
