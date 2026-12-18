<div align="center">

  ![Status](https://img.shields.io/badge/Status-Live-brightgreen?style=for-the-badge)
  ![Stack](https://img.shields.io/badge/Stack-MERN%20+%20Python-blue?style=for-the-badge)
  ![Node](https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white)
  ![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)
  ![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

  # 🚀 QuickGPT — Jarvis AI Assistant

  A full-stack, voice-activated AI assistant featuring a **React UI**, a **Node.js/Express Backend**, real-time **WebSockets**, and a custom **Local Python NLP Engine** for OS-level automation.

  <br />

  [🔴 Live Demo](https://ai-assistant-lyart-eight.vercel.app) · [📖 Setup Guide](SETUP.md) · [🐛 Report Bug](https://github.com/sydwahid/AI-Assistant/issues)

</div>

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Architecture](#-architecture)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [Live Deployment](#-live-deployment)
- [Project Structure](#-project-structure)
- [Author](#-author)

---

## 🌟 Overview

QuickGPT is not just a chat interface — it's a multi-service architecture designed to mimic a real **"Jarvis"** experience. It uses cloud AI (Gemini) for conversational intelligence, but pairs it with a **Local Python Agent** that connects via WebSockets to execute system commands, control media, launch apps, and speak via native Windows TTS.

> **💡 Tip:** To use OS-level commands (like "open notepad", "play music"), clone this repo and run the Python Agent locally on your Windows machine while connected to the live web app!

---

## 🏗️ Architecture

This project is broken into **four distinct, highly-decoupled microservices**:

```
┌──────────────────────────────────────────────────────────────────────┐
│                        QuickGPT Architecture                        │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   ┌────────────┐     REST      ┌────────────┐                       │
│   │  Frontend   │ ──────────► │  REST API   │ ──► MongoDB Atlas     │
│   │  React 19   │              │  Express 5  │ ──► Gemini AI        │
│   │  Vite       │              │             │ ──► Stripe           │
│   │  Port 5173  │              │  Port 3000  │                       │
│   └──────┬─────┘              └─────────────┘                       │
│          │                                                           │
│          │ Socket.IO                                                 │
│          ▼                                                           │
│   ┌────────────┐   Socket.IO   ┌────────────┐                       │
│   │  WS Relay   │ ◄──────────► │ Local Agent │                       │
│   │  Socket.IO  │              │  Python     │                       │
│   │  Port 5000  │              │  NLP + TTS  │                       │
│   └────────────┘              └─────────────┘                       │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

| Service | Tech | Port | Purpose |
|---------|------|------|---------|
| 🌐 **Frontend** | React 19, Vite, Tailwind | `5173` | Chat UI, Voice dictation (Speech-to-Text), UI animations |
| 🗄️ **REST API** | Express 5, MongoDB, Mongoose | `3000` | Auth (JWT), Chat History, Stripe Payments, Gemini AI |
| ⚡ **WS Relay** | Socket.IO, Express | `5000` | Real-time bi-directional relay between Frontend ↔ Agent |
| 🤖 **Local Agent** | Python, Scikit-Learn NLP | — | Intent detection, OS automation, app control, native TTS |

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🗣️ **Voice Mode** | Continuous dictation using Web Speech API. Wake words ("Hey Jarvis") trigger background commands |
| 🧠 **Custom NLP Engine** | `scikit-learn` TF-IDF vectorization to detect intents locally before sending data to the cloud |
| 💳 **Credit System** | Integrated Stripe webhooks for managing user credits (text & image generations) |
| 🔊 **Native TTS** | Windows PowerShell `System.Speech` for zero-latency, offline voice synthesis |
| 🎨 **Premium UI** | Modern glassmorphism design with smooth animations and dark mode |
| 🔒 **JWT Auth** | Secure authentication with MongoDB persistence |
| ⏰ **Scheduler** | Background task scheduler for reminders and automated actions |
| 🌤️ **Live Data** | Real-time weather (OpenWeatherMap) and news (NewsAPI) via the local agent |

---

## 🛠️ Tech Stack

<div align="center">

| Layer | Technologies |
|-------|-------------|
| **Frontend** | ![React](https://img.shields.io/badge/React_19-61DAFB?style=flat&logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite_7-646CFF?style=flat&logo=vite&logoColor=white) ![Tailwind](https://img.shields.io/badge/Tailwind_4-06B6D4?style=flat&logo=tailwindcss&logoColor=white) |
| **Backend** | ![Express](https://img.shields.io/badge/Express_5-000?style=flat&logo=express&logoColor=white) ![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white) ![JWT](https://img.shields.io/badge/JWT-000?style=flat&logo=jsonwebtokens&logoColor=white) |
| **Realtime** | ![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat&logo=socket.io&logoColor=white) |
| **AI / ML** | ![Gemini](https://img.shields.io/badge/Gemini_AI-886FBF?style=flat&logo=google&logoColor=white) ![scikit-learn](https://img.shields.io/badge/scikit--learn-F7931E?style=flat&logo=scikit-learn&logoColor=white) |
| **Payments** | ![Stripe](https://img.shields.io/badge/Stripe-635BFF?style=flat&logo=stripe&logoColor=white) |
| **Deployment** | ![Vercel](https://img.shields.io/badge/Vercel-000?style=flat&logo=vercel&logoColor=white) ![Render](https://img.shields.io/badge/Render-46E3B7?style=flat&logo=render&logoColor=black) |

</div>

---

## 🚀 Getting Started

> **📖 For detailed setup instructions, see the full [SETUP.md](SETUP.md)**

### Prerequisites

| Requirement | Version | Download |
|-------------|---------|----------|
| Node.js | ≥ 18.0 | [nodejs.org](https://nodejs.org/) |
| Python | ≥ 3.10 | [python.org](https://www.python.org/) |
| Git | Latest | [git-scm.com](https://git-scm.com/) |

> ⚠️ **Windows Only** — The agent uses Windows-specific packages (`pycaw`, `pyautogui`, `System.Speech`)

### Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/sydwahid/AI-Assistant.git
cd AI-Assistant

# 2. Setup environment variables (see section below)
#    Copy .env.example → .env in server/, client/, agent/, and ws-server/

# 3. Install all dependencies
cd server   && npm install && cd ..
cd ws-server && npm install && cd ..
cd client   && npm install && cd ..
cd agent    && python -m venv venv && .\venv\Scripts\activate && pip install -r requirements.txt && cd ..

# 4. Launch everything (Windows one-click)
.\Launch QuickGPT.bat
```

This opens **4 terminal windows** — Frontend, REST API, WS-Server, and Python Agent — all running simultaneously.

---

## 🔑 Environment Variables

Each service needs its own `.env` file. Copy the provided `.env.example` templates:

<details>
<summary><b>server/.env</b> — REST API (Required)</summary>

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net
JWT_SECRET=your_jwt_secret_here
GEMINI_API_KEY=your_gemini_api_key_here

# Optional — Payments
STRIPE_SECRET_KEY=sk_test_xxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxx

# Optional — Image uploads
IMAGEKIT_PUBLIC_KEY=
IMAGEKIT_PRIVATE_KEY=
IMAGEKIT_URL_ENDPOINT=

# Production CORS
FRONTEND_URL=
```

</details>

<details>
<summary><b>client/.env</b> — Frontend</summary>

```env
VITE_SERVER_URL=http://localhost:3000
# VITE_WS_URL=http://localhost:5000
```

</details>

<details>
<summary><b>agent/.env</b> — Python Agent</summary>

```env
OPENWEATHER_API_KEY=your_key_here
NEWS_API_KEY=your_key_here
DEFAULT_WEATHER_CITY=Mumbai
NEWS_COUNTRY=in
NEWS_FALLBACK_QUERY=India
```

</details>

<details>
<summary><b>ws-server/.env</b> — WebSocket Relay (Optional)</summary>

```env
PORT=5000
FRONTEND_URL=
```

</details>

### Where to Get API Keys (All Free)

| Service | Sign Up | Required? |
|---------|---------|-----------|
| MongoDB Atlas | [mongodb.com/atlas](https://mongodb.com/atlas) | ✅ Yes |
| Google Gemini | [aistudio.google.com](https://aistudio.google.com/apikey) | ✅ Yes |
| OpenWeatherMap | [openweathermap.org](https://openweathermap.org/api) | ⚡ Agent only |
| NewsAPI | [newsapi.org](https://newsapi.org/) | ⚡ Agent only |
| Stripe | [stripe.com](https://dashboard.stripe.com/test/apikeys) | ❌ Optional |
| ImageKit | [imagekit.io](https://imagekit.io/) | ❌ Optional |

---

## 🌐 Live Deployment

| Service | URL | Platform |
|---------|-----|----------|
| **Frontend** | [ai-assistant-lyart-eight.vercel.app](https://ai-assistant-lyart-eight.vercel.app) | Vercel |
| **REST API** | `quickgpt-api.onrender.com` | Render |
| **WS Server** | `quickgpt-ws.onrender.com` | Render |

> **Note:** The Python Agent runs **locally** on your machine — it connects to the cloud WS-Server to receive commands.

---

## 📁 Project Structure

```
QuickGPT/
├── client/                     # React Frontend (Vite)
│   ├── src/
│   │   ├── assets/             # Images, SVGs, icons
│   │   ├── components/         # ChatBox, Sidebar, Message
│   │   ├── context/            # AppContext, AgentContext
│   │   └── pages/              # Login, Credits, Community
│   ├── .env.example
│   └── package.json
│
├── server/                     # Express REST API
│   ├── configs/                # DB, OpenAI, ImageKit configs
│   ├── controllers/            # Business logic
│   ├── middlewares/            # JWT auth middleware
│   ├── models/                 # Mongoose schemas
│   ├── routes/                 # API route definitions
│   ├── .env.example
│   └── package.json
│
├── ws-server/                  # Socket.IO Relay Server
│   ├── server.js               # WebSocket relay logic
│   ├── .env.example
│   └── package.json
│
├── agent/                      # Python Local Agent
│   ├── commands/               # OS automation modules
│   │   ├── apps.py             # App launchers
│   │   ├── automation.py       # System automation
│   │   ├── media.py            # Media controls
│   │   ├── web.py              # Web commands (weather, news)
│   │   └── ...
│   ├── agent.py                # Main agent entry point
│   ├── nlp_engine_clean.py     # TF-IDF intent classifier
│   ├── scheduler.py            # Background task scheduler
│   ├── requirements.txt
│   └── .env.example
│
├── Launch QuickGPT.bat         # One-click Windows launcher
├── launch-quickgpt.ps1         # PowerShell launch script
├── render.yaml                 # Render deployment blueprint
├── SETUP.md                    # Detailed setup guide
└── README.md                   # ← You are here
```

---

## 👨‍💻 Author

<div align="center">

Developed with ❤️ by **Wahid**

[![GitHub](https://img.shields.io/badge/GitHub-sydwahid-181717?style=for-the-badge&logo=github)](https://github.com/sydwahid)

</div>

---

<div align="center">
  <sub>⭐ If you found this project useful, please give it a star!</sub>
</div>
