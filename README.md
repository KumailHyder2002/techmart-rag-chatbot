# TechMart RAG Chatbot

A customer support chatbot for a fictional electronics store, TechMart. Answers
questions about products, refunds, warranties, and exchanges using
retrieval-augmented generation (RAG) over the store's policy doc and product
catalog — nothing outside that knowledge base gets answered.

Originally prototyped in [`RAG_Chatbot.ipynb`](RAG_Chatbot.ipynb), then ported
into a FastAPI backend + Next.js frontend.

## How it works

- **Retrieval**: `policy.txt` and `products.xlsx` are chunked and embedded
  with Gemini embeddings, stored in a local Chroma vector DB.
- **Generation**: each question retrieves the top 3 relevant chunks and is
  answered by Gemini 2.5 Flash, constrained to only use that context (falls
  back to "I couldn't find that information in the knowledge base" instead of
  guessing).
- **Conversation memory**: follow-up questions (e.g. "details about this")
  are rewritten into standalone questions using recent chat history before
  retrieval.
- **Small talk**: greetings/thanks skip retrieval entirely and get a plain
  friendly reply.
- **Streaming**: answers stream token-by-token to the UI over Server-Sent
  Events.

## Project structure

```
backend/    FastAPI service (rag.py, ingest.py, main.py)
frontend/   Next.js chat UI
policy.txt, products.xlsx   Source data (also copied into backend/data/)
RAG_Chatbot.ipynb           Original notebook prototype
rag_chatbot_implementation_guide.md   Implementation guide this was built from
```

## Running locally

**Backend**
```bash
cd backend
python -m venv venv
source venv/Scripts/activate   # or venv/bin/activate on macOS/Linux
pip install -r requirements.txt
cp .env.example .env            # add your GOOGLE_API_KEY
python ingest.py                # builds ./chroma_db (run once, or after data changes)
uvicorn main:app --reload       # serves on :8000
```

**Frontend**
```bash
cd frontend
npm install
cp .env.local.example .env.local   # NEXT_PUBLIC_BACKEND_URL=http://localhost:8000
npm run dev                         # serves on :3000
```

Open `http://localhost:3000` and chat with Neal, TechMart's support assistant.

## Deployment

- **Backend → Railway**: deploy `backend/` as the root directory, set
  `GOOGLE_API_KEY` as an env var. The `Procfile`'s `release` step re-runs
  `ingest.py` on every deploy so the index stays in sync with `products.xlsx`.
- **Frontend → Vercel**: deploy `frontend/` as the root directory, set
  `NEXT_PUBLIC_BACKEND_URL` to the Railway URL. Then update the CORS origins
  in `backend/main.py` to the real Vercel domain and redeploy the backend.

## Known gaps

- `products.xlsx` prices look like placeholder data (e.g. a gaming laptop
  priced below a business laptop) — confirm the catalog is final before
  this goes live to real customers.
- Gemini's free-tier quota is 20 requests/day per model; conversation-aware
  retrieval uses 2 calls per question (rewrite + answer), so plan
  accordingly or use a paid key for anything beyond casual testing.
