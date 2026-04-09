"""
Multi-LLM Deliberation API
FastAPI backend that queries Claude, GPT-4o, and Gemini in parallel,
then orchestrates a deliberation round and produces a final consensus.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import asyncio
import json
import os

# ── SDK imports ──────────────────────────────────────────────────────────────
import anthropic
from openai import AsyncOpenAI
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()

from deals import router as deals_router

app = FastAPI(title="Multi-LLM Deliberation API")
app.include_router(deals_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API clients (reads from environment variables) ────────────────────────────
anthropic_client = anthropic.AsyncAnthropic(api_key=os.environ.get("ANTHROPIC_API_KEY"))
openai_client = AsyncOpenAI(api_key=os.environ.get("OPENAI_API_KEY"))
genai.configure(api_key=os.environ.get("GOOGLE_API_KEY"))

# ── Request / Response schemas ────────────────────────────────────────────────
class QuestionRequest(BaseModel):
    question: str
    deliberation_rounds: int = 2

class ModelResponse(BaseModel):
    model: str
    response: str
    error: str | None = None

class DeliberationMessage(BaseModel):
    model: str
    message: str
    round: int

class ConsensusResponse(BaseModel):
    initial_responses: list[ModelResponse]
    deliberation: list[DeliberationMessage]
    consensus: str
    agreement_level: str  # "full", "majority", "partial"

# ── Individual model callers ──────────────────────────────────────────────────
async def call_claude(prompt: str, system: str = "") -> str:
    msg = await anthropic_client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1024,
        system=system or "You are a helpful, concise expert analyst.",
        messages=[{"role": "user", "content": prompt}],
    )
    return msg.content[0].text

async def call_gpt4o(prompt: str, system: str = "") -> str:
    resp = await openai_client.chat.completions.create(
        model="gpt-4o",
        max_tokens=1024,
        messages=[
            {"role": "system", "content": system or "You are a helpful, concise expert analyst."},
            {"role": "user", "content": prompt},
        ],
    )
    return resp.choices[0].message.content

async def call_gemini(prompt: str, system: str = "") -> str:
    model = genai.GenerativeModel(
        model_name="gemini-2.0-flash",
        system_instruction=system or "You are a helpful, concise expert analyst.",
    )
    resp = await asyncio.to_thread(model.generate_content, prompt)
    return resp.text

MODEL_CALLERS = {
    "Claude": call_claude,
    "GPT-4o": call_gpt4o,
    "Gemini": call_gemini,
}

# ── Phase 1: Parallel initial responses ──────────────────────────────────────
async def get_initial_responses(question: str) -> list[ModelResponse]:
    system = (
        "You are an expert analyst. Answer the user's question using numbered markdown points. "
        "Use 3-5 numbered points (1. 2. 3. etc). Be concise and focus on your strongest reasoning. "
        "Do not use headers — just numbered points."
    )
    tasks = {
        name: caller(question, system)
        for name, caller in MODEL_CALLERS.items()
    }
    results = await asyncio.gather(*tasks.values(), return_exceptions=True)
    responses = []
    for name, result in zip(tasks.keys(), results):
        if isinstance(result, Exception):
            responses.append(ModelResponse(model=name, response="", error=str(result)))
        else:
            responses.append(ModelResponse(model=name, response=result))
    return responses

# ── Phase 2: Deliberation rounds ─────────────────────────────────────────────
async def run_deliberation(
    question: str,
    initial_responses: list[ModelResponse],
    rounds: int,
) -> list[DeliberationMessage]:
    thread: list[DeliberationMessage] = []
    # Build context string from initial responses
    context = "\n\n".join(
        f"[{r.model}]: {r.response}" for r in initial_responses if not r.error
    )

    for round_num in range(1, rounds + 1):
        # Build previous deliberation context
        prev = "\n".join(
            f"Round {m.round} [{m.model}]: {m.message}"
            for m in thread
        )

        for model_name, caller in MODEL_CALLERS.items():
            # Each model sees everyone else's initial + previous deliberation
            other_models = [r for r in initial_responses if r.model != model_name and not r.error]
            others_str = "\n".join(f"[{r.model}]: {r.response}" for r in other_models)

            delib_prompt = f"""Original question: {question}

Your initial response: {next((r.response for r in initial_responses if r.model == model_name), "")}

Other models' responses:
{others_str}

{"Previous deliberation:\n" + prev if prev else ""}

You are in deliberation round {round_num} of {rounds}.
- Acknowledge valid points from other models
- Push back on anything you disagree with and explain why
- Note where you're converging or diverging
- Keep your response to 2-4 sentences
- Be direct: use phrases like "I agree with X that..." or "I disagree with Y because..."
"""
            system = "You are participating in a structured multi-AI deliberation. Be concise, direct, and intellectually honest. Format your response as 2-3 numbered markdown points (1. 2. 3.)."
            try:
                response = await caller(delib_prompt, system)
                thread.append(DeliberationMessage(model=model_name, message=response, round=round_num))
            except Exception as e:
                thread.append(DeliberationMessage(
                    model=model_name,
                    message=f"[Error in deliberation: {e}]",
                    round=round_num,
                ))
    return thread

# ── Phase 3: Consensus synthesis ─────────────────────────────────────────────
async def synthesize_consensus(
    question: str,
    initial_responses: list[ModelResponse],
    deliberation: list[DeliberationMessage],
) -> tuple[str, str]:
    all_context = "\n\n".join(
        f"[{r.model} initial]: {r.response}" for r in initial_responses if not r.error
    )
    delib_context = "\n".join(
        f"Round {m.round} [{m.model}]: {m.message}" for m in deliberation
    )

    consensus_prompt = f"""You are synthesizing the output of a multi-AI deliberation.

Original question: {question}

Initial responses:
{all_context}

Deliberation thread:
{delib_context}

Task:
1. Write a final consensus answer in 3-6 sentences that captures what all (or most) models agreed on.
2. On a new line, write AGREEMENT: followed by one word: "full", "majority", or "partial".

Format:
[Consensus answer here]
AGREEMENT: full|majority|partial
"""
    # Use Claude to synthesize (can be rotated)
    result = await call_claude(consensus_prompt, "You are a neutral synthesis engine. Be precise.")
    lines = result.strip().split("\n")
    agreement = "majority"
    consensus_lines = []
    for line in lines:
        if line.startswith("AGREEMENT:"):
            word = line.replace("AGREEMENT:", "").strip().lower()
            if word in ("full", "majority", "partial"):
                agreement = word
        else:
            consensus_lines.append(line)
    consensus = "\n".join(consensus_lines).strip()
    return consensus, agreement

# ── Main endpoint ─────────────────────────────────────────────────────────────
@app.post("/deliberate", response_model=ConsensusResponse)
async def deliberate(req: QuestionRequest):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    initial = await get_initial_responses(req.question)
    valid = [r for r in initial if not r.error]
    if len(valid) < 2:
        raise HTTPException(status_code=502, detail="Too many model errors to deliberate.")

    delib = await run_deliberation(req.question, initial, req.deliberation_rounds)
    consensus, agreement = await synthesize_consensus(req.question, initial, delib)

    return ConsensusResponse(
        initial_responses=initial,
        deliberation=delib,
        consensus=consensus,
        agreement_level=agreement,
    )

# ── Streaming endpoint (SSE) ──────────────────────────────────────────────────
@app.post("/deliberate/stream")
async def deliberate_stream(req: QuestionRequest):
    async def event_stream():
        async def send(event: str, data: dict):
            yield f"event: {event}\ndata: {json.dumps(data)}\n\n"

        # Phase 1
        async for chunk in send("phase", {"phase": 1, "label": "Gathering initial responses..."}):
            yield chunk
        initial = await get_initial_responses(req.question)
        for r in initial:
            async for chunk in send("initial_response", r.model_dump()):
                yield chunk

        # Phase 2
        async for chunk in send("phase", {"phase": 2, "label": "Running deliberation..."}):
            yield chunk
        delib = await run_deliberation(req.question, initial, req.deliberation_rounds)
        for msg in delib:
            async for chunk in send("deliberation_message", msg.model_dump()):
                yield chunk

        # Phase 3
        async for chunk in send("phase", {"phase": 3, "label": "Synthesizing consensus..."}):
            yield chunk
        consensus, agreement = await synthesize_consensus(req.question, initial, delib)
        async for chunk in send("consensus", {"consensus": consensus, "agreement_level": agreement}):
            yield chunk

        async for chunk in send("done", {}):
            yield chunk

    return StreamingResponse(event_stream(), media_type="text/event-stream")

@app.get("/health")
async def health():
    return {"status": "ok", "models": list(MODEL_CALLERS.keys())}
