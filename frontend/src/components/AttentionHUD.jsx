// components/AttentionHUD.jsx
import { motion, AnimatePresence } from 'framer-motion'
import { useGazeStore } from '../store/gazeStore'

const STATE_CONFIG = {
  FOCUSED: {
    color: '#22c55e', bg: '#0d2e1a', label: 'Deep Focus',
    desc: 'User locked onto a product — show details & CTA',
    icon: '◎',
  },
  INTERESTED: {
    color: '#3b82f6', bg: '#0d1e3a', label: 'Exploring',
    desc: 'Browsing mode — surface recommendations',
    icon: '◉',
  },
  CONFUSED: {
    color: '#f59e0b', bg: '#2a1a00', label: 'Needs Help',
    desc: 'Scattered gaze — simplify UI, offer assistant',
    icon: '?',
  },
  DISTRACTED: {
    color: '#ef4444', bg: '#2a0d0d', label: 'Attention Lost',
    desc: 'High velocity — use attention hook',
    icon: '○',
  },
}

export function AttentionHUD() {
  const state        = useGazeStore(s => s.attentionState)
  const velocity     = useGazeStore(s => s.velocity)
  const fixationCount = useGazeStore(s => s.fixationCount)
  const saccadeRate  = useGazeStore(s => s.saccadeRate)
  const dwellMs      = useGazeStore(s => s.dwellMs)
  const blinkRate    = useGazeStore(s => s.blinkRate)
  const stateHistory = useGazeStore(s => s.stateHistory)

  const cfg = STATE_CONFIG[state]

  // Intensity score (0-100) based on current state
  const intensity = {
    FOCUSED: Math.min(100, (dwellMs / 3000) * 100),
    INTERESTED: 60 + fixationCount * 2,
    CONFUSED: Math.min(100, saccadeRate * 15),
    DISTRACTED: Math.min(100, velocity * 800),
  }[state] || 0

  return (
    <div style={styles.wrapper}>
      {/* Main state display */}
      <AnimatePresence mode="wait">
        <motion.div
          key={state}
          style={{ ...styles.stateCard, background: cfg.bg, border: `1px solid ${cfg.color}33` }}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.25 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <motion.div
              style={{ ...styles.stateIcon, color: cfg.color, borderColor: cfg.color + '44' }}
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              {cfg.icon}
            </motion.div>
            <div>
              <div style={{ ...styles.stateName, color: cfg.color }}>{state}</div>
              <div style={styles.stateLabel}>{cfg.label}</div>
            </div>
          </div>
          <div style={styles.stateDesc}>{cfg.desc}</div>

          {/* Intensity bar */}
          <div style={styles.intensityTrack}>
            <motion.div
              style={{ ...styles.intensityFill, background: cfg.color }}
              animate={{ width: `${Math.round(Math.min(100, intensity))}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          <div style={styles.intensityRow}>
            <span style={{ fontSize: 10, color: '#5050a0' }}>intensity</span>
            <span style={{ fontSize: 10, color: cfg.color, fontFamily: "'JetBrains Mono',monospace" }}>
              {Math.round(Math.min(100, intensity))}%
            </span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Metrics grid */}
      <div style={styles.metricsGrid}>
        <MetricTile label="dwell"    value={`${(dwellMs/1000).toFixed(1)}s`} />
        <MetricTile label="fixations" value={fixationCount} />
        <MetricTile label="saccade/s" value={saccadeRate.toFixed(1)} />
        <MetricTile label="blink/m"  value={blinkRate} />
      </div>

      {/* State history timeline */}
      {stateHistory.length > 1 && (
        <div style={styles.timeline}>
          {stateHistory.slice(-12).map((h, i) => {
            const c = STATE_CONFIG[h.state]?.color || '#333'
            return (
              <div key={i} style={{ ...styles.historyDot, background: c }}
                title={`${h.state} at ${new Date(h.timestamp).toLocaleTimeString()}`}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}

function MetricTile({ label, value }) {
  return (
    <div style={styles.tile}>
      <div style={styles.tileVal}>{value}</div>
      <div style={styles.tileLbl}>{label}</div>
    </div>
  )
}

const styles = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: 10 },
  stateCard: { borderRadius: 12, padding: 14 },
  stateIcon: { fontSize: 22, width: 36, height: 36, borderRadius: '50%', border: '1px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 },
  stateName: { fontSize: 14, fontWeight: 800, letterSpacing: '0.05em' },
  stateLabel: { fontSize: 11, color: '#9090b0', marginTop: 1 },
  stateDesc: { fontSize: 11, color: '#9090b0', marginTop: 8, lineHeight: 1.5 },
  intensityTrack: { height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, marginTop: 10, overflow: 'hidden' },
  intensityFill: { height: '100%', borderRadius: 2, transition: 'width 0.5s' },
  intensityRow: { display: 'flex', justifyContent: 'space-between', marginTop: 4 },
  metricsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 6 },
  tile: { background: '#1c1c28', borderRadius: 8, padding: '8px 6px', textAlign: 'center' },
  tileVal: { fontSize: 16, fontWeight: 800, color: '#f0f0f8', fontFamily: "'JetBrains Mono',monospace" },
  tileLbl: { fontSize: 9, color: '#5050a0', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 },
  timeline: { display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' },
  historyDot: { width: 8, height: 8, borderRadius: '50%', opacity: 0.7 },
}
