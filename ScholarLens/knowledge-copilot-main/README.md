# 🧠 ScholarLens — AI-Powered Research Assistant

ScholarLens is an AI-powered research assistant designed to help users explore technical research papers through natural language conversations. It combines Retrieval-Augmented Generation (RAG), semantic search, and conversational memory to provide context-aware responses based on an indexed research collection.

The application features a React-based interface, a FastAPI backend, and a PostgreSQL-powered vector search system.

## ✨ What ScholarLens Offers

| Feature | Details |
|---|---|
| Research Paper Q&A | Ask questions about indexed research papers using natural language. |
| Semantic Retrieval | Finds relevant document sections using BGE-M3 embeddings and pgvector. |
| Live Response Streaming | Displays generated answers progressively through Server-Sent Events (SSE). |
| Conversation Memory | Uses Redis to retain selected user context across conversations. |
| Chat Management | Create, rename, delete, and revisit separate chat sessions. |
| PDF Processing | Extracts and cleans text from research PDFs before indexing. |
| Contextual Chunking | Splits extracted content into smaller overlapping sections for retrieval. |
| Markdown Support | Displays formatted answers, lists, tables, and code blocks. |
| Model Selection | Allows users to choose from locally available Ollama models. |
| Chat History Pagination | Loads older messages when needed instead of retrieving the entire conversation at once. |

## 🏗️ System Design

ScholarLens follows a frontend-backend architecture. The frontend communicates with the API using HTTP requests and SSE streaming.

```text
             USER
               |
               v
       React + Vite Frontend
               |
          HTTP / SSE
               |
               v
          FastAPI Backend
               |
       +-------+-------+
       |       |       |
       v       v       v
    Ollama PostgreSQL Redis
     LLM    + pgvector Memory
               |
               v
        BGE-M3 Embeddings
               |
               v
       Retrieved PDF Content
```

### How the RAG workflow operates

1. Research PDFs are processed to extract readable text.
2. Extracted content is divided into overlapping chunks.
3. BGE-M3 converts the chunks into numerical embeddings.
4. The embeddings are stored in PostgreSQL using pgvector.
5. When a user asks a question, the system searches for relevant chunks.
6. Retrieved information is passed to the language model as context.
7. The generated response is streamed back to the frontend.

## 🛠️ Technology Stack

**Frontend**
- React 19
- Vite
- Tailwind CSS v4
- React Markdown
- Remark GFM

**Backend**
- Python
- FastAPI
- Uvicorn
- HTTPX
- Pydantic
- PyMuPDF

**AI and Retrieval**
- Ollama
- Qwen3 4B
- BGE-M3
- FlagEmbedding
- PyTorch
- Transformers

**Data and Storage**
- PostgreSQL
- pgvector
- Redis

## 📁 Repository Layout

```text
ScholarLens/
│
├── backend/
│   ├── main.py
│   ├── ollama_service.py
│   ├── db.py
│   ├── db_rag.py
│   ├── preprocessing_rag.py
│   ├── populate_db.py
│   ├── redis_client.py
│   ├── requirements.txt
│   └── data/
│       └── research_papers.pdf
│
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── services/
    │   └── App.jsx
    ├── package.json
    └── vite.config.js
```

## ⚙️ Running the Project Locally

### Requirements

Make sure the following tools are available:

- Python 3.10 or newer
- Node.js 18 or newer
- PostgreSQL with the pgvector extension
- Redis-compatible server
- Ollama

### 1. Get the source code

```bash
git clone YOUR_REPOSITORY_URL
cd ScholarLens
```

Replace `YOUR_REPOSITORY_URL` with your GitHub repository URL.

### 2. Prepare the databases

Create two PostgreSQL databases:

- `chatdb` — stores conversations and chat sessions.
- `ragdb` — stores document chunks and their vector embeddings.

Enable pgvector in the RAG database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

The application uses the database tables defined in its backend database modules.

### 3. Configure Redis

Start a Redis-compatible server and make sure it is accessible from the backend.

### 4. Configure Ollama

Install Ollama and download a compatible language model.

Example:

```bash
ollama pull qwen3:4b
```

### 5. Configure environment variables

Create a `.env` file inside the backend directory.

```env
CHAT_DB_NAME=chatdb
CHAT_DB_USER=postgres
CHAT_DB_PASSWORD=your_password
CHAT_DB_HOST=localhost
CHAT_DB_PORT=5432

RAG_DB_NAME=ragdb
RAG_DB_USER=postgres
RAG_DB_PASSWORD=your_password
RAG_DB_HOST=localhost
RAG_DB_PORT=5432

REDIS_HOST=localhost
REDIS_PORT=6379

OLLAMA_BASE_URL=http://localhost:11434
```

Use your own database credentials. Never upload `.env` or API keys to a public repository.

### 6. Install backend dependencies

```bash
cd backend

python -m venv .venv
```

Activate the environment and install the dependencies:

```bash
# Windows PowerShell
.\.venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

If setting up a fresh database, process the research papers once:

```bash
python populate_db.py
```

Start the API:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

Backend API documentation:

```text
http://localhost:8000/docs
```

### 7. Start the frontend

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

Open the local development URL displayed by Vite in your terminal.

## 🔌 API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Checks backend service status |
| GET | `/api/models` | Retrieves available language models |
| POST | `/api/chat` | Processes a message and streams the response |
| POST | `/api/stop` | Handles stopping an active response |
| POST | `/api/chat/new` | Creates a conversation |
| POST | `/api/chat/delete` | Removes a conversation |
| POST | `/api/chat/rename` | Updates a conversation title |
| GET | `/api/chat/sessions` | Retrieves conversation sessions |
| GET | `/api/messages` | Loads paginated conversation messages |

## 📚 Research Collection

The current knowledge base contains research and learning material covering:

- **Attention Is All You Need** — The Transformer architecture and attention mechanisms.
- **Build a Large Language Model (From Scratch)** — LLM concepts and implementation.
- **HybridRAG** — Combining knowledge graphs with vector retrieval.
- **Modular RAG** — Different components and approaches to RAG systems.
- **RAG Research Paper** — Foundations of Retrieval-Augmented Generation.
- **VL-JEPA** — Vision-language joint embedding research.
- **Prompt Engineering for LLMs** — Techniques for designing effective prompts.

Additional PDF documents can be incorporated by updating the document processing pipeline and running the indexing process.

## 🔮 Future Improvements

- Support for additional LLM providers.
- Better source attribution in generated responses.
- Improved document-level retrieval and filtering.
- Multi-user authentication and access control.
- Cloud deployment and scalable infrastructure.
- More advanced retrieval and response evaluation.

## 📄 License

This project is intended for educational and portfolio purposes. Add an appropriate open-source license before permitting reuse or redistribution.

---

**ScholarLens — Making research papers easier to explore with AI.**