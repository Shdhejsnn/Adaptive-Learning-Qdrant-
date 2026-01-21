## Adaptive Learning 

Adaptive Learning is an AI‑first learning companion for students that:

- **Retrieves** chapter content from NCERT PDFs using semantic search (Qdrant + sentence embeddings).
- **Teaches** concepts with a `TeachingAgent` that uses only retrieved NCERT content.
- **Tracks memory** per student & concept (`concept_mastery` in Qdrant) to model long‑term learning.
- **Quizzes & reflects** using separate `QuizAgent` and `ReflectionAgent`, and exposes a simple REST API for the frontend.

For deeper internals, see `ARCHITECTURE.md` and `docs/MEMORY_MODEL.md`.

---

## 1. Tech Stack

- **Backend**: Python, FastAPI (`api/main.py`)
- **Vector DB**: Qdrant (HTTP API on `http://localhost:6333`)
- **Embeddings**: `sentence-transformers` – `all-MiniLM-L6-v2`
- **LLM**: Google Gemini (via `google-genai`, needs `GEMINI_API_KEY`)
- **Frontend**: React + Vite + Tailwind (in `web/frontend`)

---

## 2. Prerequisites

- **Python**: 3.10+ (recommended)
- **Node.js**: 18+ (for the frontend)
- **Qdrant**: running locally on port `6333`
  - Easiest way (Docker):

```bash
docker run -p 6333:6333 qdrant/qdrant
```

- **Environment variables**
  - Create a `.env` file in the project root (or wherever you run the backend) with:

```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

---

## 3. Backend – Setup & Run

From the project root:

### 3.1 Create & activate virtual environment

```bash
python -m venv venv

# Windows PowerShell
.\venv\Scripts\Activate.ps1

# (On macOS/Linux, if needed)
# source venv/bin/activate
```

### 3.2 Install dependencies

If you use `requirements.txt` (recommended for GitHub submission), install via:

```bash
pip install -r requirements.txt
```

If not, install manually based on `imports` (FastAPI, uvicorn, qdrant-client, sentence-transformers, python-dotenv, google-genai, etc.).

### 3.3 Start Qdrant and ingest NCERT data

1. Ensure Qdrant is running (see Docker command above).
2. Run the NCERT ingest script(s) from the project root, for example:

```bash
python ingest_math_only.py
```

This will embed NCERT PDFs and populate the `learning_memory` collection with `memory_type="ncert_knowledge"` points.

### 3.4 Run the FastAPI server

From the project root (with venv active):

```bash
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

The backend will be available at:

- Base URL: `http://localhost:8000`
- Example endpoints:
  - `POST /api/teach` – main teaching endpoint
  - `POST /api/quiz` – MCQ generation & evaluation
  - `POST /api/chat` – follow‑up questions on a taught chapter
  - `GET /api/reflection/{student_id}` – memory/reflection report
  - `GET /api/orchestrate/{student_id}/{class_number}` – “what next?” recommendations

You can sanity‑check that the backend is up via:

```bash
curl http://localhost:8000/
```

---

## 4. Frontend – Setup & Run

The React frontend lives in `web/frontend`.

From the project root:

```bash
cd web/frontend
npm install
npm run dev
```

By default Vite runs on `http://localhost:5173`.  
The frontend is already configured (via `web/frontend/src/services/api.js`) to talk to the FastAPI backend on `http://localhost:8000` (CORS is enabled in `api/main.py`).

---

## 5. Useful Developer Scripts

- **Run backend unit tests / quick checks** (if needed):

```bash
python -m pytest
```

or run individual helpers:

```bash
python test_search.py
python test_embedding.py
python test_memory.py
```

- **Debug Qdrant search results**:

```bash
python debug_qdrant.py
```

---

## 6. Submitting to GitHub

Typical flow:

```bash
git init               # if not already a repo
git add .
git commit -m "Initial Antigrav submission"
git branch -M main
git remote add origin <your-github-repo-url>
git push -u origin main
```

Make sure to **exclude local artifacts** like `venv/` and any large data files (PDFs) using `.gitignore`, or upload only the scripts and a small sample if size is a concern.

