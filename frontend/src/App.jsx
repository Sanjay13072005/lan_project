// App.jsx
import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { GazeTracker }  from './components/GazeTracker'
import { ProductGrid }  from './components/ProductGrid'
import { AgentLog }     from './components/AgentLog'
import { AttentionHUD } from './components/AttentionHUD'
import { HeatmapCanvas } from './components/HeatmapCanvas'
import { UserStatsPanel } from './components/UserStatsPanel'
import { BadgeNotificationContainer } from './components/BadgeNotification'
import { RecommendationCarousel } from './components/RecommendationCarousel'
import { EyeTrackingProvider } from './context/EyeTrackingContext'
import { useWebSocket }  from './hooks/useWebSocket'
import { useGazeStore }  from './store/gazeStore'
import { useUIStore }    from './store/uiStore'
import './styles/globals.css'

function AppContent() {
  const { sendGazeEvent } = useWebSocket()

  const gazeX      = useGazeStore(s => s.gazeX)
  const gazeY      = useGazeStore(s => s.gazeY)
  const state      = useGazeStore(s => s.attentionState)
  const dwellMs    = useGazeStore(s => s.dwellMs)
  const velocity   = useGazeStore(s => s.velocity)
  const saccadeRate = useGazeStore(s => s.saccadeRate)
  const blinkRate  = useGazeStore(s => s.blinkRate)
  const activeZone = useGazeStore(s => s.activeZone)
  const isTracking = useGazeStore(s => s.isTracking)

  const showChatbot    = useUIStore(s => s.showChatbot)
  const chatbotMessage = useUIStore(s => s.chatbotMessage)
  const hideAssistant  = useUIStore(s => s.hideAssistant)
  const showHeatmap    = useUIStore(s => s.showHeatmap)
  const toggleHeatmap  = useUIStore(s => s.toggleHeatmap)

  // Send gaze events to backend agent
  useEffect(() => {
    if (!isTracking) return
    sendGazeEvent({
      x: gazeX, y: gazeY,
      attention_state: state,
      active_zone: activeZone,
      metrics: { dwell_ms: dwellMs, velocity, saccade_rate: saccadeRate, blink_rate: blinkRate }
    })
  }, [gazeX, gazeY, state, activeZone])

  return (
    <div style={styles.app} class="app-container">
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <span style={styles.logoAccent}>👁</span> GazeShift
        </div>
        <div style={styles.headerRight}>
          <div style={{ ...styles.statePill, color: stateColor(state), background: stateColor(state) + '22' }}>
            ● {state}
          </div>
          <button style={styles.heatmapToggle} onClick={toggleHeatmap}>
            {showHeatmap ? 'Hide' : 'Show'} Heatmap
          </button>
        </div>
      </header>

      {/* Main layout: 3 columns */}
      <main style={styles.main}>

        {/* Left: Gaze Tracker + Attention HUD */}
        <aside style={styles.leftPanel}>
          <SectionLabel>Eye Tracking</SectionLabel>
          <GazeTracker />

          <div style={styles.spacer} />

          <SectionLabel>Attention State</SectionLabel>
          <AttentionHUD />
        </aside>

        {/* Center: Product Grid + optional heatmap overlay */}
        <section style={styles.centerPanel}>
          <SectionLabel>Adaptive Product UI</SectionLabel>
          <div style={{ position: 'relative' }}>
            <ProductGrid />
            {showHeatmap && (
              <div style={styles.heatmapOverlay}>
                <HeatmapCanvas width={600} height={500} />
              </div>
            )}
          </div>
        </section>

        {/* Right: Agent Log + Engagement */}
        <aside style={styles.rightPanel}>
          <SectionLabel>User Engagement</SectionLabel>
          <UserStatsPanel />
          
          <div style={styles.spacer} />
          
          <SectionLabel>LangGraph Agent</SectionLabel>
          <AgentLog />
        </aside>

      </main>

      {/* Badge Notifications */}
      <BadgeNotificationContainer />

      {/* Recommendation Sidebar */}
      <motion.div
        style={styles.recommendationSidebar}
        initial={{ x: 300, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      >
        <RecommendationCarousel />
      </motion.div>

      {/* Chatbot assistant overlay */}
      <AnimatePresence>
        {showChatbot && (
          <motion.div
            style={styles.chatbot}
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
          >
            <div style={styles.chatbotHeader}>
              <span>🤖 Shopping Assistant</span>
              <button style={styles.chatbotClose} onClick={hideAssistant}>✕</button>
            </div>
            <div style={styles.chatbotBody}>{chatbotMessage}</div>
            <div style={styles.chatbotOptions}>
              {['Compare products', 'Show best deal', 'Tell me more'].map(opt => (
                <button key={opt} style={styles.chatbotOpt}>{opt}</button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function SectionLabel({ children }) {
  return <div style={styles.sectionLabel}>{children}</div>
}

export default function App() {
  return (
    <EyeTrackingProvider>
      <AppContent />
    </EyeTrackingProvider>
  )
}

function stateColor(s) {
  return { FOCUSED:'#22c55e', INTERESTED:'#3b82f6', CONFUSED:'#f59e0b', DISTRACTED:'#ef4444' }[s] || '#fff'
}

const styles = {
  app: { display: 'flex', flexDirection: 'column', height: '100vh', background: '#0b0b10' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '12px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)',
    background: '#0d0d18',
  },
  logo: { fontSize: 18, fontWeight: 800, color: '#f0f0f8', display: 'flex', alignItems: 'center', gap: 8 },
  logoAccent: { fontSize: 20 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  statePill: { fontSize: 11, fontWeight: 700, padding: '4px 12px', borderRadius: 999, letterSpacing: '0.05em', transition: 'all 0.3s' },
  heatmapToggle: {
    fontFamily: "'Syne', sans-serif", fontSize: 11, fontWeight: 700,
    padding: '4px 12px', borderRadius: 6,
    background: 'transparent', color: '#9090b0',
    border: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer',
  },
  main: {
    display: 'grid', gridTemplateColumns: '280px 1fr 340px',
    gap: 0, flex: 1, overflow: 'hidden',
  },
  leftPanel: {
    padding: 16, borderRight: '1px solid rgba(255,255,255,0.06)',
    overflowY: 'auto', background: '#0d0d18',
  },
  centerPanel: {
    padding: 20, overflowY: 'auto', position: 'relative',
  },
  rightPanel: {
    padding: 16, borderLeft: '1px solid rgba(255,255,255,0.06)',
    overflowY: 'auto', background: '#0d0d18', display: 'flex', flexDirection: 'column',
  },
  sectionLabel: {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase',
    color: '#5050a0', marginBottom: 10,
  },
  spacer: { height: 20 },
  heatmapOverlay: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    mixBlendMode: 'screen', borderRadius: 14,
  },
  chatbot: {
    position: 'fixed', bottom: 24, right: 24, width: 300,
    background: '#1c1c28', borderRadius: 14, border: '1px solid rgba(255,255,255,0.1)',
    overflow: 'hidden', zIndex: 100,
  },
  chatbotHeader: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '10px 14px', background: '#13131c', borderBottom: '1px solid rgba(255,255,255,0.06)',
    fontSize: 13, fontWeight: 700, color: '#f0f0f8',
  },
  chatbotClose: {
    background: 'none', border: 'none', color: '#9090b0', cursor: 'pointer', fontSize: 14,
  },
  chatbotBody: { padding: '12px 14px', fontSize: 13, color: '#9090b0', lineHeight: 1.6 },
  chatbotOptions: { padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 6 },
  chatbotOpt: {
    fontFamily: "'Syne', sans-serif", fontSize: 11, fontWeight: 700,
    padding: '7px 10px', borderRadius: 7, textAlign: 'left',
    background: 'rgba(255,255,255,0.05)', color: '#f0f0f8',
    border: '1px solid rgba(255,255,255,0.08)', cursor: 'pointer',
  },
  recommendationSidebar: {
    position: 'fixed',
    bottom: 24,
    left: 24,
    width: 340,
    maxHeight: '60vh',
    overflowY: 'auto',
    zIndex: 99,
    borderRadius: 14,
  },
}
