// components/UserStatsPanel.jsx
// User engagement stats and gamification dashboard

import { motion, AnimatePresence } from 'framer-motion'
import { useEyeTracking } from '../context/EyeTrackingContext'

const BADGES_INFO = {
  explorer: { name: 'Explorer', icon: '🔍', desc: 'Viewed 10+ products' },
  focused_viewer: { name: 'Focused Viewer', icon: '👁️', desc: '4+ sec focus' },
  comparison_pro: { name: 'Comparison Pro', icon: '⚖️', desc: '5+ comparisons' },
  fast_scroller: { name: 'Fast Scroller', icon: '⚡', desc: 'High velocity' },
  decision_maker: { name: 'Decision Maker', icon: '🎯', desc: '500+ points' },
  streak_master: { name: 'Streak Master', icon: '🔥', desc: '10+ streak' },
}

export function UserStatsPanel() {
  const { gamificationState, engagementMetrics, gazePattern } = useEyeTracking()

  const level = gamificationState.current_level || 1
  const points = gamificationState.points_earned || 0
  const badges = gamificationState.user_badges || []
  const streak = engagementMetrics.current_streak || 0
  const productsViewed = engagementMetrics.products_viewed?.length || 0

  return (
    <motion.div
      style={styles.container}
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.title}>Your Stats</div>
        <motion.div
          style={styles.levelBadge}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          Level {level}
        </motion.div>
      </div>

      {/* Points Counter */}
      <motion.div
        style={styles.pointsCard}
        animate={{ boxShadow: ['0 0 10px rgba(232, 255, 71, 0.2)', '0 0 20px rgba(232, 255, 71, 0.4)', '0 0 10px rgba(232, 255, 71, 0.2)'] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div style={styles.pointsLabel}>Points</div>
        <motion.div
          style={styles.pointsValue}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        >
          {points}
        </motion.div>
      </motion.div>

      {/* Stats Grid */}
      <div style={styles.statsGrid}>
        <StatItem icon="👁️" label="Viewed" value={productsViewed} />
        <StatItem icon="⏱️" label="Focus Time" value={`${Math.round(engagementMetrics.total_focus_time)}s`} />
        <StatItem icon="🔥" label="Streak" value={streak} />
        <StatItem icon="📊" label="Interest Score" value={`${Math.round(gazePattern.avg_focus_duration * 10)}%`} />
      </div>

      {/* Badges Section */}
      {badges.length > 0 && (
        <motion.div
          style={styles.badgesSection}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div style={styles.badgesTitle}>Achievements</div>
          <div style={styles.badgesGrid}>
            <AnimatePresence>
              {badges.map((badgeId) => (
                <BadgeIcon key={badgeId} badgeId={badgeId} />
              ))}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {/* Progress Bar */}
      <div style={styles.progressContainer}>
        <div style={styles.progressLabel}>Level Progress</div>
        <div style={styles.progressBar}>
          <motion.div
            style={{
              ...styles.progressFill,
              width: `${((points % 100) / 100) * 100}%`,
            }}
            animate={{ width: `${((points % 100) / 100) * 100}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
        <div style={styles.progressText}>{points % 100}/100</div>
      </div>

      {/* Next Badge Preview */}
      <NextBadgePreview currentBadges={badges} />
    </motion.div>
  )
}

function StatItem({ icon, label, value }) {
  return (
    <motion.div
      style={styles.statItem}
      whileHover={{ scale: 1.05 }}
    >
      <div style={styles.statIcon}>{icon}</div>
      <div style={styles.statLabel}>{label}</div>
      <div style={styles.statValue}>{value}</div>
    </motion.div>
  )
}

function BadgeIcon({ badgeId }) {
  const info = BADGES_INFO[badgeId] || { name: 'Badge', icon: '⭐', desc: '' }

  return (
    <motion.div
      style={styles.badgeIcon}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      exit={{ scale: 0, rotate: 180 }}
      transition={{ type: 'spring', stiffness: 200 }}
      title={`${info.name}: ${info.desc}`}
    >
      <div style={styles.badgeEmoji}>{info.icon}</div>
    </motion.div>
  )
}

function NextBadgePreview({ currentBadges }) {
  const allBadges = ['explorer', 'focused_viewer', 'comparison_pro', 'fast_scroller', 'decision_maker', 'streak_master']
  const nextBadge = allBadges.find(b => !currentBadges.includes(b))

  if (!nextBadge) return null

  const info = BADGES_INFO[nextBadge]

  return (
    <motion.div
      style={styles.nextBadgeContainer}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.3 }}
    >
      <div style={styles.nextBadgeLabel}>Next Badge</div>
      <div style={styles.nextBadgePreview}>
        <motion.span
          style={styles.nextBadgeEmoji}
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {info.icon}
        </motion.span>
        <div style={styles.nextBadgeInfo}>
          <div style={styles.nextBadgeName}>{info.name}</div>
          <div style={styles.nextBadgeDesc}>{info.desc}</div>
        </div>
      </div>
    </motion.div>
  )
}

const styles = {
  container: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    borderRadius: 12,
    padding: 16,
    border: '1px solid rgba(232, 255, 71, 0.1)',
    color: '#f0f0f8',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 13,
    fontWeight: 700,
    color: '#e8ff47',
    textTransform: 'uppercase',
    letterSpacing: '0.1em',
  },
  levelBadge: {
    background: 'linear-gradient(135deg, #e8ff47 0%, #d4dd3f 100%)',
    color: '#0b0b10',
    padding: '4px 10px',
    borderRadius: 6,
    fontSize: 10,
    fontWeight: 800,
  },
  pointsCard: {
    background: 'rgba(232, 255, 71, 0.1)',
    border: '1px solid rgba(232, 255, 71, 0.3)',
    borderRadius: 10,
    padding: '12px 14px',
    marginBottom: 12,
    textAlign: 'center',
  },
  pointsLabel: {
    fontSize: 10,
    color: '#9090b0',
    fontWeight: 700,
    marginBottom: 4,
  },
  pointsValue: {
    fontSize: 24,
    fontWeight: 800,
    color: '#e8ff47',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 8,
    marginBottom: 12,
  },
  statItem: {
    background: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: '8px 10px',
    textAlign: 'center',
  },
  statIcon: {
    fontSize: 14,
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 9,
    color: '#5050a0',
    fontWeight: 700,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 13,
    fontWeight: 800,
    color: '#d0d0e8',
  },
  badgesSection: {
    marginBottom: 12,
    padding: '10px 0',
    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
  },
  badgesTitle: {
    fontSize: 10,
    fontWeight: 700,
    color: '#e8ff47',
    textTransform: 'uppercase',
    marginBottom: 8,
    letterSpacing: '0.1em',
  },
  badgesGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 6,
  },
  badgeIcon: {
    background: 'rgba(232, 255, 71, 0.1)',
    borderRadius: 8,
    padding: 8,
    textAlign: 'center',
    border: '1px solid rgba(232, 255, 71, 0.2)',
  },
  badgeEmoji: {
    fontSize: 16,
    display: 'block',
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressLabel: {
    fontSize: 9,
    color: '#5050a0',
    fontWeight: 700,
    marginBottom: 6,
  },
  progressBar: {
    width: '100%',
    height: 6,
    background: 'rgba(0, 0, 0, 0.3)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    background: 'linear-gradient(90deg, #e8ff47, #d4dd3f)',
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 9,
    color: '#5050a0',
    textAlign: 'right',
  },
  nextBadgeContainer: {
    padding: '10px',
    background: 'rgba(34, 197, 94, 0.1)',
    borderRadius: 8,
    border: '1px solid rgba(34, 197, 94, 0.2)',
  },
  nextBadgeLabel: {
    fontSize: 9,
    color: '#22c55e',
    fontWeight: 700,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  nextBadgePreview: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  nextBadgeEmoji: {
    fontSize: 18,
  },
  nextBadgeInfo: {
    flex: 1,
  },
  nextBadgeName: {
    fontSize: 11,
    fontWeight: 700,
    color: '#22c55e',
  },
  nextBadgeDesc: {
    fontSize: 9,
    color: '#5050a0',
  },
}
