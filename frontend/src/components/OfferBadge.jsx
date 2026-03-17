// components/OfferBadge.jsx
// Dynamic color-coded offer badge with discount tier animations

import { motion } from 'framer-motion'

/**
 * Color mapping based on discount tier:
 * 10% discount: Cool colors (blue/cyan) - subtle pulse
 * 15% discount: Warm colors (orange/yellow) - medium-speed wave
 * 20%+ discount: Vivid colors (red/magenta) - fast pulse + glow
 */

export function OfferBadge({ discount = 15, isFocused = false }) {
  // Determine colors and animations based on discount
  const getColorScheme = (discount) => {
    if (discount < 12) {
      return {
        colors: ['#0ea5e9', '#06b6d4', '#0891b2'],  // Blue/Cyan
        glowColor: 'rgba(14, 165, 233, 0.5)',
        intensity: 'subtle',
      }
    } else if (discount < 18) {
      return {
        colors: ['#f97316', '#fb923c', '#fdba74'],  // Orange/Yellow
        glowColor: 'rgba(249, 115, 22, 0.5)',
        intensity: 'medium',
      }
    } else {
      return {
        colors: ['#ef4444', '#f87171', '#fca5a5'],  // Red/Magenta mix
        glowColor: 'rgba(239, 68, 68, 0.7)',
        intensity: 'vivid',
      }
    }
  }

  const scheme = getColorScheme(discount)
  const baseGradient = `linear-gradient(135deg, ${scheme.colors[0]} 0%, ${scheme.colors[1]} 50%, ${scheme.colors[2]} 100%)`

  // Animation variants based on intensity
  const pulseVariants = {
    subtle: {
      scale: [1, 1.05, 1],
      opacity: [0.9, 1, 0.9],
    },
    medium: {
      scale: [1, 1.08, 1],
      opacity: [0.85, 1, 0.85],
      x: [0, 2, -2, 0],
    },
    vivid: {
      scale: [1, 1.12, 1],
      opacity: [0.8, 1, 0.8],
      x: [0, 3, -3, 0],
      boxShadow: [
        `0 0 10px ${scheme.glowColor}`,
        `0 0 30px ${scheme.glowColor}`,
        `0 0 10px ${scheme.glowColor}`,
      ],
    },
  }

  return (
    <motion.div
      style={{
        position: 'absolute',
        top: 12,
        right: 12,
        background: baseGradient,
        color: '#fff',
        padding: '8px 14px',
        borderRadius: 8,
        fontSize: 12,
        fontWeight: 800,
        zIndex: 9,
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        boxShadow: isFocused ? `0 0 20px ${scheme.glowColor}` : 'none',
      }}
      animate={isFocused ? 'active' : 'inactive'}
      variants={{
        active: pulseVariants[scheme.intensity],
        inactive: {
          scale: 1,
          opacity: 0.9,
        },
      }}
      transition={{
        duration: scheme.intensity === 'subtle' ? 2 : scheme.intensity === 'medium' ? 1.5 : 1,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <span>✨</span>
      <span>{discount}% OFF</span>
    </motion.div>
  )
}

/**
 * Premium offer banner with more intense effects
 */
export function PremiumOfferBadge({ discount = 20, savings = 2000 }) {
  return (
    <motion.div
      style={{
        position: 'absolute',
        bottom: 12,
        left: 12,
        right: 12,
        background: 'linear-gradient(135deg, #ef4444 0%, #f87171 50%, #fb7185 100%)',
        color: '#fff',
        padding: '12px 14px',
        borderRadius: 8,
        fontSize: 13,
        fontWeight: 800,
        textAlign: 'center',
        zIndex: 8,
      }}
      animate={{
        scale: [1, 1.02, 1],
        boxShadow: [
          '0 0 20px rgba(239, 68, 68, 0.4)',
          '0 0 40px rgba(239, 68, 68, 0.7)',
          '0 0 20px rgba(239, 68, 68, 0.4)',
        ],
      }}
      transition={{
        duration: 1.5,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    >
      <div style={{ fontSize: 14, marginBottom: 4 }}>🎉 MEGA DEAL 🎉</div>
      <div>Save ₹{savings.toLocaleString()}</div>
    </motion.div>
  )
}

/**
 * Animated savings indicator
 */
export function SavingsIndicator({ discount = 15, originalPrice = 10000 }) {
  const savings = Math.round(originalPrice * (discount / 100))

  return (
    <motion.div
      style={{
        display: 'inline-block',
        padding: '6px 10px',
        background: 'rgba(34, 197, 94, 0.1)',
        border: '1px solid #22c55e',
        borderRadius: 6,
        fontSize: 11,
        fontWeight: 700,
        color: '#22c55e',
      }}
      animate={{
        scale: [1, 1.05, 1],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
      }}
    >
      Save ₹{savings.toLocaleString()}
    </motion.div>
  )
}
