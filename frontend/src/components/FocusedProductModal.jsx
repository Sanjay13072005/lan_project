// components/FocusedProductModal.jsx
// Progressive detail view that appears during sustained focus
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGazeStore } from '../store/gazeStore'

const PRODUCTS = [
  { id: 'p1', name: 'Air Glide X9', price: 4299, emoji: '👟', category: 'Footwear', rating: 4.8, reviews: 2341, stock: 3, discount: 18, reviews_data: ['⭐⭐⭐⭐⭐ "Best running shoes ever! Changed my daily runs."', '⭐⭐⭐⭐⭐ "Super comfortable for all-day wear"', '⭐⭐⭐⭐ "Worth every penny, amazing quality"', '⭐⭐⭐⭐⭐ "Perfect fit, arrived super fast"', '⭐⭐⭐⭐ "Highly recommended for athletes"'] },
  { id: 'p2', name: 'SoundPro 360', price: 7499, emoji: '🎧', category: 'Audio', rating: 4.6, reviews: 1820, stock: 12, discount: 15, reviews_data: ['⭐⭐⭐⭐⭐ "Crystal clear sound! Studio quality"', '⭐⭐⭐⭐⭐ "Best headphones I ever owned"', '⭐⭐⭐⭐ "Great quality and durability"', '⭐⭐⭐⭐⭐ "Noise cancellation is incredible"', '⭐⭐⭐⭐ "Worth the investment for music lovers"'] },
  { id: 'p3', name: 'ChronoFit Smart', price: 12999, emoji: '⌚', category: 'Wearables', rating: 4.4, reviews: 987, stock: 8, discount: 20, reviews_data: ['⭐⭐⭐⭐⭐ "Love the features and design!"', '⭐⭐⭐⭐⭐ "Perfect fit on my wrist"', '⭐⭐⭐⭐ "Excellent value for money"', '⭐⭐⭐⭐⭐ "Battery lasts forever"', '⭐⭐⭐⭐ "Great for fitness tracking"'] },
  { id: 'p4', name: 'FlexTab Lite', price: 18499, emoji: '📱', category: 'Tablets', rating: 4.2, reviews: 562, stock: 20, discount: 12, reviews_data: ['⭐⭐⭐⭐⭐ "Amazing display and performance"', '⭐⭐⭐⭐⭐ "Fast processor for everything"', '⭐⭐⭐⭐ "Great build quality and design"', '⭐⭐⭐⭐⭐ "Perfect for work and entertainment"', '⭐⭐⭐⭐ "Best tablet in this price range"'] },
]

export function FocusedProductModal({ productId, focusDuration, onClose }) {
  const activeZone = useGazeStore(s => s.activeZone)
  const attentionState = useGazeStore(s => s.attentionState)
  const [revealedReviews, setRevealedReviews] = useState(0)

  const product = PRODUCTS.find(p => p.id === productId)
  if (!product) return null

  const discountedPrice = Math.round(product.price * (1 - product.discount / 100))
  const savings = product.price - discountedPrice
  
  // Progressive reveal based on focus duration (in seconds)
  useEffect(() => {
    const reviewsToShow = Math.min(
      Math.floor(focusDuration / 2) + 1, // Show 1 at 0s, 2 at 2s, 3 at 4s, etc.
      product.reviews_data.length
    )
    setRevealedReviews(reviewsToShow)
  }, [focusDuration, product.reviews_data.length])

  // Auto-close if not focused anymore
  useEffect(() => {
    if (activeZone !== productId) {
      onClose()
    }
  }, [activeZone, productId, onClose])

  return (
    <AnimatePresence>
      <motion.div
        style={styles.overlay}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />

      <motion.div
        style={{
          ...styles.modal,
          background: focusDuration > 7 
            ? 'linear-gradient(135deg, #1e1e3f 0%, #2a1a4a 50%, #1a2e3f 100%)'
            : 'linear-gradient(135deg, #2a2a4a 0%, #3a2a5a 100%)',
        }}
        initial={{ scale: 0.5, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.5, opacity: 0, y: 50 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header with product */}
        <div style={styles.header}>
          <motion.div
            style={styles.productEmojiLarge}
            animate={attentionState === 'FOCUSED' ? { scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] } : {}}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            {product.emoji}
          </motion.div>
          <div style={styles.headerInfo}>
            <div style={styles.category}>{product.category}</div>
            <h1 style={styles.title}>{product.name}</h1>
            <div style={styles.rating}>
              ⭐ {product.rating} • {product.reviews.toLocaleString()} reviews
            </div>
          </div>
          <motion.button
            style={styles.closeBtn}
            whileHover={{ scale: 1.1, background: 'rgba(239, 68, 68, 0.2)' }}
            onClick={onClose}
          >
            ✕
          </motion.button>
        </div>

        {/* Price section */}
        <motion.div
          style={styles.priceSection}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div style={styles.priceRow}>
            <motion.span
              style={styles.currentPrice}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 2.5 }}
            >
              ₹{discountedPrice.toLocaleString()}
            </motion.span>
            <span style={styles.originalPriceStrike}>
              ₹{product.price.toLocaleString()}
            </span>
            <motion.span
              style={styles.discountBadge}
              animate={{ rotate: [-2, 2, -2] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              {product.discount}% OFF
            </motion.span>
          </div>
          <div style={styles.savings}>
            💰 Save ₹{savings.toLocaleString()}!
          </div>
        </motion.div>

        {/* Reviews section - Progressive reveal */}
        <motion.div
          style={styles.reviewsContainer}
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.4 }}
        >
          <h3 style={styles.reviewsTitle}>📝 What Customers Say</h3>
          <div style={styles.reviewsList}>
            <AnimatePresence>
              {product.reviews_data.slice(0, revealedReviews).map((review, idx) => (
                <motion.div
                  key={idx}
                  style={styles.reviewItem}
                  initial={{ x: -30, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -30, opacity: 0 }}
                  transition={{ delay: idx * 0.15, duration: 0.3 }}
                >
                  <div style={styles.reviewBullet}>▪</div>
                  <div style={styles.reviewText}>{review}</div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          {revealedReviews < product.reviews_data.length && (
            <div style={styles.reviewsHint}>
              👀 Keep looking to see more reviews...
            </div>
          )}
        </motion.div>

        {/* Key features */}
        <motion.div
          style={styles.featuresSection}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div style={styles.featureItem}>✓ Free Shipping Worldwide</div>
          <div style={styles.featureItem}>✓ 30-Day Easy Returns</div>
          <div style={styles.featureItem}>✓ 2-Year Warranty</div>
          {product.stock < 5 && (
            <motion.div
              style={styles.stockWarning}
              animate={{ scale: [1, 1.03, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            >
              ⚡ Only {product.stock} left in stock!
            </motion.div>
          )}
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          style={styles.buttonSection}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <motion.button
            style={styles.buyButton}
            whileHover={{ scale: 1.05, boxShadow: '0 0 20px rgba(232, 255, 71, 0.4)' }}
            whileTap={{ scale: 0.95 }}
          >
            🛒 BUY NOW
          </motion.button>
          <motion.button
            style={styles.wishlistButton}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            ❤️ Add to Wishlist
          </motion.button>
        </motion.div>

        {/* Focus duration indicator */}
        <motion.div style={styles.focusIndicator}>
          <div style={styles.focusBar}>
            <motion.div
              style={{
                ...styles.focusBarFill,
                width: `${Math.min((focusDuration / 15) * 100, 100)}%`,
              }}
              animate={{ opacity: [0.7, 1, 0.7] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
            />
          </div>
          <div style={styles.focusText}>
            {focusDuration < 5
              ? '👀 Focus to unlock...'
              : focusDuration < 10
              ? '✨ Amazing reviews!'
              : focusDuration < 15
              ? '🎁 Special offers available!'
              : '⭐ Premium recommendation!'}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    backdropFilter: 'blur(4px)',
    zIndex: 998,
  },
  modal: {
    position: 'fixed',
    bottom: '5%',
    left: '50%',
    transform: 'translateX(-50%)',
    width: 'min(90vw, 500px)',
    maxHeight: '85vh',
    overflowY: 'auto',
    borderRadius: 16,
    padding: 24,
    border: '2px solid rgba(232, 255, 71, 0.3)',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.6)',
    zIndex: 999,
  },
  header: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 16,
    marginBottom: 20,
    position: 'relative',
  },
  productEmojiLarge: {
    fontSize: 64,
    minWidth: 64,
    height: 64,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'rgba(232, 255, 71, 0.1)',
    borderRadius: 12,
    flex: 0,
  },
  headerInfo: {
    flex: 1,
  },
  category: {
    fontSize: 11,
    color: '#5050a0',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: 800,
    color: '#e8ff47',
    margin: '4px 0',
  },
  rating: {
    fontSize: 13,
    color: '#d0d0e8',
    marginTop: 4,
  },
  closeBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    width: 36,
    height: 36,
    borderRadius: '50%',
    background: 'transparent',
    border: '2px solid rgba(239, 68, 68, 0.3)',
    color: '#ef4444',
    fontSize: 18,
    fontWeight: 700,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  priceSection: {
    background: 'rgba(34, 197, 94, 0.1)',
    padding: 16,
    borderRadius: 12,
    borderLeft: '4px solid #22c55e',
    marginBottom: 20,
  },
  priceRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  currentPrice: {
    fontSize: 28,
    fontWeight: 800,
    color: '#22c55e',
  },
  originalPriceStrike: {
    fontSize: 14,
    color: '#5050a0',
    textDecoration: 'line-through',
  },
  discountBadge: {
    marginLeft: 'auto',
    background: 'linear-gradient(135deg, #ff6b9d, #e8476e)',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 800,
  },
  savings: {
    fontSize: 13,
    color: '#22c55e',
    fontWeight: 700,
  },
  reviewsContainer: {
    marginBottom: 20,
  },
  reviewsTitle: {
    fontSize: 14,
    fontWeight: 700,
    color: '#e8ff47',
    marginBottom: 12,
    margin: '0 0 12px 0',
  },
  reviewsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    marginBottom: 12,
  },
  reviewItem: {
    display: 'flex',
    gap: 10,
    padding: 10,
    background: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    borderLeft: '3px solid #3b82f6',
  },
  reviewBullet: {
    color: '#3b82f6',
    fontWeight: 700,
    fontSize: 12,
    minWidth: 12,
  },
  reviewText: {
    fontSize: 12,
    color: '#d0d0e8',
    lineHeight: 1.4,
  },
  reviewsHint: {
    fontSize: 11,
    color: '#5050a0',
    fontStyle: 'italic',
    textAlign: 'center',
    padding: '8px 0',
    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
  },
  featuresSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    background: 'rgba(251, 146, 60, 0.08)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  featureItem: {
    fontSize: 12,
    color: '#d0d0e8',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  stockWarning: {
    marginTop: 4,
    padding: 8,
    background: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 6,
    color: '#ef4444',
    fontSize: 12,
    fontWeight: 700,
    textAlign: 'center',
  },
  buttonSection: {
    display: 'flex',
    gap: 10,
    marginBottom: 16,
  },
  buyButton: {
    flex: 1,
    padding: '12px 16px',
    background: '#e8ff47',
    color: '#0b0b10',
    border: 'none',
    borderRadius: 10,
    fontWeight: 800,
    fontSize: 14,
    cursor: 'pointer',
    fontFamily: "'Syne', sans-serif",
  },
  wishlistButton: {
    flex: 1,
    padding: '12px 16px',
    background: 'transparent',
    color: '#e8ff47',
    border: '2px solid #e8ff47',
    borderRadius: 10,
    fontWeight: 700,
    fontSize: 14,
    cursor: 'pointer',
    fontFamily: "'Syne', sans-serif",
  },
  focusIndicator: {
    marginTop: 16,
    paddingTop: 16,
    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
  },
  focusBar: {
    width: '100%',
    height: 4,
    background: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
  },
  focusBarFill: {
    height: '100%',
    background: 'linear-gradient(90deg, #3b82f6, #e8ff47)',
    borderRadius: 2,
  },
  focusText: {
    fontSize: 11,
    color: '#5050a0',
    textAlign: 'center',
    fontWeight: 600,
  },
}
