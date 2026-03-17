// store/uiStore.js
import { create } from 'zustand'

export const useUIStore = create((set, get) => ({
  // Which product card is expanded/focused
  expandedProduct: null,
  dimmedProducts: [],
  highlightedProducts: [],

  // Offer/nudge state
  activeOffer: null,       // { productId, discount, expiresAt }
  showChatbot: false,
  chatbotMessage: '',

  // Layout mode
  layoutMode: 'normal',   // 'normal' | 'simplified' | 'comparison' | 'focus'

  // Heatmap visibility
  showHeatmap: false,

  // Agent decision log
  agentLog: [],

  // Active tool calls from agent
  activeTools: [],

  // ─── Actions dispatched by AI Agent ────────────────────────────────────────

  expandProduct: (productId) => set({
    expandedProduct: productId,
    dimmedProducts: [],
    layoutMode: 'focus',
  }),

  dimProducts: (ids) => set({ dimmedProducts: ids }),

  highlightProducts: (ids) => set({ highlightedProducts: ids }),

  showOffer: (productId, discount, durationSec = 300) => set({
    activeOffer: {
      productId,
      discount,
      expiresAt: Date.now() + durationSec * 1000,
    }
  }),

  clearOffer: () => set({ activeOffer: null }),

  setLayoutMode: (mode) => set({ layoutMode: mode }),

  showAssistant: (message) => set({ showChatbot: true, chatbotMessage: message }),

  hideAssistant: () => set({ showChatbot: false, chatbotMessage: '' }),

  toggleHeatmap: () => set((s) => ({ showHeatmap: !s.showHeatmap })),

  // ─── Agent Log ─────────────────────────────────────────────────────────────

  appendLog: (entry) => set((s) => ({
    agentLog: [...s.agentLog.slice(-99), { ...entry, timestamp: Date.now() }]
  })),

  setActiveTools: (tools) => set({ activeTools: tools }),

  // ─── Reset UI ──────────────────────────────────────────────────────────────

  resetUI: () => set({
    expandedProduct: null,
    dimmedProducts: [],
    highlightedProducts: [],
    activeOffer: null,
    showChatbot: false,
    layoutMode: 'normal',
    activeTools: [],
  }),
}))
