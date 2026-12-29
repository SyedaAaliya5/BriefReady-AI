# BriefReady AI — Technical Architecture

**HackWithPune Round 3 Final Submission**  
**Live Application:** https://brief-ready-ai-eta.vercel.app/  
**Repository:** https://github.com/SyedaAaliya5/BriefReady-AI

---

## 1. System Overview

**BriefReady AI** is a browser-first, single-page React application that helps freelancers turn vague, unstructured client requests into scoped, risk-aware, export-ready project briefs before committing to development.

### Primary User Journey
1. **Authenticate:** Sign up or log in using Firebase Authentication (Email/Password or Google OAuth), or use the public judge demo account via the login card.
2. **Onboard Profile:** Record professional title, bio, technical skills, experience level, preferred domains, work preferences, and tools.
3. **Submit Client Request:** Paste text or upload a `.pdf`, `.docx`, `.txt`, or `.md` document on `/projects/new` (or pick a built-in sample request).
4. **Analyze On Demand:** Open any of the eight intelligence modules inside the authenticated workspace. Each module reads the saved project record and derives structured, explainable outputs locally.
5. **Refine & Export Brief:** Edit the generated 12-section brief, add custom sections, save locally (with auto-save), and export to **PDF** (`jspdf`) or genuine **Microsoft Word (`.docx`)** (`docx` OOXML).

> **Important architectural honesty:** The current intelligence layer is **100% deterministic, rule-based JavaScript**. It does **not** call a live Large Language Model API (ChatGPT, Claude, Gemini, etc.) and does **not** operate a custom backend server or cloud database.

---

## 2. Technology Stack

All packages below are verified directly in `package.json`:

| Layer | Technology | Version | Role |
|---|---|---|---|
| Frontend Framework | `react`, `react-dom` | `^19.3.1` | Component UI and state management |
| Build Tool & Dev Server | `vite`, `@vitejs/plugin-react` | `^8.4.5` / `^6.4.0` | Fast ES-module bundling and route-level code splitting |
| Routing | `react-router-dom` | `^7.18.8` | Client-side routing with `GuestRoute` / `ProtectedRoute` guards |
| Styling & Icons | `tailwindcss`, `@tailwindcss/vite`, `lucide-react` | `^4.3.5` / `^1.96.0` | Utility-first responsive UI and icons |
| Authentication | `firebase` (Auth SDK) | `^13.5.1` | Email/Password, Google OAuth, password reset, session persistence |
| Document Parsing | `pdfjs-dist`, `mammoth` | `^6.5.438` / `^1.13.1` | Client-side PDF and DOCX text extraction |
| Document Export | `jspdf`, `docx` | `^4.2.1` / `^9.22.0` | Client-side A4 PDF and OOXML `.docx` generation |
| Local Persistence | Browser `localStorage` | Web API | Per-user profiles, projects, analysis outputs, preferences |
| Hosting & SPA Routing | Vercel (`vercel.json`) | — | Static hosting with catch-all rewrite to `/index.html` |

---

## 3. High-Level Architecture

BriefReady AI cleanly separates **remote identity** (Firebase Authentication) from **local workspace data** (browser `localStorage`).

```mermaid
flowchart TD
    subgraph Remote["Remote Managed Service"]
        FB["Firebase Authentication (Email/Password, Google OAuth, Reset)"]
    end

    subgraph Browser["Browser Client (React 19 + Vite SPA)"]
        UI["AuthContext & RouteGuards"]
        INPUT["NewProjectAnalysisPage (Paste / Sample / Upload)"]
        PARSER["documentParser.js (pdfjs-dist / mammoth / File.text)"]
        LS["localStorage (briefready_* scoped by usernameKey)"]
        CTX["projectContextEngine.js (buildProjectContext)"]

        M1["1. Assumption Simulator"]
        M2["2. Skill-to-Scope Matching"]
        M3["3. Smart Question Generator"]
        M4["4. Impact Analysis"]
        M5["5. Project Brief Generator"]
        M6["6. Deliverables Checklist"]
        M7["7. Scope Change Detector"]
        M8["8. Product Readiness Score"]

        BRIEF["Editable 12-Section Brief State"]
        PDF["pdfExporter.js (jsPDF)"]
        DOCX["docxExporter.js (docx / OOXML)"]
    end

    FB <--> UI
    UI --> INPUT
    INPUT --> PARSER
    PARSER --> LS
    LS --> CTX

    CTX --> M1
    CTX --> M2
    CTX --> M7
    M1 --> M3
    M2 --> M3
    M1 --> M4
    M2 --> M4
    M3 --> M4
    M1 --> M5
    M2 --> M5
    M3 --> M5
    M4 --> M5
    M7 --> M5
    M5 --> M6
    M1 & M2 & M3 & M4 & M5 & M6 & M7 --> M8

    M1 & M2 & M3 & M4 & M5 & M6 & M7 & M8 --> LS
    M5 --> BRIEF
    BRIEF --> PDF
    BRIEF --> DOCX
```

### Layer Responsibilities
- **Authentication Layer (`src/utils/firebase.js`, `src/context/AuthContext.jsx`, `src/components/RouteGuards.jsx`):** Handles identity, session state via `onAuthStateChanged`, persistence mode, and loading guards.
- **Document Parsing Layer (`src/utils/documentParser.js`):** Extracts text locally from uploaded files; files never leave the browser.
- **Shared Context Engine (`src/utils/projectContextEngine.js`):** Transforms raw `project.clientRequest` and metadata into a normalized, traceable intermediate representation.
- **Analysis Modules (`src/utils/*Engine.js`):** Eight on-demand pure JavaScript engines reading the shared context and upstream saved results.
- **Persistence Layer (`src/utils/storage.js`, `src/utils/projects.js`, `src/hooks/useUserProjects.js`):** Safely reads/writes JSON in `localStorage` and broadcasts cross-component/cross-tab updates via `briefready:projects-updated` and `storage` events.
- **Export Layer (`src/utils/pdfExporter.js`, `src/utils/docxExporter.js`):** Dynamically imports `jspdf` or `docx` and exports the live edited brief.

---

## 4. Shared Project Context Engine

`src/utils/projectContextEngine.js` (`buildProjectContext(project)`) is the single shared foundation imported by all eight intelligence modules, eliminating duplicated keyword parsing and cross-module contradictions.

### Core Mechanisms
- **Original Request Preservation:** Always keeps `originalRequest.text` verbatim alongside line-numbered, traceable `clauses` (`{ id, text, sourceLine, isNegated, ambiguousTerms }`). Never mutates the saved project record.
- **Whole-Word Matching:** `hasWholeWord()`, `hasAnyWholeWord()`, and `findMatchedWords()` use escaped boundary regexes (`(?<![A-Za-z0-9])...(?![A-Za-z0-9])`) to eliminate false positives such as:
  - `'ai'` matching `email`, `daily`, `main`, `detail`
  - `'ml'` matching `html`
  - `'app'` matching `approach`, `happy`, `whatsapp`
  - `'fast'` matching `breakfast`
  - `'address'` matching `email address`
  - `'rs'` matching `hours`, `orders`, `customers`
- **Negation Awareness:** `isClauseNegated()` detects explicit exclusion phrasing (`no`, `not`, `without`, `exclude`, `out of scope`, `not required`, `phase 2`) while ignoring constructive phrases such as `"not just a blog"`.
- **Structured Extraction:**
  - **Identity & Entities:** `clientName` (supporting metadata lines, single/multi-line sign-offs like `"Thank you,\nAlex Morgan"`, and strictly capitalized preposition matches), `businessName` (both `"called Sweet Crumbs"` and leading `"Sweet Crumbs bakery"` patterns), `suggestedTitle`, `productsOrServices`, `pagesOrSections`, `userRoles`, and `thirdPartyServices`.
  - **Classification:** `primaryDomain`, `projectType` (`showcase-website`, `portfolio-website`, `ordering-platform`, `healthcare-portal`, `marketplace`, `ai-tool`, `booking-portal`, `web-app`), and `isTransactional`.
  - **Constraints:** Preserves **both** client-preferred timeline (`clientPreferred`, e.g. `2–3 weeks`) and freelancer target date (`freelancerTargetDate`, e.g. `January 14, 2027`) without overwriting either; distinguishes fixed numerical budgets from `requested-estimate` requests.
  - **Dependencies & Classification:** Separates client-provided content dependencies (adapted for portfolio vs. showcase/menu sites) from actual API/integration dependencies — ordinary profile hyperlinks (`LinkedIn`, `Behance`, `GitHub`, etc.) do **not** trigger API-credential dependencies unless embeds/APIs/integrations are requested.
  - **Contradictions & Missing Info:** Flags any topic that appears both positively requested and explicitly excluded, and tracks missing budget, deadline, tech stack, hosting, and audience gaps.

### Certainty Classifications
| Label | Meaning |
|---|---|
| `explicit` | Directly stated in the client request or project metadata |
| `inferred` | Strongly implied operational/technical need (not verbatim requested) |
| `assumption` | Ambiguous/subjective phrasing requiring client confirmation |
| `unknown` | Missing information (e.g., no deadline, no fixed budget) |
| `excluded` | Explicitly negated or marked out of scope by the client |

---

## 5. Eight Intelligence Modules

Modules execute **on demand** when a freelancer opens each page (not concurrently in a background pipeline). All engines return deterministic, structured objects saved under `project.analysis.*`.

| # | Module & Engine | Inputs & Dependencies | Processing Responsibility | Output |
|---|---|---|---|---|
| 1 | **Assumption Simulator**<br>`src/utils/assumptionEngine.js` | `project`, `buildProjectContext(project)` | Identifies ambiguous/subjective statements, missing constraints (reusing `context.constraints`), domain-specific gaps (bakery/showcase, content ownership, e-commerce, healthcare, AI, etc.), and explicit contradictions. Skips excluded topics; strictly requires canonical `ai-ml` topic before firing `rule-ai`. | Categorized assumptions with A/B/C interpretations, ambiguity level, complexity, and decision state (`pending`, `needs_confirmation`, `accepted`, `rejected`). |
| 2 | **Skill-to-Scope Matching**<br>`src/utils/skillMatchEngine.js` | `project`, saved `profile.skills`/`tools`/`experienceLevel`, `overrides`, `buildProjectContext` | Scores extracted requirements strictly against saved skills/tools (ignoring `preferredDomains`). Excludes unrequested backend/DB on simple showcase/portfolio sites and separates external dependencies from personal skill scoring with an explicit scoring note. | Weighted `compatibilityPercent`, `matched`/`partial`/`missing`/`external` items, difficulty tier, and capability recommendation. |
| 3 | **Smart Question Generator**<br>`src/utils/questionEngine.js` | `project`, `buildProjectContext`, saved `assumptions` & `skillMatch` | Generates prioritized questions (`Critical`, `Important`, `Optional`) tailored to project type, contradictions, missing metadata, and open assumption/skill gaps. Avoids asking for timeline/budget already answered in `clientRequest` and skips excluded topics. | Deduplicated question list with selection state, priority, category, source, and answer fields. |
| 4 | **Impact Analysis**<br>`src/utils/impactEngine.js` | `project`, `buildProjectContext`, saved `assumptions`, `skillMatch`, `smartQuestions` | Evaluates Time, Cost, Technical, Scope, and Resource impacts using shared context constraints (`time-preferred-target`, `cost-estimate-requested`, `scope-contradictions`, `time-content-dependency`) and qualitative risk vectors. | Findings, 7-vector risk matrix, indicative complexity/timeline range, and prioritized recommendations. |
| 5 | **Project Brief Generator**<br>`src/utils/briefEngine.js` | `project`, `buildProjectContext`, saved `assumptions`, `skillMatch`, `smartQuestions`, `impactAnalysis`, `scopeChanges` | Compiles a 12-section structured brief. Uses `resolveBriefProjectTitle()` (respecting `titleSource`: `user_entered` vs `auto_filename` vs `auto_generated`), domain-aware problem statements, three-way timeline alignment, accurate budget classification, dynamic contact/portfolio/bakery features, and conditional NFR/tech/Phase-2/acceptance criteria. | Editable 12-section document (`sections[]`) + `scopeSignature` fingerprint + custom section support. |
| 6 | **Deliverables Checklist**<br>`src/utils/deliverablesEngine.js` | `project`, `buildProjectContext`, saved `projectBrief` & `skillMatch` | Generates scaled deliverables from the **shared context** (never scanning *Explicit Exclusions* in brief text). Omits backend/DB/auth/payment/architecture boilerplate on simple showcase/portfolio sites; supports non-destructive merging via `mergeDeliverablesWithBrief()`. | Prioritized checklist grouped by Planning, Design, Development, Testing, and Deployment/Handover with progress metrics. |
| 7 | **Scope Change Detector**<br>`src/utils/scopeChangeEngine.js` | Baseline `clientRequest` + updated request text | Splits clauses, tokenizes against stop words, computes Jaccard similarity + expanded `TOPIC_BUCKETS`, checks whole-word ambiguous terms, and handles negated additions consistently as `type: 'removed'` / `decision: 'pending'`. | Immutable version history classifying clauses (`added`, `modified`, `removed`, `unchanged`, `ambiguous`) with 7-area impact notes. |
| 8 | **Product Readiness Score**<br>`src/utils/readinessEngine.js` | `project`, `buildProjectContext`, all 7 saved module outputs | Computes a transparent 0–100 score across 9 weighted categories (15+12+12+14+10+13+8+8+8). Rewards concrete extracted features and confirmed decisions (not mere saving/clicks), weights Critical > Important > Optional, and avoids double-counting external dependencies. | Total score, level (`Ready to Start`, `Almost Ready`, `Needs Clarification`, `High Risk`), per-category evidence/missing items, and action links. |

---

## 6. Authentication and User Isolation

- **Managed Identity (`src/utils/firebase.js`, `src/context/AuthContext.jsx`):**
  - Supports **Email/Password** registration (full name, username, 5-rule password strength check, confirm password) and login.
  - Supports **Google OAuth** (`signInWithPopup` with `prompt: 'select_account'`).
  - Supports **Forgot Password** (`sendPasswordResetEmail`).
  - Monitors session state asynchronously with `onAuthStateChanged`; `ProtectedRoute` and `GuestRoute` (`src/components/RouteGuards.jsx`) render a loading screen until Firebase resolves.
  - Maps "Remember login session" to `browserLocalPersistence` vs `browserSessionPersistence`.
- **Identity-to-Workspace Mapping (`src/utils/auth.js`):**
  - Maps each Firebase `uid` to a sanitized `{ username, usernameKey }` entry stored in `briefready_user_meta` (no passwords or auth tokens stored by BriefReady AI).
  - Existing profile and project records remain keyed by `usernameKey`.
- **Judge Demo Account (`src/utils/demoSeed.js`):**
  - Reads `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` strictly from environment variables (never hardcoded in source).
  - Uses standard Firebase Authentication (no bypass).
  - On first login for the demo email only, seeds a complete demo profile and two projects (*Sweet Crumbs Bakery Website* and *Personal Portfolio Website*) only if the demo account has zero existing projects. Never touches ordinary user accounts or overwrites existing demo data.
- **Important Security Boundary:** `localStorage` scoping separates accounts logically inside one browser profile, but it does **not** provide server-side authorization, encryption, or cloud isolation.

---

## 7. Data Storage and Persistence

All application data (other than Firebase Auth identity/session) is stored in browser `localStorage` using safe JSON wrappers in `src/utils/storage.js`:

| Storage Key (`src/utils/constants.js`) | Contents |
|---|---|
| `briefready_language` | Selected UI language (`en` / `hi`) |
| `briefready_user_meta` | Map of Firebase `uid` → `{ username, usernameKey }` (non-secret metadata only) |
| `briefready_profiles` | Map of `usernameKey` → freelancer onboarding/profile record |
| `briefready_projects` | Map of `usernameKey` → array of project records (`clientRequest`, metadata, `titleSource`, `analysis.*`) |

*(Legacy local-only constants `ACCOUNTS` and `SESSION` remain reserved in `constants.js` for reference only and are not used for Firebase credentials or tokens.)*

- **Auto-Save & Reopening:** `BriefGeneratorPage.jsx` uses a 650ms debounced auto-save (`scheduleAutoSave`) to persist edits immediately to `localStorage`, updating `updatedAt`, `hasBrief`, and `scopeSignature`. Reopening any project restores saved outputs directly from `localStorage`.
- **Live Sync:** `useUserProjects` listens to both the custom `briefready:projects-updated` event and browser `storage` events to keep the dashboard and module views synchronized.
- **Limitation:** Data lives solely in the current browser on the current device; clearing site data removes saved projects, and there is no cross-device cloud sync.

---

## 8. Document Processing and Export

### Input Parsing (`src/utils/documentParser.js`)
- Validates extensions (`.pdf`, `.docx`, `.txt`, `.md`), non-empty size, and 10 MB max limit.
- **PDF (`pdfjs-dist`):** Extracts text per page using `page.getTextContent()` and reconstructs line breaks and paragraph gaps from `item.hasEOL` and Y-coordinate deltas (`transform[5]`). Scanned image-only PDFs return a clear manual-paste error.
- **DOCX (`mammoth`):** Calls `mammoth.extractRawText({ arrayBuffer })`.
- **TXT / MD:** Reads via `file.text()`.
- **Title Provenance (`src/pages/NewProjectAnalysisPage.jsx`, `src/utils/projects.js`):** Tracks `titleSource` (`auto_generated`, `auto_filename`, `user_entered`) so generic filenames like `freelance-website-request.pdf` yield to context-derived titles, while custom user-typed titles are always preserved.

### Output Export (`src/utils/pdfExporter.js`, `src/utils/docxExporter.js`)
- **PDF (`jspdf`):** Generates an A4 brief with a navy/teal cover banner, numbered section bands, formatted bullets, and page-numbered footer.
- **DOCX (`docx`):** Dynamically imports `docx` and generates a genuine OOXML `.docx` archive containing a Title, metadata summary, shaded numbered Heading 2 section blocks, bold key-value metadata lines, native Word bullets (`bullet: { level: 0 }`), section dividers, and a page-numbered footer (`Page X of Y`). Empty/optional sections render safely as italic *"No details recorded yet."*
- **Latest Edited State & Shared Override Sync:** Both exporters read the live React `sections` state (never stale saved data) and run `resolveBriefProjectTitle()` and `resolveSectionsForExport()` from `src/utils/briefEngine.js`. When a user overrides `project.clientName`, the override is applied consistently to the document header, `Client Name:` line in Overview, and exact extracted-name mentions in Problem Statement — **without** mutating saved state or altering the verbatim `Project Summary`.

---

## 9. Reliability and Error Handling

Verified in the current codebase:
- **Storage safety (`src/utils/storage.js`):** Probes `localStorage` availability and wraps `JSON.parse` / `setItem` in `try/catch` so restricted environments do not crash the UI.
- **Input & upload validation:** `validateProjectRequestInput()` enforces minimum length and title bounds; `validateUploadFile()` rejects unsupported extensions, empty files, and >10 MB uploads; `NewProjectAnalysisPage.jsx` prevents accidental duplicate submissions within 60 seconds.
- **Firebase error mapping (`src/utils/firebase.js`):** Translates common Firebase error codes (`invalid-credential`, `email-already-in-use`, `popup-closed-by-user`, `popup-blocked`, `too-many-requests`, `unauthorized-domain`, etc.) into readable messages, and cleanly detects missing required `VITE_FIREBASE_*` env vars.
- **Async auth hydration (`src/components/RouteGuards.jsx`):** Displays a loading screen while `onAuthStateChanged` resolves to avoid false redirects on refresh.
- **Export resilience:** Both `exportBriefToPdf()` and `exportBriefToDocx()` catch runtime errors and return `{ ok: false, error }` notices instead of crashing the page.
- **Remaining limitations:** Cached module outputs saved in `localStorage` before an upstream edit require manual **Regenerate** / **Recalculate** to refresh; multi-column or scanned PDFs can require manual cleanup.

---

## 10. Testing and Verification

| Verification Check | Command / Method | Latest Result |
|---|---|---|
| Intelligence & cross-module regression suite | `node scripts/verify-intelligence.mjs` | **62 passed, 0 failed** |
| Programmatic DOCX OOXML validation | Node `Packer.toBuffer(doc)` inspection | **Passed** (`504b0304` ZIP magic, contains `word/document.xml`, live edit & empty section handled, non-mutating client-name override sync) |
| Production build | `npm run build` | **Succeeded** cleanly (Vite `8.4.5`) |

- **Automated coverage:** `scripts/verify-intelligence.mjs` tests all 8 engines against the Sweet Crumbs showcase bakery, online-ordering bakery, simple portfolio, full Personal Portfolio PDF text, all 4 built-in samples, false-positive keyword traps, explicit exclusions, contradictions, email vs. notification distinctions, three-way timeline alignment, budget estimate requests, title provenance, and readiness calibration.
- **Manual verification scope:** There is **no** automated end-to-end browser test suite (Playwright/Cypress). Firebase login flows, live browser PDF upload, demo account persistence, and visual layout inspection of exported PDF/DOCX files in Microsoft Word / Google Docs remain manual checks.

---

## 11. Security and Privacy Considerations

- **Firebase-managed auth:** Password credential handling, email/password authentication, Google OAuth tokens, and password reset emails are managed entirely by Firebase Authentication — never stored in BriefReady AI's `localStorage` keys.
- **Environment variables & demo exposure:** Firebase Web App configuration (`VITE_FIREBASE_*`) and optional judge demo variables (`VITE_DEMO_EMAIL`, `VITE_DEMO_PASSWORD`) are loaded from `.env.local` (gitignored via `*.local`) and Vercel environment settings. Because they use Vite's `VITE_` prefix, `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD` are intentionally embedded into the frontend bundle so the login page can render the public demo card — they are exclusively for a dedicated, non-sensitive demo account and must **never** be reused for personal or production accounts.
- **Public client config note:** Standard Firebase web config values identify the Firebase project in the client bundle and are not backend secrets or service-account keys. No service-account credentials exist in this repository.
- **Local storage transparency:** Browser `localStorage` is plaintext and accessible to anyone with access to the browser profile/DevTools or same-origin scripts. It is **not** encrypted storage and **not** a server-side trust boundary.
- **Vercel SPA routing:** `vercel.json` provides a standard catch-all rewrite to `/index.html` for React Router routes without affecting static assets.

---

## 12. Known Limitations and Future Improvements

### Current Limitations
- Deterministic, rule-based JavaScript engine — no live LLM API.
- Browser-only `localStorage` persistence — no cloud database or cross-device sync.
- No conversational multi-turn intake interface.
- No WhatsApp/SMS/phone authentication.
- No payment gateway, billing, or subscription tiers.
- No automated E2E browser test suite.
- Multi-column or scanned image-only PDFs may require manual text editing.

### Future Roadmap *(Planned — Not Implemented)*
- Conversational natural-language client-request intake.
- Optional LLM integration behind a secure serverless proxy for flexible semantic understanding.
- Cloud database storage and cross-device project synchronization.
- Client collaboration links and interactive requirement sign-off.
- Client-facing project portal.
- Additional export templates, workflow integrations, and optional commercial billing/tiers.

---

## 13. Conclusion

BriefReady AI demonstrates a practical, honest, well-engineered frontend architecture for pre-project scoping: **Firebase Authentication** secures user identity, a **shared deterministic Project Context Engine** eliminates brittle duplicated parsing and cross-module contradictions, **eight interconnected rule-based modules** turn raw client requests into explainable planning artifacts, and **client-side PDF and genuine OOXML DOCX exporters** produce polished handover documents directly in the browser — verified by **62 passing regression assertions**, programmatic OOXML checks, and a clean Vite production build.
