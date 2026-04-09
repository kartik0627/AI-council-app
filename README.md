# Multi-LLM Deliberation App

Ask any question and watch Claude, GPT-4o, and Gemini respond in parallel, debate each other, and converge on a consensus answer.

## Architecture

```
frontend/          React (Vite) — port 5173
backend/           FastAPI (Python) — port 8000
  └── main.py      Parallel LLM calls + deliberation logic
```

---

## 1. Backend Setup

### Prerequisites
- Python 3.10+
- API keys for Anthropic, OpenAI, and Google

### Install & run

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set API keys (create a .env file or export directly)
export ANTHROPIC_API_KEY=sk-ant-...
export OPENAI_API_KEY=sk-...
export GOOGLE_API_KEY=AIza...

# Start the server
uvicorn main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`
Swagger docs at `http://localhost:8000/docs`

---

## 2. Frontend Setup

### Prerequisites
- Node.js 18+

### Install & run

```bash
cd frontend

# If starting fresh, scaffold with Vite:
npm create vite@latest . -- --template react
# (overwrite only index.html and src/App.jsx, keep package.json)

# Install dependencies
npm install

# Start dev server
npm run dev
```

App will be live at `http://localhost:5173`

---

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/deliberate` | Full response (blocks until done) |
| POST | `/deliberate/stream` | Server-Sent Events — streams phase by phase |
| GET | `/health` | Check server + model list |

### Request body

```json
{
  "question": "Should I build a SaaS or acquire a business?",
  "deliberation_rounds": 2
}
```

### SSE Event types

| Event | Payload |
|-------|---------|
| `phase` | `{ phase: 1|2|3, label: string }` |
| `initial_response` | `{ model, response, error }` |
| `deliberation_message` | `{ model, message, round }` |
| `consensus` | `{ consensus, agreement_level: "full"|"majority"|"partial" }` |
| `done` | `{}` |

---

## Deliberation Flow

```
User question
     │
     ▼
Phase 1 ── Parallel API calls to all 3 models (asyncio.gather)
     │
     ▼
Phase 2 ── N rounds of structured debate
           Each model sees others' responses and must agree/push back
     │
     ▼
Phase 3 ── Claude synthesizes everything into a consensus answer
           Labels agreement level: full / majority / partial
```

---

## Configuration

You can adjust these in `backend/main.py`:

- **Models used**: swap `claude-sonnet-4-6`, `gpt-4o`, `gemini-2.0-flash` for any variants
- **Deliberation rounds**: 1–3 (configurable per request, default 2)
- **Synthesis model**: currently Claude — change `call_claude` in `synthesize_consensus()` to any model

---

## Extending the App

- Add **Llama 3** or **Mistral** via Groq's API using the same `async def call_xxx` pattern
- Add a **disagreement highlight** view showing where models diverged
- Persist sessions to **SQLite** using SQLModel
- Deploy backend to **Railway** or **Render**, frontend to **Vercel**
