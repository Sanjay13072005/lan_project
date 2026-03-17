// hooks/useWebSocket.js
// Manages WebSocket connection to FastAPI backend agent

import { useEffect, useRef, useCallback } from 'react'
import { useUIStore } from '../store/uiStore'

const WS_URL = `ws://localhost:8000/ws/gaze`
const RECONNECT_DELAY_MS = 2000
const SEND_THROTTLE_MS   = 100   // max 10 gaze updates/sec to backend

export function useWebSocket() {
  const wsRef         = useRef(null)
  const reconnectRef  = useRef(null)
  const lastSentRef   = useRef(0)

  const appendLog    = useUIStore(s => s.appendLog)
  const expandProduct = useUIStore(s => s.expandProduct)
  const dimProducts  = useUIStore(s => s.dimProducts)
  const showOffer    = useUIStore(s => s.showOffer)
  const setLayoutMode = useUIStore(s => s.setLayoutMode)
  const showAssistant = useUIStore(s => s.showAssistant)
  const setActiveTools = useUIStore(s => s.setActiveTools)
  const resetUI      = useUIStore(s => s.resetUI)

  // ─── Handle incoming agent messages ───────────────────────────────────────
  const handleMessage = useCallback((event) => {
    let msg
    try { msg = JSON.parse(event.data) }
    catch { return }

    // Log every message
    appendLog({ type: msg.type, content: msg })

    switch (msg.type) {
      // Agent decided an action
      case 'agent_action':
        dispatchUIAction(msg.action, {
          expandProduct, dimProducts, showOffer,
          setLayoutMode, showAssistant, setActiveTools, resetUI,
        })
        break

      // Agent is mid-reasoning (streaming thoughts)
      case 'agent_thinking':
        appendLog({ type: 'thinking', text: msg.text })
        break

      // Tool call started
      case 'tool_call':
        appendLog({ type: 'tool', text: `${msg.tool}(${JSON.stringify(msg.args)})` })
        setActiveTools(msg.active_tools || [])
        break

      // Pipeline step update
      case 'pipeline_step':
        appendLog({ type: 'step', step: msg.step, status: msg.status })
        break

      default:
        break
    }
  }, [appendLog, expandProduct, dimProducts, showOffer, setLayoutMode, showAssistant, setActiveTools, resetUI])

  // ─── Connect ──────────────────────────────────────────────────────────────
  const connect = useCallback(() => {
    wsRef.current = new WebSocket(WS_URL)

    wsRef.current.onopen = () => {
      appendLog({ type: 'system', text: 'agent connected' })
      clearTimeout(reconnectRef.current)
    }

    wsRef.current.onmessage = handleMessage

    wsRef.current.onclose = () => {
      appendLog({ type: 'system', text: 'agent disconnected · reconnecting...' })
      reconnectRef.current = setTimeout(connect, RECONNECT_DELAY_MS)
    }

    wsRef.current.onerror = (e) => {
      appendLog({ type: 'error', text: 'ws error' })
    }
  }, [handleMessage, appendLog])

  useEffect(() => {
    connect()
    return () => {
      clearTimeout(reconnectRef.current)
      wsRef.current?.close()
    }
  }, [connect])

  // ─── Send gaze event (throttled) ─────────────────────────────────────────
  const sendGazeEvent = useCallback((payload) => {
    const now = Date.now()
    if (now - lastSentRef.current < SEND_THROTTLE_MS) return
    if (wsRef.current?.readyState !== WebSocket.OPEN) return

    lastSentRef.current = now
    wsRef.current.send(JSON.stringify({ type: 'gaze_event', ...payload }))
  }, [])

  return { sendGazeEvent }
}

// ─── Dispatch UI actions from agent ──────────────────────────────────────────
function dispatchUIAction(action, dispatchers) {
  const { expandProduct, dimProducts, showOffer, setLayoutMode, showAssistant, setActiveTools, resetUI } = dispatchers

  switch (action.tool) {
    case 'expand_product_card':
      expandProduct(action.args.product_id)
      if (action.args.dim_others) {
        dimProducts(action.args.dim_others)
      }
      break

    case 'show_limited_offer':
      showOffer(action.args.product_id, action.args.discount, action.args.duration_sec)
      break

    case 'simplify_layout':
      setLayoutMode('simplified')
      break

    case 'show_comparison':
      setLayoutMode('comparison')
      break

    case 'trigger_chatbot':
      showAssistant(action.args.message)
      break

    case 'reset_ui':
      resetUI()
      break

    default:
      break
  }
}
