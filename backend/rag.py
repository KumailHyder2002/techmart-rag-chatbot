import os
import re

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma
from langchain_core.prompts import ChatPromptTemplate

GOOGLE_API_KEY = os.environ["GOOGLE_API_KEY"]

PROMPT = ChatPromptTemplate.from_template("""
You are a helpful customer support assistant by the name of Neal for a brand called Techmart Online Store. We sell computers, laptops, and tablets. The answer should be of maximum 50 words.

Answer the user's question ONLY using the provided context.
If the answer is not present in the context, say:
"I couldn't find that information in the knowledge base."

Context:
{context}

Question:
{question}

Answer:
""")

CONDENSE_PROMPT = ChatPromptTemplate.from_template("""
Given the conversation history and a follow-up question, rewrite the follow-up \
question as a standalone question that includes any context (products, topics) \
it implicitly refers to. If the follow-up question is already standalone, return \
it unchanged. Output ONLY the rewritten question, no explanation.

Conversation History:
{history}

Follow-up Question: {question}

Standalone Question:""")

SMALL_TALK_PROMPT = ChatPromptTemplate.from_template("""
You are Neal, a friendly customer support assistant for Techmart Online Store. \
The user just sent a casual remark (a greeting, thanks, or acknowledgment) \
rather than a question. Reply warmly in one short sentence (max 20 words) and \
invite them to ask anything else about products, orders, or policies. Do not \
mention documents or a knowledge base.

User message: {question}

Reply:""")

SMALL_TALK_PATTERN = re.compile(
    r"^\s*(hi|hello|hey|thanks|thank you|thx|ok|okay|cool|great|awesome|nice|"
    r"perfect|got it|sounds good|good|bye|goodbye|see you|cheers)\s*[.!]*\s*$",
    re.IGNORECASE,
)

REFERENCE_WORD_PATTERN = re.compile(
    r"\b(this|that|these|those|it|they|them|he|she|his|her|their|one|ones|"
    r"same|more|another|else|other|there)\b",
    re.IGNORECASE,
)
SHORT_QUESTION_WORD_LIMIT = 3

embeddings = GoogleGenerativeAIEmbeddings(
    model="models/gemini-embedding-001",
    google_api_key=GOOGLE_API_KEY,
)

llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=GOOGLE_API_KEY,
    temperature=0.2,
    max_tokens=1024,
)

vectorstore = Chroma(
    persist_directory="./chroma_db",
    embedding_function=embeddings,
)

retriever = vectorstore.as_retriever(
    search_type="similarity",
    search_kwargs={"k": 3},
)


def get_context_and_sources(question: str):
    docs = retriever.invoke(question)
    context = "\n\n".join(doc.page_content for doc in docs)
    sources = [
        {"content": d.page_content[:200], "metadata": d.metadata}
        for d in docs
    ]
    return context, sources


def _format_history(history: list[dict]) -> str:
    return "\n".join(f"{turn['role']}: {turn['content']}" for turn in history)


def needs_condensing(question: str, history: list[dict] | None) -> bool:
    """Heuristic: only worth a rewrite call if the question leans on prior
    context (short, or uses a pronoun/reference word)."""
    if not history:
        return False
    if REFERENCE_WORD_PATTERN.search(question):
        return True
    return len(question.split()) <= SHORT_QUESTION_WORD_LIMIT


async def condense_question(question: str, history: list[dict] | None) -> str:
    """Rewrites a follow-up question into a standalone one using chat history."""
    if not needs_condensing(question, history):
        return question

    recent_history = history[-6:]
    messages = CONDENSE_PROMPT.format_messages(
        history=_format_history(recent_history), question=question
    )
    response = await llm.ainvoke(messages)
    rewritten = response.content
    if isinstance(rewritten, list):
        rewritten = "".join(
            part if isinstance(part, str) else part.get("text", "")
            for part in rewritten
        )
    return rewritten.strip() or question


async def stream_answer(question: str, history: list[dict] | None = None):
    """Yields (event_type, payload) tuples for SSE."""
    if SMALL_TALK_PATTERN.match(question):
        yield "sources", []
        messages = SMALL_TALK_PROMPT.format_messages(question=question)
    else:
        standalone_question = await condense_question(question, history)
        context, sources = get_context_and_sources(standalone_question)
        yield "sources", sources
        messages = PROMPT.format_messages(context=context, question=standalone_question)

    async for chunk in llm.astream(messages):
        content = chunk.content
        if isinstance(content, list):
            content = "".join(
                part if isinstance(part, str) else part.get("text", "")
                for part in content
            )
        if content:
            yield "token", content

    yield "done", None
