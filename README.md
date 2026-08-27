# 🌊 AquaFair - Real-time Fair Water Distribution System

AquaFair is an intelligent, fair, and transparent water allocation and distribution monitoring platform. It combines algorithmic fairness, pressure-flow hydraulic optimization, real-time telemetry, and AI-driven transparent explanations to optimize municipal water supply across residential, commercial, and vulnerable zones.

---

## 🚀 Features

- **Fairness-Driven Allocation**: Proportional & LP-based multi-zone water distribution considering population density, storage capacity, and water vulnerability index.
- **Hydraulic Pipe & Pressure Modeling**: Real-time simulation of flow rates, head loss, pipe health, pressure thresholds, and leak detection.
- **AI Explainability**: Generative explanations explaining why allocations were made to increase public trust and operational transparency.
- **Interactive Command Center**: Real-time interactive UI with liquid tank animations, dynamic flow maps, status alerts, and emergency override valves.

---

## 🛠️ Tech Stack

- **Backend**: Python, FastAPI, Pydantic, NumPy / SciPy, Uvicorn, Google Gemini API
- **Frontend**: Next.js (App Router), TypeScript, TailwindCSS, Framer Motion, Lucide Icons

---

## 📁 Project Structure

```
aquafair/
├── backend/
│   ├── engine/          # Optimization, hydraulic simulation & AI logic
│   ├── main.py          # FastAPI application & API routes
│   └── models.py        # Pydantic schemas and domain models
├── frontend/            # Next.js frontend UI & interactive dashboard
├── data/                # Municipal zone configurations & seed datasets
├── scripts/             # Simulation and data generator utilities
├── .env.example         # Example environment variables
└── requirements.txt     # Python backend dependencies
```

---

## ⚙️ Quick Start

### 1. Backend Setup

```bash
# Navigate to backend and install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Add your GEMINI_API_KEY in .env if using AI explanations

# Start the FastAPI server
uvicorn backend.main:app --reload --port 8001
```

Backend API will be accessible at: `http://localhost:8001` (Docs at `http://localhost:8001/docs`)

### 2. Frontend Setup

```bash
# Navigate to frontend
cd frontend

# Install dependencies
npm install

# Start Next.js development server
npm run dev
```

Frontend application will be accessible at: `http://localhost:3000`

---

## 📄 License

MIT License
