// components/OfferPopup.jsx
// Dynamically appearing offers based on sustained focus
import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const OFFERS = {
  p1: [
    { title: '🎉 Limited Flash Sale', desc: 'Extra 5% OFF for next 60 min', code: 'FOCUS5' },
    { title: '🚚 Free Express Delivery', desc: 'Free shipping on orders today', code: 'SHIPFREE' },
    { title: '💳 Pay in 3 EMI', desc: 'Zero interest, no hidden charges', code: 'EMI3' },
  ],
  p2: [
    { title: '🎵 Bundle Deal', desc: 'Get case + protector free', code: 'BUNDLE' },
    { title: '⭐ VIP Exclusive', desc: 'Join our loyalty & save 10%', code: 'VIP10' },
    { title: '🎁 Bonus Accessory', desc: 'Free premium cable worth ₹999', code: 'CABLE' },
  ],
  p3: [
    { title: '⌚ Lifetime Support', desc: 'Free software updates forever', code: 'LIFETIME' },
    { title: '🏃 Fitness Challenge', desc: 'Win ₹5000 with 30-day challenge', code: 'FIT30' },
    { title: '📱 Multi-device Sync', desc: 'Connect 5 devices for free', code: 'SYNC5' },
  ],
  p4: [
    { title: '🎨 Personalization', desc: 'Customize colors & settings free', code: 'CUSTOM' },
    { title: '👥 Refer & Earn', desc: 'Get ₹2000 credit per referral', code: 'REFER' },
    { title: '🔄 Trade-in Program', desc: 'Upgrade & save up to ₹3000', code: 'TRADE' },
  ],
}

export function OfferPopup({ productId, show, focusDuration, onDismiss }) {
  const [activeOfferIdx, setActiveOfferIdx] = useState(0)
  const offers = OFFERS[productId] || []

  // Cycle through offers every 4 seconds
  useEffect(() => {
    if (!show || offers.length === 0) return

    const interval = setInterval(() => {
      setActiveOfferIdx(prev => (prev + 1) % offers.length)
    }, 4000)

    return () => clearInterval(interval)
  }, [show, offers.length])

  if (!show || offers.length === 0) return null

  const currentOffer = offers[activeOfferIdx]
  const urgency = focusDuration > 12 ? 'extreme' : focusDuration > 9 ? 'high' : 'normal'

  return (
    <AnimatePresence>
      <motion.div
        style={{
          ...styles.container,
          boxShadow: urgency === 'extreme' 
            ? '0 0 40px rgba(232, 255, 71, 0.4), 0 0 60px rgba(255, 107, 157, 0.2)'
            : urgency === 'high'
            ? '0 0 30px rgba(232, 255, 71, 0.3)'
            : '0 0 20px rgba(232, 255, 71, 0.2)',
        }}
        initial={{ scale: 0.3, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.3, opacity: 0, y: 30 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      >
        {/* Pulse effect for high urgency */}
        {urgency !== 'normal' && (
          <motion.div
            style={styles.pulseRing}
            initial={{ opacity: 0.6, scale: 1 }}
            animate={{ opacity: 0, scale: 1.5 }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          />
        )}

        {/* Top urgency badge */}
        {urgency !== 'normal' && (
          <motion.div
            style={styles.urgencyBadge}
            animate={{ rotate: [-5, 5, -5] }}
            transition={{ repeat: Infinity, duration: 1.2 }}
          >
            {urgency === 'extreme' ? '🔥🔥 ULTRA RARE' : '⚡ LIMITED TIME'}
          </motion.div>
        )}

        {/* Offer content */}
        <motion.div
          key={activeOfferIdx}
          style={styles.content}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.4 }}
        >
          <div style={styles.offerTitle}>{currentOffer.title}</div>
          <div style={styles.offerDesc}>{currentOffer.desc}</div>

          <motion.div
            style={styles.codeSection}
            whileHover={{ scale: 1.05 }}
          >
            <span style={styles.codeLabel}>Code:</span>
            <code style={styles.code}>{currentOffer.code}</code>
            <motion.button
              style={styles.copyBtn}
              whileTap={{ scale: 0.95 }}
              onClick={(e) => {
                e.stopPropagation()
                navigator.clipboard.writeText(currentOffer.code)
              }}
            >
              📋
            </motion.button>
          </motion.div>
        </motion.div>

        {/* Offer carousel dots */}
        {offers.length > 1 && (
          <div style={styles.dots}>
            {offers.map((_, idx) => (
              <motion.div
                key={idx}
                style={{
                  ...styles.dot,
                  background: idx === activeOfferIdx ? '#e8ff47' : 'rgba(232, 255, 71, 0.3)',
                }}
                animate={{ scale: idx === activeOfferIdx ? 1.2 : 1 }}
                transition={{ duration: 0.3 }}
              />
            ))}
          </div>
        )}

        {/* Close button */}
        <motion.button
          style={styles.closeBtn}
          whileHover={{ rotate: 90 }}
          onClick={onDismiss}
        >
          ✕
        </motion.button>

        {/* Urgency countdown (appears at 9+ seconds) */}
        {focusDuration > 9 && (
          <motion.div
            style={styles.countdownBanner}
            animate={{ 
              background: [
                'rgba(34, 197, 94, 0.2)',
                'rgba(255, 107, 157, 0.2)',
                'rgba(34, 197, 94, 0.2)'
              ]
            }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            ⏰ Offer expires in {Math.max(1, Math.round(60 - (focusDuration - 9) * 3))}s
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

const styles = {
  container: {
    position: 'fixed',
    top: '50%',
    right: 20,
    transform: 'translateY(-50%)',
    width: 280,
    background: 'linear-gradient(135deg, #2a2a4a 0%, #3a2a5a 50%, #2a3a4a 100%)',
    border: '2px solid rgba(232, 255, 71, 0.4)',
    borderRadius: 14,
    padding: 16,
    zIndex: 997,
    backdropFilter: 'blur(8px)',
    overflow: 'hidden',
  },
  pulseRing: {
    position: 'absolute',
    inset: -2,
    borderRadius: 14,
    border: '2px solid #ff6b9d',
    pointerEvents: 'none',
  },
  urgencyBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    fontSize: 11,
    fontWeight: 800,
    background: 'linear-gradient(135deg, #ff6b9d, #e8476e)',
    color: '#fff',
    padding: '4px 8px',
    borderRadius: 6,
    zIndex: 10,
  },
  content: {
    marginTop: 8,
  },
  offerTitle: {
    fontSize: 16,
    fontWeight: 800,
    color: '#e8ff47',
    marginBottom: 6,
    lineHeight: 1.2,
  },
  offerDesc: {
    fontSize: 12,
    color: '#d0d0e8',
    marginBottom: 12,
    lineHeight: 1.3,
  },
  codeSection: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(232, 255, 71, 0.1)',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    border: '1px solid rgba(232, 255, 71, 0.2)',
  },
  codeLabel: {
    fontSize: 11,
    color: '#5050a0',
    fontWeight: 700,
  },
  code: {
    flex: 1,
    fontSize: 13,
    fontWeight: 800,
    color: '#e8ff47',
    fontFamily: 'monospace',
    background: 'transparent',
    border: 'none',
  },
  copyBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    background: 'rgba(232, 255, 71, 0.2)',
    border: '1px solid rgba(232, 255, 71, 0.4)',
    color: '#e8ff47',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: {
    display: 'flex',
    gap: 6,
    justifyContent: 'center',
    marginBottom: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: '50%',
    transition: 'all 0.2s ease',
  },
  closeBtn: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 24,
    height: 24,
    borderRadius: '50%',
    background: 'transparent',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdownBanner: {
    marginTop: 8,
    padding: 8,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: 700,
    color: '#e8ff47',
    letterSpacing: '0.05em',
  },
}
