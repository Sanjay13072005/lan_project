// components/AgentLog.jsx
import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '../store/uiStore'
import { useGazeStore } from '../store/gazeStore'

const LOG_TYPE_STYLES = {
  action:   { color: '#e8ff47', prefix: '→' },
  tool:     { color: '#ff6b9d', prefix: '⚙' },
  thinking: { color: '#3b82f6', prefix: '◎' },
  system:   { color: '#5050a0', prefix: '·' },
  step:     { color: '#22c55e', prefix: '✓' },
  error:    { color: '#ef4444', prefix: '✗' },
}

export function AgentLog() {
  const agentLog   = useUIStore(s => s.agentLog)
  const activeTools = useUIStore(s => s.activeTools)
  const state      = useGazeStore(s => s.attentionState)
  const velocity   = useGazeStore(s => s.velocity)
  const saccadeRate = useGazeStore(s => s.saccadeRate)
  const dwellMs    = useGazeStore(s => s.dwellMs)

  const scrollRef = useRef(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [agentLog])

  return (
    <div style={styles.wrapper}>
      {/* Pipeline status */}
      <div style={styles.pipelineRow}>
        <PipeStep label="gaze"     status="done"   value={`v=${velocity.toFixed(3)}`} />
        <div style={styles.arrow}>→</div>
        <PipeStep label="analyze"  status="active"  value={state} />
        <div style={styles.arrow}>→</div>
        <PipeStep label="agent"    status={agentLog.length > 0 ? 'done' : 'idle'} value="LangGraph" />
        <div style={styles.arrow}>→</div>
        <PipeStep label="tools"    status={activeTools.length > 0 ? 'active' : 'idle'} value={`${activeTools.length} active`} />
        <div style={styles.arrow}>→</div>
        <PipeStep label="ui"       status="done"    value="React" />
      </div>

      {/* Metrics strip */}
      <div style={styles.metricsRow}>
        <Metric label="velocity"    value={velocity.toFixed(3)}  />
        <Metric label="saccade/s"   value={saccadeRate.toFixed(1)} />
        <Metric label="dwell"       value={`${(dwellMs/1000).toFixed(1)}s`} />
        <Metric label="state"       value={state}
          color={{ FOCUSED:'#22c55e', INTERESTED:'#3b82f6', CONFUSED:'#f59e0b', DISTRACTED:'#ef4444' }[state]} />
      </div>

      {/* Log entries */}
      <div ref={scrollRef} style={styles.logScroll}>
        <AnimatePresence initial={false}>
          {agentLog.map((entry, i) => {
            const ts = new Date(entry.timestamp)
            const time = `${String(ts.getMinutes()).padStart(2,'0')}:${String(ts.getSeconds()).padStart(2,'0')}`
            const style = LOG_TYPE_STYLES[entry.type] || LOG_TYPE_STYLES.system
            const text = entry.text
              || entry.content?.action?.tool
              || JSON.stringify(entry.content || '').slice(0, 80)

            return (
              <motion.div
                key={i}
                style={styles.logEntry}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
              >
                <span style={styles.logTime}>[{time}]</span>
                <span style={{ ...styles.logPrefix, color: style.color }}>{style.prefix}</span>
                <span style={{ ...styles.logText, color: style.color }}>{text}</span>
              </motion.div>
            )
          })}
        </AnimatePresence>

        {agentLog.length === 0 && (
          <div style={styles.emptyLog}>waiting for gaze data...</div>
        )}
      </div>

      {/* Active tools */}
      {activeTools.length > 0 && (
        <div style={styles.toolsRow}>
          {activeTools.map(tool => (
            <motion.span
              key={tool}
              style={styles.toolBadge}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            >
              {tool}()
            </motion.span>
          ))}
        </div>
      )}
    </div>
  )
}

function PipeStep({ label, status, value }) {
  const dotColor = { done: '#22c55e', active: '#e8ff47', idle: '#333' }[status] || '#333'
  return (
    <div style={styles.pipeStep}>
      <div style={{ ...styles.pipeDot, background: dotColor, boxShadow: status === 'active' ? `0 0 0 4px ${dotColor}33` : 'none' }} />
      <div style={styles.pipeLabel}>{label}</div>
      <div style={{ ...styles.pipeValue, color: dotColor }}>{value}</div>
    </div>
  )
}

function Metric({ label, value, color }) {
  return (
    <div style={styles.metric}>
      <div style={styles.metricVal}>{value}</div>
      <div style={styles.metricLabel}>{label}</div>
    </div>
  )
}

const styles = {
  wrapper: { display: 'flex', flexDirection: 'column', gap: 10, height: '100%' },
  pipelineRow: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' },
  pipeStep: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 },
  pipeDot: { width: 8, height: 8, borderRadius: '50%', transition: 'all 0.3s' },
  pipeLabel: { fontSize: 9, color: '#5050a0', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' },
  pipeValue: { fontSize: 10, fontFamily: "'JetBrains Mono', monospace", transition: 'color 0.3s' },
  arrow: { color: '#333', fontSize: 12 },
  metricsRow: { display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 8 },
  metric: { background: '#1c1c28', borderRadius: 8, padding: '8px', textAlign: 'center' },
  metricVal: { fontSize: 14, fontWeight: 800, color: '#f0f0f8', fontFamily: "'JetBrains Mono',monospace" },
  metricLabel: { fontSize: 9, color: '#5050a0', textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 2 },
  logScroll: { flex: 1, overflowY: 'auto', background: '#0a0a14', borderRadius: 8, padding: 10, minHeight: 120, maxHeight: 200 },
  logEntry: { display: 'flex', gap: 6, alignItems: 'flex-start', marginBottom: 3 },
  logTime: { fontSize: 10, color: '#4a9eff', opacity: 0.6, fontFamily: "'JetBrains Mono',monospace", flexShrink: 0 },
  logPrefix: { fontSize: 10, flexShrink: 0 },
  logText: { fontSize: 10, fontFamily: "'JetBrains Mono',monospace", lineHeight: 1.5, wordBreak: 'break-all' },
  emptyLog: { fontSize: 11, color: '#333', fontFamily: "'JetBrains Mono',monospace" },
  toolsRow: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  toolBadge: {
    fontSize: 10, fontFamily: "'JetBrains Mono',monospace", fontWeight: 700,
    padding: '3px 8px', borderRadius: 5,
    background: 'rgba(255,107,157,0.15)', color: '#ff6b9d',
  },
}
