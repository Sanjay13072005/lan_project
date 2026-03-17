// components/HeatmapCanvas.jsx
import { useRef, useEffect } from 'react'
import { useGazeStore } from '../store/gazeStore'

const DECAY = 0.995   // how fast old heat fades
const RADIUS = 40     // heat circle radius px

export function HeatmapCanvas({ width = 600, height = 400 }) {
  const canvasRef   = useRef(null)
  const offscreenRef = useRef(null)
  const frameRef    = useRef(null)

  const gazeX      = useGazeStore(s => s.gazeX)
  const gazeY      = useGazeStore(s => s.gazeY)
  const isTracking = useGazeStore(s => s.isTracking)
  const state      = useGazeStore(s => s.attentionState)

  const heatColors = {
    FOCUSED:    [34, 197, 94],    // green
    INTERESTED: [59, 130, 246],   // blue
    CONFUSED:   [245, 158, 11],   // amber
    DISTRACTED: [239, 68, 68],    // red
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    canvas.width = width
    canvas.height = height

    // Offscreen canvas accumulates heat
    const offscreen = document.createElement('canvas')
    offscreen.width = width
    offscreen.height = height
    offscreenRef.current = offscreen
    const offCtx = offscreen.getContext('2d')

    let lastX = gazeX * width
    let lastY = gazeY * height

    const draw = () => {
      if (!isTracking) { frameRef.current = requestAnimationFrame(draw); return }

      const x = gazeX * width
      const y = gazeY * height
      const [r, g, b] = heatColors[state] || [255,255,255]

      // Fade existing heat
      offCtx.globalAlpha = 1 - DECAY
      offCtx.fillStyle = 'rgba(0,0,0,1)'
      offCtx.fillRect(0, 0, width, height)
      offCtx.globalAlpha = DECAY

      // Add new heat point
      offCtx.globalAlpha = 0.08
      offCtx.globalCompositeOperation = 'lighter'
      const grad = offCtx.createRadialGradient(x, y, 0, x, y, RADIUS)
      grad.addColorStop(0, `rgba(${r},${g},${b},1)`)
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`)
      offCtx.fillStyle = grad
      offCtx.fillRect(x - RADIUS, y - RADIUS, RADIUS * 2, RADIUS * 2)
      offCtx.globalCompositeOperation = 'source-over'
      offCtx.globalAlpha = 1

      // Copy to display canvas
      ctx.clearRect(0, 0, width, height)
      ctx.globalAlpha = 0.85
      ctx.drawImage(offscreen, 0, 0)
      ctx.globalAlpha = 1

      lastX = x; lastY = y
      frameRef.current = requestAnimationFrame(draw)
    }

    frameRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frameRef.current)
  }, [isTracking, gazeX, gazeY, state, width, height])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', borderRadius: 10 }}
    />
  )
}
