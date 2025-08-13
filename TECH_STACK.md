## Oraicle Chat – Tech Stack and Code Map

This document summarizes the technologies in use and maps them to concrete files/functions in the repository so any developer can quickly navigate, extend, and deploy the system.

### Repos and Deployments
- Canonical app repo: `Perpernet/oraiclechatvercelproduction` (branch `main`) – deployed on Vercel (single canonical project recommended).
- External PDF parser repo: `Perpernet/pdf-parser-service` – Docker app deployed on Render.

### Core Technologies
- Web framework: Next.js (Pages Router), React 18
- Styling: Tailwind CSS (+ custom base styles for `<progress>`), minimal CSS modules
- TypeScript across client and server code
- API layer: Next.js API routes under `pages/api/*`
- Data export: SheetJS (`xlsx`) and `pdf-lib`
- PDF parsing (external): FastAPI + pdfplumber + camelot + optional OCR (pytesseract), deployed on Render

### Key Environment Variables (Vercel)
- `PDF_PARSER_URL` (required): `https://pdf-parser-service-x7s3.onrender.com`
- Optional service keys (as configured): `ORAICLE_API_KEY`, `WEATHER_API_KEY`, `BRAVE_SEARCH_API_KEY`, etc.

### High-Level Flow
1) UI sends a message via `POST /api/chat/completion` with optional oracles and files
2) Server orchestrates: adds oracle context → invokes model → returns answer, costs, and downloads (e.g., Excel)
3) For PDFs: client pre-calls the external parser one-file-at-a-time to avoid Vercel body limits and forwards only parsed metadata

### Frontend (React / Next.js Pages)
- Chat UI and state
  - `components/ChatInterface.tsx`: Main interactive chat interface and file UX
  - `contexts/ChatContext.tsx`: Chat state, sendMessage(), client pre-parse for PDFs, payload shaping
  - `components/ChatMessage.tsx`: Message rendering, “Download Excel” action
  - `components/CostDisplay.tsx`: Displays per-message cost breakdown (models/oracles/vision)

- Document extraction panel and utilities
  - `components/DocumentExtractionPanel.tsx`: Multi-file extraction UI (TXT/MD/JSON/CSV/XLSX/PDF)
  - `components/TestingPanel.tsx`: Testing modes, synonyms configuration, embedding extraction panel

- Styling
  - `tailwind.config.js`: Tailwind config + custom base for `<progress>` element
  - `styles/globals.css`: Global styles (light/dark base colors)

### API Routes (Next.js)
- Chat and orchestration
  - `pages/api/chat/completion.ts`: Main orchestration entry; builds system prompt, runs oracles, streams model output
    - PDF handling:
      - Accepts `pdf_parser_results` (client pre-parsed) to avoid re-upload
      - Fallback path sends PDFs one-by-one to internal proxy to avoid 413 limits

- Oracles
  - `pages/api/oracles/pdf-parser.ts`: Proxy to external parser; requires `PDF_PARSER_URL`
  - `pages/api/oracles/weather.ts`, `pages/api/oracles/web-search.ts`, etc.: Additional services

- Data export
  - `pages/api/export/xlsx.ts`: Server-side Excel generation; returns signed download URL
  - `pages/api/export/xlsx-from-base64.ts`: Stores uploaded XLSX (base64) and returns signed URL

- Extraction (batch)
  - `pages/api/extract.ts`: Batch file extraction; outputs TXT/MD/JSON/CSV/XLSX/PDF; canonical "Items" where possible

### External PDF Parser (Render)
- Repo: `Perpernet/pdf-parser-service`
- Entrypoint: `services/pdf-parser/app/main.py`
  - `GET /health` → `{ ok: true }`
  - `POST /parse` → `{ success, data: { results: [...] }, billing }`
  - Uses: `pdfplumber`, `camelot` (lattice/stream), optional OCR via `pytesseract`
  - Heuristics: per-page text extraction, table detection, basic confidence + summary

### File Processing Utilities
- `utils/universalFileProcessor.ts`: Unified processor interfaces, metadata (pages, ocrUsed flag), and helpers
- `utils/enhancedPDFProcessor.ts`: Advanced PDF extraction pipeline (used by extraction endpoints)

### Pricing & Billing
- Models pricing table: in `pages/api/chat/completion.ts` (per-1K tokens)
- Oracle pricing: `utils/pricing/OraicleServicesPricing.ts` (e.g., PDF parser $0.0015/page)
- Vision usage: accounted in chat completion when OCR/vision is used

### Excel Generation (Best-practice Canonical Items)
- `pages/api/export/xlsx.ts`:
  - Parses markdown/CSV/text fallback
  - Builds canonical Items sheet (Product/SKU/Quantity/Unit Price/Original Price/Discount/Line Total/Currency/Attributes/Source)
  - Numeric normalization, currency parsing, dedupe/merge, diagnostics sheet

### Signed Downloads (Ephemeral Storage)
- `utils/storage/TempFileStore.ts`: In-memory blob store with short-lived signed URLs used by export endpoints

### System Prompting and Modes
- System prompt and optional extraction-mode addendum are constructed in `pages/api/chat/completion.ts`
- Addendum is only appended when PDF/vision or similar parsing oracles are active
- RAW (models-only) mode suppresses system prompt for pure LLM tests

### Payload Limits Strategy (Vercel 413)
- Client pre-parses PDFs (one-by-one) in `contexts/ChatContext.tsx` → attaches `pdf_parser_results` → server uses results directly
- Server fallback also calls the PDF proxy one-by-one when raw files arrive

### Orphan Detection & Code Health
- `scripts/find-orphans.js`: Import-graph scan; ignores configs and `utils/legacy/`
- `utils/legacy/`: Archived modules retained for reference without impacting build

### Local Development
- `.env.local`: set `PDF_PARSER_URL` to Render URL
- `npm run dev` (Next.js)
- Parser runs independently on Render; no local dependency required for basic flows

### Deployment Checklist
- Vercel project (canonical): connected to `Perpernet/oraiclechatvercelproduction` (`main`)
- Env Vars set (especially `PDF_PARSER_URL`)
- Render parser is live (`/health` 200) and public
- Optional: Restrict Vercel to the single canonical project; disconnect duplicates

### Testing Mode and Plans
- Current deployments use free tiers where possible:
  - Vercel: Hobby
  - Render parser: Free Web Service (cold starts/spin‑down expected)
  - Oracles that incur costs are disabled by default unless explicitly configured


