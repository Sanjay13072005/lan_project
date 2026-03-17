// components/BadgeNotification.jsx
// Achievement badge notification with celebration animation

import { motion, AnimatePresence } from 'framer-motion'
import { useEyeTracking } from '../context/EyeTrackingContext'

const BADGE_INFO = {
  explorer: {
    name: 'Explorer',
    icon: '🔍',
    description: 'Viewed 10+ products',
    color: '#3b82f6',
    bgColor: 'rgba(59, 130, 246, 0.1)',
  },
  focused_viewer: {
    name: 'Focused Viewer',
    icon: '👁️',
    description: '4+ seconds of focus',
    color: '#8b5cf6',
    bgColor: 'rgba(139, 92, 246, 0.1)',
  },
  comparison_pro: {
    name: 'Comparison Pro',
    icon: '⚖️',
    description: 'Compared 5+ products',
    color: '#ec4899',
    bgColor: 'rgba(236, 72, 153, 0.1)',
  },
  fast_scroller: {
    name: 'Fast Scroller',
    icon: '⚡',
    description: 'High velocity viewing',
    color: '#f59e0b',
    bgColor: 'rgba(245, 158, 11, 0.1)',
  },
  decision_maker: {
    name: 'Decision Maker',
    icon: '🎯',
    description: '500+ engagement points',
    color: '#10b981',
    bgColor: 'rgba(16, 185, 129, 0.1)',
  },
  streak_master: {
    name: 'Streak Master',
    icon: '🔥',
    description: '10+ consecutive views',
    color: '#ef4444',
    bgColor: 'rgba(239, 68, 68, 0.1)',
  },
}

export function BadgeNotificationContainer() {
  const { badgeNotifications } = useEyeTracking()

  return (
    <div style={styles.container}>
      <AnimatePresence>
        {badgeNotifications.map((notif) => (
          <BadgeNotificationItem
            key={notif.id}
            badgeId={notif.badgeId}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}

function BadgeNotificationItem({ badgeId }) {
  const info = BADGE_INFO[badgeId] || {
    name: 'Achievement',
    icon: '⭐',
    description: 'Badge earned!',
    color: '#e8ff47',
    bgColor: 'rgba(232, 255, 71, 0.1)',
  }

  return (
    <motion.div
      style={{
        ...styles.notification,
        background: info.bgColor,
        border: `1px solid ${info.color}33`,
      }}
      initial={{ opacity: 0, y: 20, scale: 0.8, x: 100 }}
      animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
      exit={{ opacity: 0, x: 200, scale: 0.8 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Celebration particles background */}
      <div style={styles.particles}>
        {[...Array(6)].map((_, i) => (
          <motion.div
            key={i}
            style={styles.particle}
            animate={{
              y: [0, -100, -150],
              x: [0, Math.cos((i / 6) * Math.PI * 2) * 40, Math.cos((i / 6) * Math.PI * 2) * 60],
              opacity: [1, 0.5, 0],
            }}
            transition={{
              duration: 2,
              ease: 'easeOut',
            }}
          >
            {['🎉', '✨', '🎊', '⭐', '💫', '🌟'][i]}
          </motion.div>
        ))}
      </div>

      {/* Badge content */}
      <motion.div
        style={styles.content}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 1, repeat: 2, delay: 0.2 }}
      >
        <motion.span
          style={{ ...styles.icon, color: info.color }}
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 0.6, repeat: 2, delay: 0.1 }}
        >
          {info.icon}
        </motion.span>

        <div style={styles.text}>
          <div style={{ ...styles.badgeName, color: info.color }}>
            {info.name}
          </div>
          <div style={styles.description}>{info.description}</div>
        </div>
      </motion.div>

      {/* Glow effect */}
      <motion.div
        style={{
          ...styles.glow,
          background: info.color,
        }}
        animate={{
          opacity: [0.5, 0.8, 0.5],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 1.5,
          repeat: Infinity,
        }}
      />
    </motion.div>
  )
}

// Alternative: Floating badge animation
export function FloatingBadgeNotification({ badgeId }) {
  const info = BADGE_INFO[badgeId] || BADGE_INFO.explorer

  return (
    <motion.div
      style={{
        position: 'fixed',
        top: 100,
        right: 24,
        zIndex: 1000,
        ...styles.notification,
        background: info.bgColor,
      }}
      initial={{ scale: 0, opacity: 0, y: 50 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0, opacity: 0, y: 100 }}
      transition={{ type: 'spring', stiffness: 200, damping: 20 }}
    >
      <motion.div
        style={styles.content}
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <motion.span
          style={{ ...styles.icon, color: info.color, fontSize: 28 }}
          animate={{ rotate: [0, 360] }}
          transition={{ duration: 2 }}
        >
          {info.icon}
        </motion.span>

        <div style={styles.text}>
          <div style={{ ...styles.badgeName, color: info.color, fontSize: 14 }}>
            {info.name}
          </div>
          <div style={{ ...styles.description, fontSize: 10 }}>
            {info.description}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

const styles = {
  container: {
    position: 'fixed',
    top: 80,
    right: 24,
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    pointerEvents: 'none',
  },
  notification: {
    position: 'relative',
    borderRadius: 12,
    padding: '14px 16px',
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    backdropFilter: 'blur(10px)',
    pointerEvents: 'auto',
    cursor: 'pointer',
    overflow: 'hidden',
  },
  particles: {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
  },
  particle: {
    position: 'absolute',
    fontSize: 20,
    left: '50%',
    top: '50%',
  },
  glow: {
    position: 'absolute',
    inset: 0,
    borderRadius: 12,
    filter: 'blur(10px)',
    opacity: 0.5,
    zIndex: -1,
  },
  content: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    position: 'relative',
    zIndex: 2,
  },
  icon: {
    fontSize: 24,
    flexShrink: 0,
  },
  text: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: 800,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  description: {
    fontSize: 11,
    color: '#d0d0e8',
    fontWeight: 500,
  },
}
