# Wingman 🪶

**An AI dating‑profile coach that tells you the truth no dating app will.**

Wingman scores your photos, analyses your profile against twelve personality archetypes, and runs a live "simulation" where AI personas judge your profile and give brutally honest, actionable feedback — so you finally get an answer to *"why isn't this working?"*

The entire codebase is **spec‑driven**: it is generated from plain‑English `.plain` specification files using the **codeplain** renderer. The specs are the source of truth; the code is a build artifact.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup](#setup)
  - [1. Backend](#1-backend)
  - [2. Frontend](#2-frontend)
- [Running / Hosting the App](#running--hosting-the-app)
- [Logging In](#logging-in)
- [Environment Variables](#environment-variables)
- [API Reference](#api-reference)
- [Spec‑Driven Development](#spec-driven-development)
- [Troubleshooting](#troubleshooting)

---

## Features

| Feature | What it does |
|---------|--------------|
| 🔐 **Login** | Simple session‑based login backed by a flat CSV user store. |
| 📸 **Photo scoring** | A vision model rates each photo on lighting, symmetry, build, golden ratio and contrast, with a concrete improvement tip. Results are cached by image hash. |
| 🧭 **Profile analysis** | Reads your bio and hobbies and returns per‑hobby feedback, archetype gaps, and top recommendations. |
| 🪞 **Archetype insights** | Per‑archetype pros/cons across all 12 archetypes. |
| 🎭 **Streaming evaluation (SSE)** | AI personas "swipe" on your profile one archetype at a time, streaming back a compatibility score and honest critique live via Server‑Sent Events. |
| 💬 **Persona chat** | Practise texting with in‑character AI personas that match your effort. |

---

## Architecture

Wingman is **two independent applications** that talk to each other over JSON/HTTP:

```
┌─────────────────────────┐         JSON / HTTP          ┌──────────────────────────┐
│   Frontend (React/Vite)  │  ───────────────────────────▶│   Backend (FastAPI)       │
│   http://localhost:5173  │                              │   http://localhost:8000   │
│                          │◀─────────────────────────────│   /api/*                  │
└─────────────────────────┘     SSE for /evaluate/stream  └────────────┬─────────────┘
                                                                        │ OpenAI‑compatible client
                                                                        ▼
                                                          ┌──────────────────────────┐
                                                          │  LLM provider (NVIDIA)    │
                                                          │  text + vision models     │
                                                          └──────────────────────────┘
```

The backend calls an **OpenAI‑compatible LLM endpoint** (configured via environment variables — this project ships pointed at NVIDIA's hosted models).

---

## Tech Stack

**Backend**
- Python 3.11
- FastAPI + Uvicorn
- Pydantic v2
- OpenAI Python SDK (pointed at an OpenAI‑compatible endpoint)
- pandas, python‑dotenv, json‑repair

**Frontend**
- React 18 + Vite 5
- react‑router‑dom v6
- Tailwind CSS v3 (dark theme)
- axios

**Spec layer**
- `***plain` / **codeplain** — natural‑language specs that render to the code in `plain_modules/` and `dist/`.

---

## Project Structure

```
wingman-codeplain/
├── backend/
│   ├── backend.plain          # backend spec (source of truth)
│   ├── config.yaml
│   └── dist/                  # runnable backend (this is what you host)
│       ├── .env               # LLM connection config
│       └── backend/
│           ├── main.py        # FastAPI entry point
│           ├── routes/        # auth, image, analyze, evaluate, personas
│           ├── gen/           # personas, fragments, config, cache paths
│           ├── cache.py       # file-based response cache
│           ├── user_store.py  # per-user analytics history
│           └── users.csv      # demo login accounts
├── frontend/
│   ├── frontend.plain         # frontend spec (source of truth)
│   └── dist/                  # runnable frontend (this is what you host)
│       ├── .env               # VITE_API_URL
│       └── frontend/          # React app (pages, components, services)
├── template/
│   └── wingman_shared.plain   # shared domain concepts
└── README.md
```

> **Note:** `dist/` holds the runnable application that the codeplain renderer produced. You run the app from there.

---

## Prerequisites

- **Python 3.11** (Conda recommended)
- **Node.js 18+** and npm
- An **API key** for an OpenAI‑compatible LLM endpoint (the shipped `.env` uses NVIDIA's hosted models)

---

## Setup

### 1. Backend

The backend runs from `backend/dist` because the app imports the `backend` package (so `dist/` must be the package root) and loads its `.env` from there.

**Create the environment and install dependencies** (PowerShell, from the repo root):

```powershell
# Create and activate a Python 3.11 environment
conda create -n wingman-codeplain python=3.11 -y
conda activate wingman-codeplain

# Install backend dependencies
pip install -r backend/dist/backend/requirements.txt
```

> The dependencies are also mirrored in `backend/dist/backend/environment.yaml` if you prefer `conda env create -f ...`.

**Configure the LLM connection.** Edit `backend/dist/.env` and set your own API key (see [Environment Variables](#environment-variables)).

### 2. Frontend

```powershell
cd frontend/dist
npm install
```

The frontend reads the backend URL from `frontend/dist/.env`:

```
VITE_API_URL=http://localhost:8000/api
```

---

## Running / Hosting the App

You need **two terminals** — one for the backend, one for the frontend.

### Terminal 1 — Backend (port 8000)

> **Important:** run from `backend/dist` (not `backend/dist/backend`). That directory must be the working directory so the `backend.*` imports resolve and `.env` is loaded.

**PowerShell / Windows:**

```powershell
conda activate wingman-codeplain
cd backend/dist
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

**bash / macOS / Linux:**

```bash
conda activate wingman-codeplain
cd backend/dist
uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

Verify it is up:

```bash
curl http://localhost:8000/health
# {"status":"online"}
```

Interactive API docs are available at **http://localhost:8000/docs**.

### Terminal 2 — Frontend (port 5173)

```powershell
cd frontend/dist
npm run dev
```

Then open **http://localhost:5173** in your browser.

> **Production build (optional):** `npm run build` then `npm run preview` to serve the built bundle.

---

## Logging In

The login page authenticates against `backend/dist/backend/users.csv` (plain‑text credentials — this is a demo app, **not** production auth).

Use one of the seeded demo accounts:

| Username   | Password      |
|------------|---------------|
| `admin`    | `password123` |
| `john_doe` | `wingman2026` |

To add more users, append rows to `backend/dist/backend/users.csv` in the form `username,password`.

---

## Environment Variables

### Backend — `backend/dist/.env`

| Variable | Description | Example |
|----------|-------------|---------|
| `LLM_BASE_URL` | Base URL of the OpenAI‑compatible endpoint | `https://integrate.api.nvidia.com/v1` |
| `LLM_MODEL` | Text model for analysis / evaluation / chat | `moonshotai/kimi-k2.6` |
| `VISION_MODEL` | Vision model for photo scoring | `meta/llama-3.2-90b-vision-instruct` |
| `LLM_API_KEY` | API key for the endpoint | `nvapi-...` |

> ⚠️ **Never commit a real API key.** Replace the shipped key with your own and keep `.env` out of version control.

### Frontend — `frontend/dist/.env`

| Variable | Description | Example |
|----------|-------------|---------|
| `VITE_API_URL` | Base URL of the backend API (must include `/api`) | `http://localhost:8000/api` |

---

## API Reference

All routes are served under the `/api` prefix.

| Method | Endpoint | Purpose |
|--------|----------|---------|
| `GET`  | `/health` | Liveness check (no `/api` prefix). |
| `POST` | `/api/auth/login` | Validate credentials; returns `{ success, username, error }`. |
| `POST` | `/api/image/describe` | Score one photo (`image_base64` or `image_url`). |
| `POST` | `/api/analyze` | Analyse a profile → summary, hobby feedback, gaps, recommendations. |
| `POST` | `/api/archetypes/insights` | Per‑archetype pros/cons across all 12 archetypes. |
| `POST` | `/api/evaluate/stream` | SSE stream — 12 archetype evaluations, one event each. |
| `GET`  | `/api/personas` | List persona summaries (optional `?archetype=` filter). |
| `GET`  | `/api/personas/random` | One random persona (optional `?archetype=`). |
| `GET`  | `/api/personas/{name}` | Full persona data (case‑insensitive). |
| `POST` | `/api/personas/{name}/chat` | Chat with a persona (`{ message, history }`). |

---

## Spec‑Driven Development

Wingman is built with **`***plain`** and the **codeplain** renderer. The behaviour of the whole stack is described in plain‑English specification files:

- `backend/backend.plain` — backend behaviour, endpoints, and implementation requirements
- `frontend/frontend.plain` — frontend pages, routing, and components
- `template/wingman_shared.plain` — shared domain concepts (archetypes, personas, profile shapes)

The renderer reads these specs and generates the runnable code under `plain_modules/` (and the deployable copy under `dist/`). To change behaviour, **edit the `.plain` spec and re‑render** rather than editing generated code by hand.

---

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `curl /health` fails / port in use | Make sure nothing else is on port 8000; restart the backend. |
| Frontend calls 404 | Confirm `frontend/dist/.env` has `VITE_API_URL=http://localhost:8000/api` and restart `npm run dev`. |
| `502 Bad Gateway` / LLM errors | Check `LLM_API_KEY` and `LLM_BASE_URL` in `backend/dist/.env`; verify the endpoint is reachable. |
| Stale backend behaviour after editing code | `--reload` can miss changes — stop the server and start it again cleanly. |
| Login always fails | Use a seeded account (`admin` / `password123`) or add a row to `users.csv`. |
| `ModuleNotFoundError: backend` | You started Uvicorn from the wrong directory — run it from `backend/dist`. |
