// components/AgentLogPro.jsx
// Enhanced agent log with confidence scores, reasoning transparency, and memory insights
// For maximum hackathon impact - shows the "thinking"

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '../store/uiStore'
import { useGazeStore } from '../store/gazeStore'

const LOG_TYPE_STYLES = {
  action:   { color: '#e8ff47', prefix: '→', icon: '⚡' },
  reasoning: { color: '#3b82f6', prefix: '🧠', icon: '💭' },
  tavily:   { color: '#8b5cf6', prefix: '🔍', icon: '📊' },
  memory:   { color: '#ec4899', prefix: '🧠', icon: '📝' },
  confidence: { color: '#22c55e', prefix: '✓', icon: '📈' },
  tool:     { color: '#ff6b9d', prefix: '⚙', icon: '🔧' },
  thinking: { color: '#3b82f6', prefix: '◎', icon: '⏳' },
  system:   { color: '#5050a0', prefix: '·', icon: '◆' },
  step:     { color: '#22c55e', prefix: '✓', icon: '✅' },
  error:    { color: '#ef4444', prefix: '✗', icon: '❌' },
}

export function AgentLogPro() {
  const agentLog   = useUIStore(s => s.agentLog)
  const activeTools = useUIStore(s => s.activeTools)
  const state      = useGazeStore(s => s.attentionState)
  const stateConfidence = useGazeStore(s => s.stateConfidence)
  const velocity   = useGazeStore(s => s.velocity)
  const saccadeRate = useGazeStore(s => s.saccadeRate)
  const dwellMs    = useGazeStore(s => s.dwellMs)
  const fixationCount = useGazeStore(s => s.fixationCount)

  const scrollRef = useRef(null)
  const reasoningRef = useRef(null)

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [agentLog])

  // Get latest reasoning from log
  const latestReasoning = agentLog
    .filter(e => e.metadata?.reasoning)
    .slice(-1)[0]?.metadata?.reasoning || 'analyzing...';
  
  const latestConfidence = agentLog
    .filter(e => e.metadata?.confidence !== undefined)
    .slice(-1)[0]?.metadata?.confidence || stateConfidence;

  const stateColor = {
    FOCUSED: '#22c55e',
    INTERESTED: '#3b82f6',
    CONFUSED: '#f59e0b',
    DISTRACTED: '#ef4444'
  }[state];

  return (
    <div style={styles.wrapper}>
      {/* Real-time Agent Reasoning Panel */}
      <div style={styles.reasoningPanel}>
        <div style={styles.reasoningHeader}>
          <span style={styles.reasoningTitle}>🧠 Agent Reasoning</span>
          <span style={{ ...styles.confidenceBadge, background: `rgba(${getConfidenceRGB(latestConfidence)}, 0.2)` }}>
            Confidence {Math.round(latestConfidence * 100)}%
          </span>
        </div>
        <div 
          ref={reasoningRef}
          style={{
            ...styles.reasoningText,
            color: getConfidenceColor(latestConfidence)
          }}
        >
          {latestReasoning}
        </div>
      </div>

      {/* Metrics - Enhanced with confidence */}
      <div style={styles.metricsGrid}>
        <MetricCard 
          label="Attention State"
          value={state}
          color={stateColor}
          confidence={stateConfidence}
          icon="👁️"
        />
        <MetricCard 
          label="Eye Velocity"
          value={velocity.toFixed(3)}
          confidence={velocity < 0.08 ? 0.9 : 0.6}
          unit="px/s"
          icon="👀"
        />
        <MetricCard 
          label="Fixation Count"
          value={fixationCount}
          confidence={fixationCount > 0 ? 0.85 : 0.5}
          icon="🎯"
        />
        <MetricCard 
          label="Dwell Time"
          value={(dwellMs / 1000).toFixed(1)}
          unit="s"
          confidence={dwellMs > 1000 ? 0.9 : 0.6}
          icon="⏱️"
        />
      </div>

      {/* Pipeline Visualization */}
      <div style={styles.pipelineView}>
        <span style={styles.pipelineLabel}>Processing Pipeline</span>
        <div style={styles.pipelineSteps}>
          <PipelineStepPro label="Capture" status="active" icon="📹" />
          <div style={styles.pipelineArrow}>→</div>
          <PipelineStepPro label="Smooth" status="done" icon="📊" />
          <div style={styles.pipelineArrow}>→</div>
          <PipelineStepPro label="Analyze" status="done" icon="🧮" />
          <div style={styles.pipelineArrow}>→</div>
          <PipelineStepPro label="Decide" status="active" icon="🤖" />
          <div style={styles.pipelineArrow}>→</div>
          <PipelineStepPro label="Execute" status={activeTools.length > 0 ? "active" : "idle"} icon={activeTools.length > 0 ? "⚙️" : "⏸️"} />
        </div>
      </div>

      {/* Log Entries with Enhanced Details */}
      <div style={styles.logContainer}>
        <div style={styles.logHeader}>
          <span style={styles.logTitle}>📜 Agent Log</span>
          <span style={styles.logCount}>{agentLog.length} events</span>
        </div>
        <div ref={scrollRef} style={styles.logScroll}>
          <AnimatePresence initial={false}>
            {agentLog.map((entry, i) => {
              const ts = new Date(entry.timestamp)
              const time = `${String(ts.getMinutes()).padStart(2,'0')}:${String(ts.getSeconds()).padStart(2,'0')}`
              const style = LOG_TYPE_STYLES[entry.type] || LOG_TYPE_STYLES.system
              
              const mainText = entry.text
                || entry.metadata?.reasoning?.split('\n')[0]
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
                  <span style={{ ...styles.logPrefix, color: style.color }}>
                    {style.icon}
                  </span>
                  <span style={{ ...styles.logText, color: style.color }}>
                    {mainText}
                  </span>
                  {entry.metadata?.confidence !== undefined && (
                    <span style={{
                      ...styles.logConfidence,
                      color: getConfidenceColor(entry.metadata.confidence)
                    }}>
                      {Math.round(entry.metadata.confidence * 100)}%
                    </span>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>

          {agentLog.length === 0 && (
            <div style={styles.emptyLog}>👁️ Waiting for gaze data...</div>
          )}
        </div>
      </div>

      {/* Active Tools Section */}
      {activeTools.length > 0 && (
        <div style={styles.activeToolsSection}>
          <span style={styles.activeToolsLabel}>⚙️ Active Tools</span>
          <div style={styles.toolsList}>
            {activeTools.map(tool => (
              <motion.div
                key={tool}
                style={styles.toolBadgePro}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
              >
                <span style={styles.toolName}>{tool}</span>
                <span style={styles.toolStatus}>executing</span>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function MetricCard({ label, value, unit, confidence, color, icon }) {
  return (
    <div style={{
      ...styles.metricCard,
      borderColor: color || '#3b82f6',
      borderLeftColor: color || '#3b82f6',
    }}>
      <div style={styles.metricIcon}>{icon}</div>
      <div style={styles.metricContent}>
        <div style={styles.metricLabel}>{label}</div>
        <div style={{ ...styles.metricValue, color: color || '#f0f0f8' }}>
          {value}{unit ? ` ${unit}` : ''}
        </div>
        {confidence !== undefined && (
          <div style={{ ...styles.metricConf, color: getConfidenceColor(confidence) }}>
            {Math.round(confidence * 100)}% conf
          </div>
        )}
      </div>
    </div>
  )
}

function PipelineStepPro({ label, status, icon }) {
  const dotColor = {
    done: '#22c55e',
    active: '#e8ff47',
    idle: '#333'
  }[status] || '#333';

  const isActive = status === 'active';

  return (
    <motion.div
      style={{
        ...styles.pipelineStep,
        borderColor: dotColor,
      }}
      animate={isActive ? { boxShadow: `0 0 8px ${dotColor}` } : {}}
      transition={{ duration: 0.6, repeat: isActive ? Infinity : 0 }}
    >
      <div style={{ fontSize: 18 }}>{icon}</div>
      <div style={{ ...styles.pipelineStepLabel, color: dotColor }}>
        {label}
      </div>
      <div style={{
        ...styles.pipelineStatusDot,
        background: dotColor,
        boxShadow: isActive ? `0 0 6px ${dotColor}` : 'none'
      }} />
    </motion.div>
  )
}

function getConfidenceColor(confidence) {
  if (confidence >= 0.85) return '#22c55e'
  if (confidence >= 0.7) return '#3b82f6'
  if (confidence >= 0.5) return '#f59e0b'
  return '#ef4444'
}

function getConfidenceRGB(confidence) {
  if (confidence >= 0.85) return '34, 197, 94'
  if (confidence >= 0.7) return '59, 130, 246'
  if (confidence >= 0.5) return '245, 158, 11'
  return '239, 68, 68'
}

const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    height: '100%',
    padding: 12,
    background: '#0f0f1e',
    borderRadius: 12,
    overflow: 'hidden',
  },
  
  reasoningPanel: {
    background: 'linear-gradient(135deg, #1e1e3f 0%, #2a1a4a 100%)',
    borderRadius: 8,
    padding: 12,
    border: '1px solid #3b2f5e',
  },
  reasoningHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  reasoningTitle: {
    fontSize: 12,
    fontWeight: 700,
    color: '#3b82f6',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  confidenceBadge: {
    fontSize: 11,
    fontWeight: 600,
    padding: '3px 8px',
    borderRadius: 4,
    color: '#fff',
  },
  reasoningText: {
    fontSize: 11,
    lineHeight: 1.5,
    fontFamily: "'JetBrains Mono', monospace",
    minHeight: 32,
    maxHeight: 64,
    overflow: 'auto',
  },

  metricsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 8,
  },
  metricCard: {
    background: '#1a1a2e',
    border: '2px solid #3b82f6',
    borderLeft: '4px solid #3b82f6',
    borderRadius: 6,
    padding: 8,
    display: 'flex',
    gap: 8,
    alignItems: 'flex-start',
  },
  metricIcon: {
    fontSize: 20,
  },
  metricContent: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    color: '#5050a0',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: 700,
    fontFamily: "'JetBrains Mono', monospace",
    marginTop: 2,
  },
  metricConf: {
    fontSize: 9,
    marginTop: 2,
    fontFamily: "'JetBrains Mono', monospace",
  },

  pipelineView: {
    background: '#1a1a2e',
    borderRadius: 6,
    padding: 10,
    border: '1px solid #3b2f5e',
  },
  pipelineLabel: {
    display: 'block',
    fontSize: 10,
    fontWeight: 700,
    color: '#3b82f6',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: 8,
  },
  pipelineSteps: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    overflowX: 'auto',
  },
  pipelineStep: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 3,
    padding: 6,
    borderRadius: 6,
    border: '2px solid #3b2f5e',
    minWidth: 45,
    flexShrink: 0,
  },
  pipelineStepLabel: {
    fontSize: 9,
    fontWeight: 600,
    textTransform: 'uppercase',
  },
  pipelineStatusDot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    transition: 'all 0.3s',
  },
  pipelineArrow: {
    color: '#3b2f5e',
    fontSize: 11,
    flexShrink: 0,
  },

  logContainer: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    background: '#0a0a14',
    borderRadius: 8,
    border: '1px solid #3b2f5e',
    minHeight: 0,
  },
  logHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    borderBottom: '1px solid #3b2f5e',
    flexShrink: 0,
  },
  logTitle: {
    fontSize: 11,
    fontWeight: 700,
    color: '#3b82f6',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
  },
  logCount: {
    fontSize: 10,
    color: '#5050a0',
    fontFamily: "'JetBrains Mono', monospace",
  },
  logScroll: {
    flex: 1,
    overflowY: 'auto',
    padding: 8,
    minHeight: 0,
  },
  logEntry: {
    display: 'flex',
    gap: 6,
    alignItems: 'flex-start',
    marginBottom: 4,
    fontSize: 11,
  },
  logTime: {
    fontSize: 9,
    color: '#4a9eff',
    opacity: 0.5,
    fontFamily: "'JetBrains Mono', monospace",
    flexShrink: 0,
  },
  logPrefix: {
    fontSize: 12,
    flexShrink: 0,
  },
  logText: {
    fontFamily: "'JetBrains Mono', monospace",
    lineHeight: 1.4,
    wordBreak: 'break-word',
    flex: 1,
  },
  logConfidence: {
    fontSize: 9,
    fontFamily: "'JetBrains Mono', monospace",
    flexShrink: 0,
  },
  emptyLog: {
    fontSize: 12,
    color: '#333',
    fontFamily: "'JetBrains Mono', monospace",
  },

  activeToolsSection: {
    background: '#1a1a2e',
    borderRadius: 6,
    padding: 8,
    border: '1px solid #3b2f5e',
  },
  activeToolsLabel: {
    display: 'block',
    fontSize: 10,
    fontWeight: 700,
    color: '#ff6b9d',
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    marginBottom: 6,
  },
  toolsList: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  },
  toolBadgePro: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
    padding: '4px 8px',
    borderRadius: 5,
    background: 'rgba(255, 107, 157, 0.15)',
    border: '1px solid rgba(255, 107, 157, 0.3)',
  },
  toolName: {
    fontSize: 10,
    fontWeight: 700,
    color: '#ff6b9d',
    fontFamily: "'JetBrains Mono', monospace",
  },
  toolStatus: {
    fontSize: 8,
    color: '#ff6b9d',
    opacity: 0.6,
    textTransform: 'uppercase',
  },
}
