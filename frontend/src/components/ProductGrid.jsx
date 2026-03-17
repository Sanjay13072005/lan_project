// components/ProductGrid.jsx
// Dynamic UI Transformation based on Eye Attention
// 5s sustained focus → Modal popup with reviews
// 9s sustained focus → Offer/discount popup
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useUIStore } from '../store/uiStore'
import { useGazeStore } from '../store/gazeStore'
import { registerZone } from '../utils/zoneMapper'
import { FocusedProductModal } from './FocusedProductModal'
import { OfferPopup } from './OfferPopup'

const PRODUCTS = [
  {
    id: 'p1',
    name: 'Air Glide X9',
    price: 4299,
    emoji: '👟',
    category: 'Footwear',
    rating: 4.8,
    reviews: 2341,
    stock: 3,
    discount: 18,
    reviews_data: [
      '⭐⭐⭐⭐⭐ Best running shoes ever! Changed my daily runs.',
      '⭐⭐⭐⭐⭐ Super comfortable for all-day wear',
      '⭐⭐⭐⭐ Worth every penny, amazing quality',
    ],
  },
  {
    id: 'p2',
    name: 'SoundPro 360',
    price: 7499,
    emoji: '🎧',
    category: 'Audio',
    rating: 4.6,
    reviews: 1820,
    stock: 12,
    discount: 15,
    reviews_data: [
      '⭐⭐⭐⭐⭐ Crystal clear sound! Studio quality',
      '⭐⭐⭐⭐⭐ Best headphones I ever owned',
      '⭐⭐⭐⭐ Great quality and durability',
    ],
  },
  {
    id: 'p3',
    name: 'ChronoFit Smart',
    price: 12999,
    emoji: '⌚',
    category: 'Wearables',
    rating: 4.4,
    reviews: 987,
    stock: 8,
    discount: 20,
    reviews_data: [
      '⭐⭐⭐⭐⭐ Love the features and design!',
      '⭐⭐⭐⭐⭐ Perfect fit on my wrist',
      '⭐⭐⭐⭐ Excellent value for money',
    ],
  },
  {
    id: 'p4',
    name: 'FlexTab Lite',
    price: 18499,
    emoji: '📱',
    category: 'Tablets',
    rating: 4.2,
    reviews: 562,
    stock: 20,
    discount: 12,
    reviews_data: [
      '⭐⭐⭐⭐⭐ Amazing display and performance',
      '⭐⭐⭐⭐⭐ Fast processor for everything',
      '⭐⭐⭐⭐ Great build quality and design',
    ],
  },
]

export function ProductGrid() {
  // UI State
  const focusedProductId = useUIStore(s => s.focusedProductId)
  const focusDuration = useUIStore(s => s.focusDuration)
  const showDetailModal = useUIStore(s => s.showDetailModal)
  const showOfferPopup = useUIStore(s => s.showOfferPopup)
  const setFocusedProduct = useUIStore(s => s.setFocusedProduct)
  const updateFocusDuration = useUIStore(s => s.updateFocusDuration)
  const dimmedProducts = useUIStore(s => s.dimmedProducts)

  // Gaze State
  const activeZone = useGazeStore(s => s.activeZone)
  const attentionState = useGazeStore(s => s.attentionState)
  const stateConfidence = useGazeStore(s => s.stateConfidence)

  // Local State
  const cardRefs = useRef({})
  const [showReviews, setShowReviews] = useState({})
  const focusStartTimeRef = useRef({})
  const focusIntervalRef = useRef(null)

  // Register zones for gaze tracking
  useEffect(() => {
    PRODUCTS.forEach(p => {
      registerZone(p.id, cardRefs.current[p.id])
    })
  }, [])

  // Monitor focus duration and trigger modals
  useEffect(() => {
    if (attentionState === 'FOCUSED' && activeZone) {
      // Start tracking focus for this product
      if (!focusStartTimeRef.current[activeZone]) {
        focusStartTimeRef.current[activeZone] = Date.now()
        setFocusedProduct(activeZone)
      }

      // Clear existing interval
      if (focusIntervalRef.current) {
        clearInterval(focusIntervalRef.current)
      }

      // Update focus duration every 100ms
      focusIntervalRef.current = setInterval(() => {
        if (focusStartTimeRef.current[activeZone]) {
          const elapsed = Date.now() - focusStartTimeRef.current[activeZone]
          updateFocusDuration(elapsed)

          // Show reviews at 5 seconds
          if (elapsed >= 5000 && !showReviews[activeZone]) {
            setShowReviews(prev => ({ ...prev, [activeZone]: true }))
          }
        }
      }, 100)
    } else {
      // Lost focus
      if (focusIntervalRef.current) {
        clearInterval(focusIntervalRef.current)
        focusIntervalRef.current = null
      }
      if (focusStartTimeRef.current[activeZone]) {
        delete focusStartTimeRef.current[activeZone]
      }
      if (focusedProductId && activeZone !== focusedProductId) {
        setFocusedProduct(null)
      }
    }

    return () => {
      if (focusIntervalRef.current) {
        clearInterval(focusIntervalRef.current)
      }
    }
  }, [attentionState, activeZone, focusedProductId, showReviews, setFocusedProduct, updateFocusDuration])

  const isHighFocus = attentionState === 'FOCUSED' && stateConfidence > 0.85

  return (
    <>
      <div
        style={{
          ...styles.container,
          background: isHighFocus
            ? 'linear-gradient(135deg, #0f0f1e 0%, #1a0f2e 50%, #0f1a2e 100%)'
            : 'transparent',
          transition: 'all 0.5s ease',
        }}
      >
        <motion.div style={styles.grid}>
          {PRODUCTS.map(product => {
            const isGazedAt = activeZone === product.id
            const isFocused = isGazedAt && attentionState === 'FOCUSED'
            const hasReviews = showReviews[product.id]
            const discountedPrice = Math.round(
              product.price * (1 - product.discount / 100)
            )

            return (
              <motion.div
                key={product.id}
                ref={el => (cardRefs.current[product.id] = el)}
                data-product-id={product.id}
                layout
                initial={{ opacity: 0, scale: 0.8, y: 30 }}
                animate={{
                  opacity: dimmedProducts.includes(product.id) ? 0.2 : 1,
                  scale: isFocused ? 1.15 : isGazedAt ? 1.06 : 1,
                  y: 0,
                  zIndex: isFocused ? 100 : isGazedAt ? 50 : 0,
                }}
                transition={{ type: 'spring', stiffness: 200, damping: 20 }}
                style={{
                  ...styles.card,
                  boxShadow: isFocused
                    ? `0 0 40px ${stateColor(attentionState)}88, inset 0 0 20px ${stateColor(attentionState)}22`
                    : isGazedAt
                    ? `0 0 20px ${stateColor(attentionState)}44`
                    : '0 4px 12px rgba(0,0,0,0.4)',
                  border: isFocused
                    ? `3px solid ${stateColor(attentionState)}`
                    : isGazedAt
                    ? `2px solid ${stateColor(attentionState)}66`
                    : '1px solid rgba(255,255,255,0.05)',
                  background: isFocused
                    ? 'linear-gradient(135deg, #1e1e3f 0%, #2a1a4a 100%)'
                    : isGazedAt
                    ? 'rgba(30,30,63,0.9)'
                    : 'rgba(19,19,28,0.8)',
                }}
              >
                {/* Gaze glow */}
                {isGazedAt && (
                  <motion.div
                    style={{
                      ...styles.glowRing,
                      borderColor: stateColor(attentionState),
                    }}
                    animate={{
                      boxShadow: [
                        `0 0 10px ${stateColor(attentionState)}44`,
                        `0 0 30px ${stateColor(attentionState)}88`,
                      ],
                    }}
                    transition={{ repeat: Infinity, duration: 1.2 }}
                  />
                )}

                {/* Hot badge */}
                {isFocused && (
                  <motion.div
                    style={styles.hotBadge}
                    animate={{ rotate: [0, 5, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                  >
                    🔥 HOT
                  </motion.div>
                )}

                {/* Discount */}
                <motion.div
                  style={{
                    ...styles.discountBanner,
                    background: 'linear-gradient(135deg, #ff6b9d 0%, #e8476e 100%)',
                    scale: isFocused ? 1.1 : 1,
                  }}
                >
                  {product.discount}% OFF
                </motion.div>

                {/* Emoji */}
                <motion.div
                  style={{
                    ...styles.productEmoji,
                    background: emojiBackground(product.id),
                  }}
                  animate={
                    isFocused
                      ? { scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }
                      : {}
                  }
                  transition={{
                    repeat: isFocused ? Infinity : 0,
                    duration: 1.5,
                  }}
                >
                  {product.emoji}
                </motion.div>

                {/* Product Info */}
                <div style={styles.productInfo}>
                  <div style={styles.category}>{product.category}</div>
                  <motion.div
                    style={styles.productName}
                    animate={isFocused ? { scale: 1.08 } : { scale: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    {product.name}
                  </motion.div>

                  <div style={styles.priceRow}>
                    <motion.span
                      style={styles.price}
                      animate={
                        isFocused ? { scale: 1.15, color: '#22c55e' } : {}
                      }
                      transition={{ duration: 0.3 }}
                    >
                      ₹{discountedPrice.toLocaleString()}
                    </motion.span>
                    <span style={styles.originalPrice}>
                      ₹{product.price.toLocaleString()}
                    </span>
                  </div>

                  <div style={styles.ratingRow}>
                    <span style={styles.stars}>★ {product.rating}</span>
                    <span style={styles.reviewCount}>
                      ({product.reviews})
                    </span>
                  </div>

                  {product.stock < 5 && (
                    <motion.div
                      style={styles.stockAlert}
                      animate={{ scale: [1, 1.05, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                    >
                      ⚡ Only {product.stock} left!
                    </motion.div>
                  )}
                </div>

                {/* Reviews */}
                <AnimatePresence>
                  {hasReviews && (
                    <motion.div
                      style={styles.reviewsSection}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4 }}
                    >
                      <div style={styles.reviewsTitle}>📝 Reviews</div>
                      {product.reviews_data.map((review, idx) => (
                        <motion.div
                          key={idx}
                          style={styles.reviewItem}
                          initial={{ x: -20, opacity: 0 }}
                          animate={{ x: 0, opacity: 1 }}
                          transition={{ delay: idx * 0.1 }}
                        >
                          {review}
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Features when focused */}
                <AnimatePresence>
                  {isFocused && (
                    <motion.div
                      style={styles.suggestionsSection}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ delay: 0.2 }}
                    >
                      <div style={styles.suggestionBadge}>
                        💡 Best for You
                      </div>
                      <div style={styles.featureList}>
                        <div>✓ Free Shipping</div>
                        <div>✓ 30-day Returns</div>
                        <div>✓ 2-year Warranty</div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* CTA Buttons */}
                <AnimatePresence>
                  {isFocused && (
                    <motion.div
                      style={styles.ctaSection}
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 20, opacity: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <motion.button
                        style={styles.buyBtn}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        🛒 Buy Now
                      </motion.button>
                      <motion.button
                        style={styles.addCartBtn}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        ❤️ Wishlist
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </motion.div>
      </div>

      {/* Dynamic Modals Triggered by Eye Attention */}
      <AnimatePresence>
        {showDetailModal && focusedProductId && (
          <FocusedProductModal
            productId={focusedProductId}
            focusDuration={focusDuration}
            onClose={() => {}}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showOfferPopup && focusedProductId && (
          <OfferPopup
            productId={focusedProductId}
            show={showOfferPopup}
            focusDuration={focusDuration}
            onDismiss={() => {}}
          />
        )}
      </AnimatePresence>
    </>
  )
}

function stateColor(state) {
  const map = {
    FOCUSED: '#22c55e',
    INTERESTED: '#3b82f6',
    CONFUSED: '#f59e0b',
    DISTRACTED: '#ef4444',
  }
  return map[state] || '#ffffff'
}

function emojiBackground(productId) {
  const map = {
    p1: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
    p2: 'linear-gradient(135deg, #4ecdc4 0%, #44a89a 100%)',
    p3: 'linear-gradient(135deg, #ffe66d 0%, #ffc93c 100%)',
    p4: 'linear-gradient(135deg, #95e1d3 0%, #66d9d1 100%)',
  }
  return map[productId]
}

const styles = {
  container: {
    padding: '20px',
    width: '100%',
    minHeight: '100vh',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 16,
    width: '100%',
  },
  card: {
    position: 'relative',
    borderRadius: 14,
    padding: 16,
    cursor: 'pointer',
    overflow: 'hidden',
    transition: 'all 0.3s ease',
  },
  glowRing: {
    position: 'absolute',
    inset: -1,
    borderRadius: 14,
    border: '2px solid',
    pointerEvents: 'none',
  },
  hotBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    background: 'linear-gradient(135deg, #ff6b9d, #e8476e)',
    color: '#fff',
    padding: '6px 12px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 800,
    zIndex: 10,
  },
  discountBanner: {
    position: 'absolute',
    top: 40,
    right: 12,
    color: '#fff',
    padding: '8px 14px',
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 800,
    zIndex: 9,
  },
  productEmoji: {
    width: '100%',
    height: 80,
    borderRadius: 10,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 36,
    marginBottom: 12,
  },
  productInfo: { width: '100%' },
  category: {
    fontSize: 10,
    color: '#5050a0',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  productName: {
    fontSize: 14,
    fontWeight: 700,
    color: '#f0f0f8',
    marginBottom: 4,
  },
  priceRow: { display: 'flex', alignItems: 'baseline', gap: 8 },
  price: { fontSize: 18, fontWeight: 800, color: '#e8ff47' },
  originalPrice: {
    fontSize: 12,
    color: '#5050a0',
    textDecoration: 'line-through',
  },
  ratingRow: { display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 },
  stars: { fontSize: 12, color: '#f59e0b', fontWeight: 700 },
  reviewCount: { fontSize: 11, color: '#5050a0' },
  stockAlert: {
    fontSize: 11,
    color: '#ef4444',
    fontWeight: 700,
    marginTop: 6,
    padding: '6px 10px',
    background: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 6,
  },
  reviewsSection: {
    marginTop: 12,
    padding: '12px 0',
    borderTop: '1px solid rgba(255,255,255,0.1)',
    maxHeight: 200,
    overflowY: 'auto',
  },
  reviewsTitle: {
    fontSize: 12,
    fontWeight: 700,
    color: '#e8ff47',
    marginBottom: 8,
  },
  reviewItem: {
    fontSize: 11,
    color: '#d0d0e8',
    lineHeight: 1.4,
    marginBottom: 8,
    padding: '8px 0',
    borderBottom: '1px solid rgba(255,255,255,0.05)',
  },
  suggestionsSection: {
    marginTop: 12,
    padding: '10px 12px',
    background: 'rgba(34, 197, 94, 0.1)',
    borderRadius: 8,
    borderLeft: '3px solid #22c55e',
  },
  suggestionBadge: {
    fontSize: 12,
    fontWeight: 700,
    color: '#22c55e',
    marginBottom: 6,
  },
  featureList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    fontSize: 11,
    color: '#d0d0e8',
  },
  ctaSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
  },
  buyBtn: {
    fontFamily: "'Syne', sans-serif",
    width: '100%',
    padding: '10px',
    borderRadius: 8,
    background: '#e8ff47',
    color: '#0b0b10',
    border: 'none',
    fontWeight: 800,
    fontSize: 13,
    cursor: 'pointer',
  },
  addCartBtn: {
    fontFamily: "'Syne', sans-serif",
    width: '100%',
    padding: '10px',
    borderRadius: 8,
    background: 'rgba(232, 255, 71, 0.2)',
    color: '#e8ff47',
    border: '2px solid #e8ff47',
    fontWeight: 700,
    fontSize: 12,
    cursor: 'pointer',
  },
}
