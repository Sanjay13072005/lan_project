// components/GazeCalibration.jsx
// Interactive eye tracking calibration interface
// Guides user through 9-point calibration for maximum accuracy

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export function GazeCalibration({ onCalibrationComplete, useGazeTracker }) {
  const [stage, setStage] = useState('idle') // idle, intro, calibrating, validation, complete
  const [currentPoint, setCurrentPoint] = useState(0)
  const [calibrationPoints, setCalibrationPoints] = useState([])
  const [feedback, setFeedback] = useState('')
  const pointsRef = useRef(null)
  const trackerRef = useRef(useGazeTracker)

  // 9-point calibration grid (3x3)
  const CALIB_POINTS = [
    { x: 0.1, y: 0.1, label: 'Top-Left' },
    { x: 0.5, y: 0.1, label: 'Top-Center' },
    { x: 0.9, y: 0.1, label: 'Top-Right' },
    { x: 0.1, y: 0.5, label: 'Mid-Left' },
    { x: 0.5, y: 0.5, label: 'Center' },
    { x: 0.9, y: 0.5, label: 'Mid-Right' },
    { x: 0.1, y: 0.9, label: 'Bottom-Left' },
    { x: 0.5, y: 0.9, label: 'Bottom-Right' },
    { x: 0.9, y: 0.9, label: 'Bottom-Right' },
  ]

  const startCalibration = () => {
    if (!trackerRef.current) {
      setFeedback('❌ Gaze tracker not initialized')
      return
    }
    
    setStage('intro')
  }

  const beginCalibration = () => {
    setStage('calibrating')
    setCurrentPoint(0)
    setCalibrationPoints([])
    setFeedback('👁️ Look at the point and hold steady for 1 second...')
  }

  useEffect(() => {
    if (stage !== 'calibrating' || !trackerRef.current) return

    const timeout = setTimeout(() => {
      const recorded = trackerRef.current.recordCalibrationPoint?.(
        CALIB_POINTS[currentPoint].x,
        CALIB_POINTS[currentPoint].y
      )

      if (recorded) {
        setCalibrationPoints(prev => [...prev, currentPoint])
        setFeedback('✓ Point recorded!')

        if (currentPoint < CALIB_POINTS.length - 1) {
          setTimeout(() => {
            setCurrentPoint(prev => prev + 1)
            setFeedback('👁️ Look at the next point...')
          }, 500)
        } else {
          // All points calibrated
          setStage('validation')
          setFeedback('🧮 Computing calibration...')
          performCalibration()
        }
      } else {
        setFeedback('⚠️ Could not record point, please try again')
      }
    }, 1000)

    return () => clearTimeout(timeout)
  }, [stage, currentPoint, trackerRef])

  const performCalibration = () => {
    setTimeout(() => {
      const success = trackerRef.current?.computeCalibration?.()
      if (success) {
        setFeedback('✅ Calibration successful!')
        setStage('complete')
        if (onCalibrationComplete) {
          onCalibrationComplete(true)
        }
      } else {
        setFeedback('❌ Calibration failed, please try again')
        setStage('idle')
      }
    }, 800)
  }

  const skipCalibration = () => {
    setStage('idle')
    setFeedback('')
    if (onCalibrationComplete) {
      onCalibrationComplete(false)
    }
  }

  const resetCalibration = () => {
    trackerRef.current?.resetCalibration?.()
    setStage('idle')
    setCurrentPoint(0)
    setCalibrationPoints([])
    setFeedback('')
  }

  return (
    <div style={styles.overlay}>
      <AnimatePresence>
        {stage === 'idle' && (
          <motion.div
            key="idle"
            style={styles.modal}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <h2 style={styles.title}>👁️ Eye Tracking Calibration</h2>
            <p style={styles.description}>
              Calibrate your eye tracking for maximum accuracy. This 9-point calibration takes ~30 seconds.
            </p>
            <div style={styles.buttonGroup}>
              <button style={styles.buttonPrimary} onClick={startCalibration}>
                Start Calibration
              </button>
              <button style={styles.buttonSecondary} onClick={skipCalibration}>
                Skip for Now
              </button>
            </div>
          </motion.div>
        )}

        {stage === 'intro' && (
          <motion.div
            key="intro"
            style={styles.modal}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <h2 style={styles.title}>🎯 Calibration Guide</h2>
            <ol style={styles.instructionList}>
              <li>9 points will appear on the screen</li>
              <li>Look <strong>directly at each point</strong></li>
              <li>Hold your gaze steady for 1 second</li>
              <li>Don't move your head</li>
              <li>Try to remain in the same position as you calibrate</li>
            </ol>
            <div style={styles.calibrationPreview}>
              <svg width="100%" height="200" viewBox="0 0 300 200" style={styles.calibrationGrid}>
                {[
                  { x: 30, y: 30 },
                  { x: 150, y: 30 },
                  { x: 270, y: 30 },
                  { x: 30, y: 100 },
                  { x: 150, y: 100 },
                  { x: 270, y: 100 },
                  { x: 30, y: 170 },
                  { x: 150, y: 170 },
                  { x: 270, y: 170 },
                ].map((point, i) => (
                  <circle key={i} cx={point.x} cy={point.y} r="6" fill="#3b82f6" opacity={0.6} />
                ))}
              </svg>
            </div>
            <p style={styles.tip}>
              💡 <strong>Tip:</strong> Ensure good lighting and a clear view of your face
            </p>
            <div style={styles.buttonGroup}>
              <button style={styles.buttonPrimary} onClick={beginCalibration}>
                Ready to Calibrate
              </button>
              <button style={styles.buttonSecondary} onClick={skipCalibration}>
                Cancel
              </button>
            </div>
          </motion.div>
        )}

        {stage === 'calibrating' && (
          <motion.div
            key="calibrating"
            style={styles.calibratingContainer}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Calibration points on screen */}
            <div style={styles.calibrationField} ref={pointsRef}>
              {CALIB_POINTS.map((point, idx) => (
                <motion.div
                  key={idx}
                  style={{
                    ...styles.calibrationPoint,
                    left: `${point.x * 100}%`,
                    top: `${point.y * 100}%`,
                  }}
                  animate={
                    idx === currentPoint
                      ? {
                          scale: [1, 1.3, 1],
                          boxShadow: [
                            '0 0 0 2px #3b82f6',
                            '0 0 0 8px #3b82f6',
                            '0 0 0 2px #3b82f6',
                          ],
                        }
                      : {
                          scale: 0.6,
                          opacity: 0.3,
                        }
                  }
                  transition={{ duration: 0.8 }}
                >
                  <div style={styles.calibrationPointInner} />
                </motion.div>
              ))}
            </div>

            {/* Progress and feedback */}
            <div style={styles.calibrationInfo}>
              <div style={styles.progressBar}>
                <div
                  style={{
                    ...styles.progressFill,
                    width: `${((currentPoint + 1) / CALIB_POINTS.length) * 100}%`,
                  }}
                />
              </div>
              <p style={styles.feedback}>{feedback}</p>
              <p style={styles.progress}>
                Point {currentPoint + 1} / {CALIB_POINTS.length}
              </p>
            </div>
          </motion.div>
        )}

        {stage === 'validation' && (
          <motion.div
            key="validation"
            style={styles.modal}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <h2 style={styles.title}>🔄 Validating Calibration</h2>
            <p style={{ ...styles.description, marginBottom: 20 }}>
              {feedback}
            </p>
            <motion.div
              style={styles.spinner}
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
            >
              ⚙️
            </motion.div>
          </motion.div>
        )}

        {stage === 'complete' && (
          <motion.div
            key="complete"
            style={styles.modal}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <h2 style={styles.title}>✅ Calibration Complete!</h2>
            <p style={styles.description}>
              Your eye tracking has been calibrated for maximum accuracy.
            </p>
            <div style={styles.calibrationStats}>
              <div style={styles.stat}>
                <div style={styles.statValue}>{calibrationPoints.length}</div>
                <div style={styles.statLabel}>Points Recorded</div>
              </div>
              <div style={styles.stat}>
                <div style={styles.statValue}>✅</div>
                <div style={styles.statLabel}>Calibrated</div>
              </div>
            </div>
            <div style={styles.buttonGroup}>
              <button style={styles.buttonPrimary} onClick={skipCalibration}>
                Start Using
              </button>
              <button style={styles.buttonSecondary} onClick={resetCalibration}>
                Re-calibrate
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    backdropFilter: 'blur(4px)',
  },

  modal: {
    background: 'linear-gradient(135deg, #1e1e3f 0%, #2a1a4a 100%)',
    borderRadius: 16,
    padding: 32,
    maxWidth: 500,
    border: '2px solid #3b82f6',
    boxShadow: '0 20px 60px rgba(59, 130, 246, 0.2)',
  },

  title: {
    fontSize: 24,
    fontWeight: 700,
    color: '#fff',
    marginBottom: 16,
    textAlign: 'center',
  },

  description: {
    fontSize: 14,
    color: '#b0b0cc',
    marginBottom: 16,
    lineHeight: 1.6,
  },

  instructionList: {
    fontSize: 14,
    color: '#b0b0cc',
    lineHeight: 2,
    marginBottom: 16,
    paddingLeft: 20,
  },

  calibrationPreview: {
    background: '#0a0a14',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    border: '1px solid #3b2f5e',
  },

  calibrationGrid: {
    display: 'block',
  },

  tip: {
    fontSize: 13,
    color: '#3b82f6',
    background: 'rgba(59, 130, 246, 0.1)',
    padding: 10,
    borderRadius: 6,
    marginBottom: 16,
  },

  buttonGroup: {
    display: 'flex',
    gap: 12,
  },

  buttonPrimary: {
    flex: 1,
    padding: '12px 16px',
    background: '#3b82f6',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
    ':hover': {
      background: '#2563eb',
    },
  },

  buttonSecondary: {
    flex: 1,
    padding: '12px 16px',
    background: 'transparent',
    color: '#3b82f6',
    border: '2px solid #3b82f6',
    borderRadius: 6,
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'all 0.2s',
  },

  calibratingContainer: {
    width: '95vw',
    height: '95vh',
    display: 'flex',
    flexDirection: 'column',
    background: '#0f0f1e',
    borderRadius: 12,
  },

  calibrationField: {
    flex: 1,
    position: 'relative',
    background: 'linear-gradient(135deg, #0a0a14 0%, #1a1a2e 100%)',
    borderRadius: 12,
  },

  calibrationPoint: {
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    width: 24,
    height: 24,
    borderRadius: '50%',
    border: '2px solid #3b82f6',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },

  calibrationPointInner: {
    width: 8,
    height: 8,
    background: '#3b82f6',
    borderRadius: '50%',
  },

  calibrationInfo: {
    padding: 24,
    background: '#1a1a2e',
    borderTop: '1px solid #3b2f5e',
  },

  progressBar: {
    height: 4,
    background: '#3b2f5e',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 16,
  },

  progressFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
    transition: 'width 0.3s ease',
  },

  feedback: {
    fontSize: 14,
    color: '#3b82f6',
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: 500,
  },

  progress: {
    fontSize: 12,
    color: '#5050a0',
    textAlign: 'center',
    fontFamily: "'JetBrains Mono', monospace",
  },

  spinner: {
    fontSize: 48,
    textAlign: 'center',
    marginTop: 20,
  },

  calibrationStats: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
    marginBottom: 24,
  },

  stat: {
    background: '#0a0a14',
    borderRadius: 8,
    padding: 16,
    textAlign: 'center',
    border: '1px solid #3b2f5e',
  },

  statValue: {
    fontSize: 28,
    fontWeight: 700,
    color: '#22c55e',
    marginBottom: 6,
  },

  statLabel: {
    fontSize: 12,
    color: '#5050a0',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
}
