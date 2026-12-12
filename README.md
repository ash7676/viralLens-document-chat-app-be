# ViralLens Document Chat API

ViralLens is a document question-answering backend. Users can create an account, upload PDF documents, and ask questions grounded in a document's contents. The service extracts and chunks PDF text, stores embeddings, retrieves relevant chunks, and generates an answer with citations.

## Features

- Email and password sign-up and sign-in
- HTTP-only JWT cookie authentication
- PDF upload to Supabase Storage
- PDF text extraction and chunking with page numbers and character offsets
- 1024-dimensional document and query embeddings through Voyage AI
- User- and document-scoped retrieval from the current, ready document version
- Grounded answer generation with Gemini and source citations

## Technology

- Node.js and TypeScript
- Express 5
- PostgreSQL, Prisma 7, and pgvector
- Supabase Storage
- Voyage AI embeddings
- Google Gemini
- PDF.js

## Requirements

- Node.js 22.13 or later (or Node.js 24 or later)
- npm
- A PostgreSQL database with the pgvector extension
- A Supabase project and a private Storage bucket named `documents`
- Voyage AI and Gemini API keys

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example file and replace every placeholder with your own values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Secret used to sign authentication tokens; use a long, random value |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service-role key used by the backend to access Storage |
| `VOYAGE_API_KEY` | Voyage AI API key for document and query embeddings |
| `GEMINI_API_KEY` | Google Gemini API key for answer generation |

Keep `.env` private. Never expose the Supabase service-role key or other API keys in client-side code or version control.

### 3. Prepare the database and storage

Enable pgvector in the target PostgreSQL database before applying migrations:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Create a **private** Supabase Storage bucket named `documents`. The backend stores uploaded PDFs there and downloads them during processing.

Apply the Prisma migrations and generate the Prisma client:

```bash
npx prisma migrate deploy
npx prisma generate
```

### 4. Run the server

Start the development server with automatic reload:

```bash
npm run dev
```

The API listens on `http://localhost:3000`.

To compile and run the production build:

```bash
npm run build
npm start
```

## API

JSON request bodies should use `Content-Type: application/json`. Authenticated endpoints use the `accessToken` HTTP-only cookie set by sign-up or sign-in.

### Health check

```http
GET /health
```

### Sign up

```http
POST /auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "choose-a-password"
}
```

Creates an account and sets the `accessToken` cookie.

### Sign in

```http
POST /auth/signin
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "your-password"
}
```

Sets the `accessToken` cookie on success.

### Get the signed-in user

```http
GET /auth/me
Cookie: accessToken=<token>
```

### Sign out

```http
POST /auth/signout
```

Clears the `accessToken` cookie.

### Upload a PDF

```http
POST /documents
Cookie: accessToken=<token>
Content-Type: multipart/form-data

file: <PDF file>
```

The multipart form field must be named `file`. Uploads are limited to one PDF file of up to 10 MiB. The PDF is stored first, and processing runs asynchronously so large files do not keep the upload request open. The response is `202 Accepted` and includes the created document with its initial version status.

### Check document processing status

```http
GET /documents/:documentId/status
Cookie: accessToken=<token>
```

Returns the current version's processing status (`PENDING`, `PROCESSING`, `READY`, or `FAILED`). The document must belong to the authenticated user. Poll this endpoint until processing reaches `READY` or `FAILED` before asking questions.

### Ask a question about a document

```http
POST /documents/:documentId/query
Cookie: accessToken=<token>
Content-Type: application/json

{
  "question": "What does the document say about ...?"
}
```

The endpoint embeds the question, retrieves up to five relevant chunks from the specified document's current ready version, and returns a generated answer and citations. A document must belong to the authenticated user. Documents that are not ready or have no embedded chunks may yield an answer indicating that the available context is insufficient.

Example success response:

```json
{
  "status": "success",
  "data": {
    "documentId": "document-id",
    "question": "What does the document say about ...?",
    "answer": "Answer based on the retrieved document text.",
    "citations": [
      {
        "chunkId": "chunk-id",
        "pageNumber": 2
      }
    ]
  }
}
```

## Example workflow with curl

Sign up and save the authentication cookie:

```bash
curl -i -c cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"email":"user@example.com","password":"choose-a-password"}' \
  http://localhost:3000/auth/signup
```

Upload a PDF using the saved cookie:

```bash
curl -i -b cookies.txt \
  -F 'file=@./sample.pdf' \
  http://localhost:3000/documents
```

Copy the document `id` from the upload response and use it to ask a question:

```bash
curl -i -b cookies.txt \
  -H 'Content-Type: application/json' \
  -d '{"question":"What are the main points?"}' \
  http://localhost:3000/documents/<document-id>/query
```

The cookie file contains an authentication token; keep it private and remove it when finished.

## Document processing and retrieval

1. The backend validates the uploaded file and stores it in the `documents` bucket.
2. PDF.js extracts page text. The chunker splits text into chunks of up to 3,000 characters, with a 500-character overlap.
3. Voyage AI generates 1024-dimensional embeddings for each chunk.
4. Chunks, page numbers, and character offsets are stored in PostgreSQL; embeddings are stored using pgvector. Processing status is updated asynchronously and can be checked through the document status endpoint.
5. For a question, the backend generates a query embedding and compares it with chunks belonging to the user's specified document and its current version with `READY` status.
6. Gemini receives the retrieved text as untrusted context and is instructed to answer only from that context and cite its sources.

## Project layout

```text
frontend/
  src/app/           Next.js document chat interface
src/
  controllers/       HTTP request handlers
  lib/               Prisma, Supabase, and Gemini clients
  middleware/        Authentication, logging, and upload handling
  routes/            Express routes
  services/          Authentication, PDF processing, embeddings, retrieval, and answers
prisma/
  migrations/        PostgreSQL schema migrations
  schema.prisma      Prisma data model
```

## Frontend

The Next.js app is in `frontend/` and proxies browser API requests through Next.js to the backend. This keeps browser requests same-origin so the backend's HTTP-only authentication cookie can be used without configuring browser CORS.

Start the backend from the repository root:

```bash
npm run dev
```

In another terminal, configure and start the frontend:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

The frontend runs at `http://localhost:3001`. `BACKEND_API_URL` in `frontend/.env.local` should point to the backend base URL; it defaults to `http://localhost:3000`.

The interface supports sign-up, sign-in, PDF upload, document-scoped questions, cited answers, and sign-out. Since the backend does not currently have a document-list endpoint, the frontend remembers uploaded document IDs and titles in browser local storage for each signed-in user. Chat history is kept in the current page session.

## Development notes

- `npm run build` runs the TypeScript compiler.
- Run `npm run build` and `npm run lint` from `frontend/` to verify the Next.js app.
- `npm test` is currently a placeholder; an automated test suite has not been configured.
- The server port is currently fixed at `3000`.
- PDF processing runs in the backend process after the upload response; if the server restarts during processing, the upload may need to be retried.
