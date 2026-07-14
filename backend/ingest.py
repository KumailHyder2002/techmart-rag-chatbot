import os

import pandas as pd
from langchain_community.document_loaders import TextLoader
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_chroma import Chroma

GOOGLE_API_KEY = os.environ["GOOGLE_API_KEY"]


def build_index():
    documents = TextLoader("data/policy.txt", encoding="utf-8").load()

    df = pd.read_excel("data/products.xlsx")
    for _, row in df.iterrows():
        content = "\n".join(
            f"{col}: {row[col]}" for col in df.columns if pd.notna(row[col])
        )
        documents.append(Document(page_content=content, metadata={"source": "products.xlsx"}))

    print(f"Loaded {len(documents)} documents.")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500, chunk_overlap=50, separators=["\n\n", "\n", " ", ""]
    )
    chunks = splitter.split_documents(documents)
    print(f"Number of chunks created: {len(chunks)}")

    embeddings = GoogleGenerativeAIEmbeddings(
        model="models/gemini-embedding-001", google_api_key=GOOGLE_API_KEY
    )

    Chroma.from_documents(
        documents=chunks, embedding=embeddings, persist_directory="./chroma_db"
    )
    print("Chroma index built.")


if __name__ == "__main__":
    build_index()
