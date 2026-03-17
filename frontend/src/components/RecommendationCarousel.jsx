// components/RecommendationCarousel.jsx
// Personalized product recommendations based on gaze patterns

import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { useEyeTracking } from '../context/EyeTrackingContext'

const PRODUCT_CATALOG = {
  p1: { name: 'Air Glide X9', category: 'Footwear', emoji: '👟', price: 4299, color: '#ff6b6b' },
  p2: { name: 'SoundPro 360', category: 'Audio', emoji: '🎧', price: 7499, color: '#4ecdc4' },
  p3: { name: 'ChronoFit Smart', category: 'Wearables', emoji: '⌚', price: 12999, color: '#ffe66d' },
  p4: { name: 'FlexTab Lite', category: 'Tablets', emoji: '📱', price: 18499, color: '#95e1d3' },
}

export function RecommendationCarousel() {
  const { recommendations, gazePattern } = useEyeTracking()
  const [activeIndex, setActiveIndex] = useState(0)
  const [autoRotate, setAutoRotate] = useState(true)

  const products = recommendations?.products || []

  // Auto-rotate through recommendations
  useEffect(() => {
    if (!autoRotate || products.length === 0) return

    const interval = setInterval(() => {
      setActiveIndex(prev => (prev + 1) % products.length)
    }, 4000)

    return () => clearInterval(interval)
  }, [autoRotate, products.length])

  if (products.length === 0) return null

  return (
    <motion.div
      style={styles.container}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      onMouseEnter={() => setAutoRotate(false)}
      onMouseLeave={() => setAutoRotate(true)}
    >
      {/* Header */}
      <div style={styles.header}>
        <motion.h3
          style={styles.title}
          animate={{ opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          🎯 Recommended for You
        </motion.h3>
        <div style={styles.dotsNav}>
          {products.map((_, idx) => (
            <motion.button
              key={idx}
              style={{
                ...styles.dot,
                background: activeIndex === idx ? '#e8ff47' : 'rgba(232, 255, 71, 0.2)',
              }}
              onClick={() => {
                setActiveIndex(idx)
                setAutoRotate(false)
              }}
              animate={{
                scale: activeIndex === idx ? 1.2 : 1,
              }}
            />
          ))}
        </div>
      </div>

      {/* Carousel */}
      <div style={styles.carouselContainer}>
        <AnimatePresence mode="wait">
          {products.map((productId, idx) => (
            idx === activeIndex && (
              <RecommendedProductCard
                key={productId}
                productId={productId}
                reason={recommendations?.reasons?.[productId]}
              />
            )
          ))}
        </AnimatePresence>
      </div>

      {/* Navigation buttons */}
      {products.length > 1 && (
        <div style={styles.navButtons}>
          <motion.button
            style={styles.navBtn}
            onClick={() => setActiveIndex(prev => (prev - 1 + products.length) % products.length)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            ← Prev
          </motion.button>
          <motion.button
            style={styles.navBtn}
            onClick={() => setActiveIndex(prev => (prev + 1) % products.length)}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            Next →
          </motion.button>
        </div>
      )}

      {/* Matching interests */}
      {gazePattern?.category_preference && (
        <div style={styles.interests}>
          <div style={styles.interestsTitle}>Based on your interests in:</div>
          <div style={styles.interestsList}>
            {Object.entries(gazePattern.category_preference)
              .filter(([_, score]) => score > 0)
              .sort(([_, a], [__, b]) => b - a)
              .slice(0, 2)
              .map(([category, _]) => (
                <motion.span
                  key={category}
                  style={styles.interestTag}
                  whileHover={{ scale: 1.05 }}
                >
                  {category}
                </motion.span>
              ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

function RecommendedProductCard({ productId, reason }) {
  const product = PRODUCT_CATALOG[productId]
  if (!product) return null

  return (
    <motion.div
      style={{
        ...styles.card,
        borderColor: product.color,
      }}
      initial={{ opacity: 0, x: 100, scale: 0.9 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: -100, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Product emoji background */}
      <motion.div
        style={{
          ...styles.emojiBackground,
          background: `linear-gradient(135deg, ${product.color}44, ${product.color}22)`,
        }}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 3, repeat: Infinity }}
      >
        <motion.div
          style={styles.emoji}
          animate={{ rotate: [0, 10, -10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {product.emoji}
        </motion.div>
      </motion.div>

      {/* Product info */}
      <div style={styles.info}>
        <motion.div style={styles.category}>
          {product.category}
        </motion.div>
        <motion.div
          style={styles.name}
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          {product.name}
        </motion.div>

        {/* Recommendation reason */}
        {reason && (
          <motion.div
            style={styles.reason}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            💡 {reason}
          </motion.div>
        )}

        {/* Price */}
        <motion.div
          style={styles.price}
          animate={{ color: [product.color, `${product.color}dd`] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          ₹{product.price.toLocaleString()}
        </motion.div>
      </div>

      {/* CTA */}
      <motion.button
        style={styles.ctaBtn}
        whileHover={{
          scale: 1.05,
          boxShadow: `0 0 20px ${product.color}66`,
        }}
        whileTap={{ scale: 0.95 }}
      >
        View Details
      </motion.button>

      {/* Glow effect */}
      <motion.div
        style={{
          ...styles.glow,
          background: product.color,
        }}
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2, repeat: Infinity }}
      />
    </motion.div>
  )
}

const styles = {
  container: {
    background: 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
    borderRadius: 14,
    border: '1px solid rgba(232, 255, 71, 0.1)',
    padding: 16,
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
    margin: 0,
    color: '#e8ff47',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  dotsNav: {
    display: 'flex',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    border: 'none',
    cursor: 'pointer',
    background: 'rgba(232, 255, 71, 0.2)',
    transition: 'all 0.3s',
  },
  carouselContainer: {
    position: 'relative',
    height: 240,
    marginBottom: 12,
  },
  card: {
    position: 'absolute',
    inset: 0,
    borderRadius: 12,
    border: '2px solid',
    padding: 14,
    display: 'flex',
    flexDirection: 'column',
    background: 'rgba(19, 19, 28, 0.8)',
    backdropFilter: 'blur(10px)',
    overflow: 'hidden',
  },
  emojiBackground: {
    width: '100%',
    height: 80,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emoji: {
    fontSize: 32,
  },
  info: {
    flex: 1,
  },
  category: {
    fontSize: 9,
    color: '#5050a0',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: 2,
  },
  name: {
    fontSize: 14,
    fontWeight: 700,
    color: '#f0f0f8',
    marginBottom: 6,
  },
  reason: {
    fontSize: 10,
    color: '#22c55e',
    fontWeight: 500,
    marginBottom: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: 800,
    marginBottom: 8,
  },
  ctaBtn: {
    padding: '8px 12px',
    borderRadius: 8,
    border: 'none',
    background: 'rgba(232, 255, 71, 0.2)',
    color: '#e8ff47',
    fontWeight: 700,
    fontSize: 11,
    cursor: 'pointer',
    transition: 'all 0.3s',
  },
  glow: {
    position: 'absolute',
    inset: 0,
    borderRadius: 12,
    filter: 'blur(15px)',
    zIndex: -1,
  },
  navButtons: {
    display: 'flex',
    gap: 8,
    marginBottom: 12,
  },
  navBtn: {
    flex: 1,
    padding: '8px 12px',
    borderRadius: 8,
    border: '1px solid rgba(232, 255, 71, 0.2)',
    background: 'rgba(232, 255, 71, 0.05)',
    color: '#e8ff47',
    fontWeight: 700,
    fontSize: 11,
    cursor: 'pointer',
  },
  interests: {
    padding: '10px 12px',
    background: 'rgba(34, 197, 94, 0.1)',
    borderRadius: 8,
    borderLeft: '3px solid #22c55e',
  },
  interestsTitle: {
    fontSize: 10,
    color: '#5050a0',
    fontWeight: 700,
    marginBottom: 6,
  },
  interestsList: {
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  },
  interestTag: {
    padding: '4px 8px',
    background: 'rgba(34, 197, 94, 0.2)',
    borderRadius: 6,
    fontSize: 10,
    color: '#22c55e',
    fontWeight: 600,
    whiteSpace: 'nowrap',
  },
}
