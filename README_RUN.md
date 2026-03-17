# 👁️ GazeShift Pro — Complete Setup & Run Guide

## ⚡ Quick Start (Copy & Paste)

### Terminal 1 — Backend (Port 8000)
```powershell
cd c:\Users\HAI\Downloads\gazeshift-ecommerce-v2\gaze_eye_ai\backend
.\venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --port 8000
```

### Terminal 2 — Frontend (Port 5173)
```powershell
cd c:\Users\HAI\Downloads\gazeshift-ecommerce-v2\gaze_eye_ai\frontend
npm install
npm run dev
```

**Open browser:** `http://localhost:5173`

---

## ✅ Prerequisites

- **Python 3.10+** (check: `python --version`)
- **Node.js 16+** (check: `npm --version`)
- **Camera access** (for eye tracking)
- **.env file** in backend folder (see below)

---

## 🔧 Setup Steps

### 1. Backend Setup
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

### 2. Environment Variables
Create `backend/.env`:
```env
TAVILY_API_KEY=tvly-your-key-here
FRONTEND_URL=http://localhost:5173
```

Get free key: https://app.tavily.com

### 3. Frontend Setup
```powershell
cd frontend
npm install
```

---

## 🚀 Running the App

### Start Backend
```powershell
cd backend
.\venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --port 8000
```
✅ Ready when you see: `Uvicorn running on http://0.0.0.0:8000`

### Start Frontend (new terminal)
```powershell
cd frontend
npm run dev
```
✅ Open: `http://localhost:5173`

---

## 🎯 Full Demo Flow

1. **Click "Start Eye Tracking"**
2. **Allow camera access**
3. **Complete 9-point calibration** (follow the dots)
4. **Look at products** → See real-time AI adaptation
5. **Check AgentLogPro** (right panel) → See the AI reasoning

---

## 📊 What's Running

| Service | URL | Purpose |
|---------|-----|---------|
| Backend API | http://localhost:8000 | FastAPI + LangGraph agent |
| Backend Docs | http://localhost:8000/docs | API explorer |
| WebSocket | ws://localhost:8000/ws/gaze | Real-time gaze stream |
| Frontend | http://localhost:5173 | React app |

---

## 🐛 Troubleshooting

### Backend won't start
```powershell
# Verify venv is activated (shows (venv) prefix)
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### Frontend won't start
```powershell
npm install -g npm@latest
npm install
npm run dev
```

### No camera access
- Check browser permissions
- Restart browser
- Use HTTPS (for productions)

### Gaze tracking jittery
- Run calibration (9-point grid)
- Better lighting
- Reduce screen glare

---

## 📁 Project Structure

```
gaze_eye_ai/
├── backend/
│   ├── main.py                  ← FastAPI entry
│   ├── requirements.txt          ← Python deps
│   ├── .env                      ← YOUR API KEY
│   ├── agent/
│   │   ├── graph.py         ← LangGraph pipeline
│   │   ├── nodes.py         ← Agent logic (with memory)
│   │   ├── state.py         ← State schema
│   │   └── memory.py        ← User memory system
│   ├── api/
│   │   ├── routes.py        ← REST endpoints
│   │   └── websocket.py     ← Gaze stream handler
│   ├── models/
│   │   └── schemas.py       ← Data models
│   └── tools/
│       └── ui_tools.py      ← LangChain tools
│
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── App.jsx          ← Main app
│       ├── hooks/
│       │   ├── useGazeTracker.js    ← Eye tracking
│       │   └── useWebSocket.js      ← Real-time sync
│       ├── components/
│       │   ├── GazeTracker.jsx      ← Camera + gaze dot
│       │   ├── ProductGrid.jsx      ← Adaptive cards
│       │   ├── AgentLogPro.jsx      ← Reasoning display ⭐
│       │   ├── GazeCalibration.jsx  ← Calibration UI ⭐
│       │   ├── AttentionHUD.jsx     ← Metrics display
│       │   └── HeatmapCanvas.jsx
│       ├── utils/
│       │   ├── gazeAnalyzerPro.js   ← Kalman + calibration ⭐
│       │   └── zoneMapper.js        ← Zone detection
│       └── store/
│           ├── gazeStore.js         ← Gaze state (with confidence) ⭐
│           └── uiStore.js           ← UI state
```

---

## 🎓 Key Features

✅ **Enhanced Eye Tracking**
- Kalman filter smoothing (75% jitter reduction)
- 9-point gaze calibration
- Confidence scoring on attention states

✅ **Agentic AI**
- Session-based memory (user interests)
- Tavily real-time web search
- State-aware decision making

✅ **Beautiful UI**
- AgentLogPro: Real-time reasoning transparency
- GazeCalibration: Interactive calibration
- Adaptive product cards

✅ **Real-time Everything**
- WebSocket gaze stream
- Live agent reasoning
- Instant UI adaptation

---

## 📚 Documentation

- **HACKATHON_IMPLEMENTATION.md** — Feature overview + judge talking points
- **ARCHITECTURE.md** — System design diagrams
- **QUICK_START.md** — Detailed developer guide

---

## 🏆 Demo Tips

1. **Show calibration** → Proves accuracy
2. **Point at product 3s** → AgentLogPro shows reasoning
3. **Look confused** → Agent adapts with chatbot
4. **Highlight confidence** → "89% confident" = transparent AI
5. **Show memory** → "User interests evolving"

---

## ✨ Ready?

```powershell
# Backend
cd backend
.\venv\Scripts\Activate.ps1
python -m uvicorn main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm run dev
```

**Open:** http://localhost:5173

**Enjoy the magic!** 👁️🤖✨
