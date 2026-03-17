# 👁️ GazeShift — AI-Powered Adaptive Ecommerce

> HMX2008 · Generative UI based on Eye-Tracking
> MediaPipe · LangGraph · Tavily · React · FastAPI · WebSocket

---

## ⚡ Quick Start (Windows PowerShell)

### Option A — Auto setup (recommended)
```powershell
# From project root
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\setup_windows.ps1
```

### Option B — Manual step by step

#### Terminal 1 — Backend
```powershell
cd backend

# Create & activate virtual environment
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install packages
pip install -r requirements.txt

# Create .env file
Copy-Item .env.example .env
# Now open .env in Notepad and paste your TAVILY_API_KEY

# Start the server  ← USE THIS instead of plain 'uvicorn'
python -m uvicorn main:app --reload --port 8000
```

#### Terminal 2 — Frontend
```powershell
cd frontend
npm install
npm run dev
# Opens http://localhost:5173
```

#### Allow camera
When Chrome asks → **Allow** camera access for eye tracking.

---

## 🔑 Environment Variables

Open `backend/.env` and set:
```env
TAVILY_API_KEY=tvly-your-actual-key-here
FRONTEND_URL=http://localhost:5173
```

Get your Tavily key at: https://app.tavily.com

---

## 🏗️ Project Structure

```
gaze-ai-ecommerce/
├── setup_windows.ps1            ← Run this first on Windows
├── frontend/
│   └── src/
│       ├── components/
│       │   ├── GazeTracker.jsx       # MediaPipe webcam + gaze dot
│       │   ├── ProductGrid.jsx       # Adaptive product cards
│       │   ├── AttentionHUD.jsx      # State display + metrics
│       │   ├── AgentLog.jsx          # Live decision feed
│       │   └── HeatmapCanvas.jsx     # Gaze heatmap overlay
│       ├── hooks/
│       │   ├── useGazeTracker.js     # MediaPipe iris tracking
│       │   └── useWebSocket.js       # Real-time agent bridge
│       ├── store/
│       │   ├── gazeStore.js          # Zustand gaze state
│       │   └── uiStore.js            # Zustand UI actions
│       └── utils/
│           ├── gazeAnalyzer.js       # Fixation/saccade math
│           └── zoneMapper.js         # Product zone detection
└── backend/
    ├── agent/
    │   ├── graph.py                  # LangGraph StateGraph
    │   ├── nodes.py                  # 4 pipeline nodes + Tavily
    │   └── state.py                  # AgentState TypedDict
    ├── tools/ui_tools.py             # 7 LangChain tools
    ├── api/
    │   ├── websocket.py              # WS gaze → agent → UI
    │   └── routes.py                 # REST /products /states
    └── main.py                       # FastAPI entry
```

---

## 🧠 How Tavily Powers the Agent

When the user gazes at a product for 3+ seconds (FOCUSED state), the agent calls:

```python
tavily.search(
    query="best price Air Glide X9 running shoes discount deals trending 2025",
    search_depth="basic",
    max_results=3,
    include_answer=True,
)
```

Tavily's real-time web answer is parsed for signals:
| Signal | How used |
|--------|----------|
| `trending` | Boost offer discount to 18% |
| `has_deal` | Activate flash deal banner |
| `urgency`  | Show "Limited stock!" badge |
| `social_proof` | Inject into chatbot message |
| `snippet` | Personalize chatbot opening line |

This means the UI adapts not just to eye movement but to **live market context**.

---

## 🔄 Full Data Flow

```
Webcam → MediaPipe FaceMesh (iris 468/473)
       → gaze (x,y) + EAR blink detection
       → GazeWindowManager (2s rolling window)
       → deriveAttentionState()
       → WebSocket → FastAPI

FastAPI → LangGraph:
  [analyze_state]   debounce + frame count
  [decide_action]   Tavily search → rule engine → tool selection
  [call_tool]       execute chosen LangChain tool
  [format_response] serialize → WebSocket back

Frontend → Zustand → React re-render:
  ProductGrid  — expand / dim / offer banners
  AttentionHUD — live state + metrics
  AgentLog     — full decision trace
```

---

## 🏆 Hackathon Demo Script

1. Grant camera → **Start Eye Tracking**
2. **Stare at shoes 3s** → card expands + offer appears (Tavily deal detected)
3. **Scan quickly** → comparison table surfaces
4. **Look away / move fast** → flash deal hook fires
5. **Show Agent Log** → judges see live Tavily-enriched LangGraph decisions
