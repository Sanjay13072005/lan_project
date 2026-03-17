# GazeShift — Architecture & Data Flow

## System Overview

```
Browser (React)                    Server (FastAPI)
─────────────────────────────────  ──────────────────────────────────
Webcam
  ↓
MediaPipe FaceMesh (iris 468-477)
  ↓
useGazeTracker hook
  ├─ calcVelocity()
  ├─ detectFixations()
  ├─ calcSaccadeRate()
  └─ calcDwellTime()
  ↓
deriveAttentionState()             WebSocket /ws/gaze
  ↓ ─────── GazeEvent JSON ──────────→ gaze_websocket_handler()
  ↓                                      ↓
gazeStore (Zustand)                  analyze_state  (node 1)
                                         ↓ debounce check
                                     decide_action  (node 2)
                                         ↓ LLM reasoning
                                     call_tool      (node 3)
                                         ↓ tool execution
                                     format_response (node 4)
                                         ↓
  ←──────── agent_action JSON ──────────
  ↓
useWebSocket → dispatchUIAction()
  ↓
uiStore (Zustand)
  ↓
React components re-render
  ├─ ProductGrid  — expand/dim/offer
  ├─ AttentionHUD — state display
  └─ AgentLog     — decision log
```

---

## Attention State Machine

| State       | Trigger Conditions                          | UI Action                              |
|-------------|---------------------------------------------|----------------------------------------|
| FOCUSED     | dwell > 3000ms, velocity < 0.025            | Expand card, show CTA, show offer      |
| INTERESTED  | moderate dwell, fixation count moderate     | Surface recommendations, highlight     |
| CONFUSED    | saccade rate > 6/s, blink rate > 22/min     | Simplify layout, comparison, chatbot   |
| DISTRACTED  | velocity > 0.08 units/frame                 | Flash deal, reset UI, attention hook   |

---

## LangGraph Pipeline

```
AgentState
    ↓
[analyze_state]
  - Check if state changed
  - Increment consecutive frame counter
  - Evaluate debounce threshold
  - Set should_act flag
    ↓
[decide_action]
  - Build context from gaze metrics
  - Call Claude claude-sonnet-4-20250514 with system prompt + context
  - Parse JSON response: { reasoning, tool, args, confidence }
  - Fallback to rule-based if LLM fails
    ↓ (conditional edge)
  should_act=True  →  [call_tool]
  should_act=False →  [format_response]
    ↓
[call_tool]
  - Look up tool by name in TOOL_MAP
  - Execute with parsed args
  - Build UIAction object
    ↓
[format_response]
  - State is ready to serialize
  - WS handler reads and sends to frontend
    ↓
END
```

---

## MediaPipe Iris Tracking

MediaPipe FaceMesh with `refineLandmarks: true` exposes iris landmarks 468–477.

- **Point 468** = left iris center
- **Point 473** = right iris center

Gaze = average of both iris centers, normalized 0-1.  
Blink detection via Eye Aspect Ratio (EAR) using 6 eyelid landmark points.

---

## Debounce Strategy

To prevent jitter from triggering excessive LLM calls:
- Each state requires N consecutive frames before `should_act = true`
- DISTRACTED debounce = 3 frames (fast response)
- FOCUSED debounce = 8 frames (require sustained attention)
- This means ~0.3–0.8 seconds at 10fps gaze processing

---

## WebSocket Message Protocol

### Frontend → Backend
```json
{ "type": "gaze_event", "x": 0.48, "y": 0.31,
  "attention_state": "FOCUSED", "active_zone": "p1",
  "metrics": { "dwell_ms": 3200, "velocity": 0.012, "saccade_rate": 1.2, "blink_rate": 14 } }
```

### Backend → Frontend
```json
// Agent thinking
{ "type": "agent_thinking", "text": "User locked on p1 for 3.2s..." }

// Tool call
{ "type": "tool_call", "tool": "expand_product_card", "args": {"product_id": "p1"}, "active_tools": [...] }

// UI action
{ "type": "agent_action", "action": { "tool": "expand_product_card", "args": {...} }, "confidence": 0.91 }

// Pipeline step
{ "type": "pipeline_step", "step": "analyze_state", "status": "done" }
```

---

## Hackathon Demo Script

1. Open app → grant camera access → click **Start Eye Tracking**
2. Look at product card → after ~3s → card expands with offer banner (FOCUSED)
3. Quickly scan all products → recommendations surface (INTERESTED)
4. Move eyes rapidly off-screen → flash deal appears (DISTRACTED)
5. Blink rapidly / move eyes erratically → chatbot appears (CONFUSED)
6. Show agent log panel → live LangGraph decisions visible in real time
