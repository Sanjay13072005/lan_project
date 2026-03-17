// hooks/useAgentOptimizer.js - LangGraph Integration Hook
import { useEffect, useRef, useState } from 'react'
import { useGazeStore } from '../store/gazeStore'

export function useAgentOptimizer() {
  const activeZone = useGazeStore(s => s.activeZone)
  const attentionState = useGazeStore(s => s.attentionState)
  const stateConfidence = useGazeStore(s => s.stateConfidence)
  
  const [agentResponse, setAgentResponse] = useState(null)
  const agentTimer = useRef(null)

  useEffect(() => {
    if (attentionState === 'FOCUSED' && stateConfidence > 0.85) {
      clearTimeout(agentTimer.current)
      
      agentTimer.current = setTimeout(async () => {
        try {
          const product = activeZone
          const response = await fetch('http://localhost:8000/api/agent', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              state: attentionState,
              confidence: stateConfidence,
              product_id: product,
              timestamp: new Date().toISOString()
            })
          })
          
          const data = await response.json()
          setAgentResponse({
            action: data.action,
            confidence: data.confidence,
            reason: data.reasoning
          })
        } catch (err) {
          console.log('Agent response:', err)
        }
      }, 2000)
    }

    return () => clearTimeout(agentTimer.current)
  }, [attentionState, activeZone, stateConfidence])

  return { agentResponse, setAgentResponse }
}
