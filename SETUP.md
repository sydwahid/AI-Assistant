# 📖 QuickGPT — Setup Guide

Step-by-step instructions to get QuickGPT running on a new machine.

> **Prerequisites:** Node.js ≥ 18, Python ≥ 3.10, Windows 10/11

---

## Step 1 — Clone or Extract

```bash
# Option A: Clone from GitHub
git clone https://github.com/sydwahid/AI-Assistant.git
cd AI-Assistant

# Option B: Extract the ZIP
# Extract QuickGPT.zip → any folder (e.g. D:\Projects\QuickGPT)
```

---

## Step 2 — Install Node.js Dependencies

Open a terminal in the project root:

```powershell
cd server
npm install

cd ..\ws-server
npm install

cd ..\client
npm install
```

---

## Step 3 — Set Up the Python Agent

```powershell
cd ..\agent
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

> ⚠️ Make sure Python is added to PATH during installation.

---

## Step 4 — Configure Environment Variables

Copy each `.env.example` to `.env` and fill in your own API keys:

```powershell
# From the project root
copy server\.env.example   server\.env
copy client\.env.example   client\.env
copy agent\.env.example    agent\.env
copy ws-server\.env.example ws-server\.env   # optional
```

### Required API Keys

| Key | Where to Get (Free) |
|-----|---------------------|
| `MONGODB_URI` | [MongoDB Atlas](https://mongodb.com/atlas) — Create a free M0 cluster |
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
| `JWT_SECRET` | Any random string (e.g. `mysecretkey123`) |

### Optional API Keys (for agent features)

| Key | Where to Get (Free) |
|-----|---------------------|
| `OPENWEATHER_API_KEY` | [OpenWeatherMap](https://openweathermap.org/api) |
| `NEWS_API_KEY` | [NewsAPI](https://newsapi.org/) |
| `STRIPE_SECRET_KEY` | [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys) |

---

## Step 5 — Launch

### Option A: One-Click (Recommended)

Double-click `Launch QuickGPT.bat` — opens 4 terminal windows automatically.

### Option B: Manual

Open **4 separate terminals**:

```powershell
# Terminal 1 — REST API
cd server && npm start

# Terminal 2 — WebSocket Server
cd ws-server && npm start

# Terminal 3 — Frontend
cd client && npm run dev

# Terminal 4 — Python Agent
cd agent && .\venv\Scripts\activate && python agent.py
```

---

## Step 6 — Open in Browser

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| REST API | http://localhost:3000 |
| WS Server | http://localhost:5000 |

---

## 🔧 Troubleshooting

| Problem | Solution |
|---------|----------|
| `python` not recognized | Reinstall Python — check **"Add to PATH"** |
| `npm` not recognized | Reinstall Node.js, restart terminal |
| PowerShell execution policy error | Run: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| MongoDB connection fails | In Atlas → Network Access → Add `0.0.0.0/0` |
| Port already in use | Kill the process: `npx kill-port 3000` |
| `pycaw` / `comtypes` install fails | Only works on **Windows** — these are Windows-only packages |
| Agent says "Connection failed" | Make sure `ws-server` is running first |

---

## 💻 System Requirements

| Requirement | Details |
|-------------|---------|
| **OS** | Windows 10 / 11 (agent uses Windows-only packages) |
| **Node.js** | v18.0 or higher |
| **Python** | v3.10 or higher |
| **RAM** | 4 GB minimum |
| **Storage** | ~500 MB (after all dependencies installed) |
