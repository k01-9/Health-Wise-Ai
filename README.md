# HealthWise AI

An intelligent digital health assistant — OCR label scanning, a community
feedback layer, and a prescription/ABHA history checker, all inside one chat.

The project ships in two forms that share the same design tokens and CSS:

| Build | Entry | Needs a build step? |
|---|---|---|
| Static page | `index.html` + `app.js` | No — double-click and it runs |
| React app | `app.html` + `src/` | Yes — Vite |

## Tech stack

- **HTML5** — semantic markup (`index.html`, `app.html`)
- **CSS3** — custom properties, Grid/Flexbox (`styles.css`, `src/styles/app.css`)
- **JavaScript (ES2022)** — modules, no globals (`app.js`, `src/lib`, `src/services`)
- **React 18** — function components + hooks, bundled with Vite (`src/`)
- **Spring Boot 3 / Java 17** — REST API (`backend/`)
- **MySQL 8** — persistent storage via Spring Data JPA / Hibernate (`database/healthwise.sql`)

## Running the React build

```bash
npm install
npm run dev      # opens http://localhost:5173/app.html
npm run build    # outputs to dist/
npm run preview  # serves the production build
```

The static page still works on its own — open `index.html` directly in a
browser, no install required.

## Project structure

```
Health Wise Ai/
├── index.html              # static landing page (no build step)
├── app.js                  # vanilla-JS enhancement layer for the static page
├── styles.css              # design tokens + all shared component styles
├── app.html                # React entry point
├── vite.config.js
├── package.json
├── backend/                # Spring Boot monolith (single service, port 8080)
├── services/               # Spring Boot microservices + API gateway (see below)
├── database/healthwise.sql # MySQL schema + seed data (optional, backend can create it)
└── src/
    ├── main.jsx            # React root, imports styles.css
    ├── App.jsx             # composes the page, owns shared state
    ├── components/         # presentational + container components
    │   ├── Nav.jsx
    │   ├── Hero.jsx
    │   ├── ChatWindow.jsx
    │   ├── ChatMessage.jsx
    │   ├── OcrChip.jsx
    │   ├── TypingIndicator.jsx
    │   ├── Features.jsx
    │   ├── FeatureCard.jsx
    │   ├── Stack.jsx
    │   ├── Footer.jsx
    │   ├── Toast.jsx
    │   └── Icons.jsx
    ├── lib/                # custom hooks + content constants
    │   ├── constants.js
    │   ├── useChatDemo.js
    │   ├── useScrollSpy.js
    │   ├── useScrollReveal.js
    │   ├── useScrolled.js
    │   ├── useSmoothAnchorScroll.js
    │   ├── useMediaQuery.js
    │   └── usePrefersReducedMotion.js
    ├── services/           # data boundary — swap stubs for real APIs here
    │   ├── chatService.js  # conversation script, sendMessage, PDF export
    │   └── ocrService.js   # scanLabel, fetchCommunityReports, linkAbhaAccount
    ├── styles/
    │   └── app.css         # React-only additions (mobile menu, toast)
    └── types/
        └── index.js        # JSDoc typedefs shared across the app
```

## Backend (Spring Boot + MySQL)

The `backend/` folder is a Spring Boot 3.3.5 / Java 17 / Maven service
(`healthwise-ai`) that stores medicines and community reports in **MySQL** and
applies the safety rules. Layers: `controller` → `service` → `repository` → MySQL.

**1. Start MySQL 8** and make sure you know the root password.

**2. Point the backend at it** (defaults are `root` / `root` on `localhost:3306`):

```bash
# macOS / Linux
export DB_USERNAME=root
export DB_PASSWORD=your_mysql_password

# Windows PowerShell
$env:DB_USERNAME="root"; $env:DB_PASSWORD="your_mysql_password"
```

**3. Run it** — the `healthwise` database and both tables are created on first start
and seeded with 14 medicines and 8 sample community reports:

```bash
cd backend
mvn spring-boot:run     # http://localhost:8080
mvn test                # 12 automated tests (use in-memory H2, no MySQL needed)
```

Prefer to build the database by hand? Run `database/healthwise.sql` in MySQL
Workbench first; the backend will use the existing tables.

**4. Run the React app** in another terminal (`npm run dev`); Vite proxies `/api`
to port 8080.

| Method | URL | Purpose |
|---|---|---|
| GET | `/` | Health check |
| GET | `/api/medicines?name=` | List / search medicines |
| GET | `/api/medicines/{id}` | One medicine |
| GET | `/api/medicines/{id}/safety` | Verdict: SAFE, EXPIRING_SOON, CAUTION, EXPIRED |
| GET | `/api/medicines/{id}/reports` | Community reports |
| POST | `/api/medicines/{id}/reports` | File a report `{ "note": "...", "severity": "MILD" }` |

Business rules (all in the service layer): expired → `EXPIRED`; expiring
within 30 days → `EXPIRING_SOON`; any `SEVERE` report → `CAUTION`; duplicate
report notes for one medicine are rejected with 409.

## Microservices (Spring Boot + API Gateway + MySQL)

`services/` splits the backend into independently runnable Spring Boot
applications. The React app is unchanged: it still calls `/api/...` on port
8080, which is now the **API Gateway**.

```
React (Vite :5173) ──/api──▶ API Gateway :8080 ─┬─▶ medicine-service   :8081 ─▶ MySQL healthwise_medicine
                                                 ├─▶ community-service  :8082 ─▶ MySQL healthwise_community
                                                 └─▶ safety-service     :8083   (no database)
                                                       safety ──REST──▶ medicine + community
                                                       community ─REST─▶ medicine (does the medicine exist?)
```

| Service | Port | Owns | Endpoints |
|---|---|---|---|
| `api-gateway` | 8080 | routing, CORS | forwards everything below |
| `medicine-service` | 8081 | `medicine` table | `GET /api/medicines?name=`, `GET /api/medicines/{id}` |
| `community-service` | 8082 | `community_report` table | `GET/POST /api/medicines/{id}/reports`, `GET /api/medicines/{id}/reports/count?severity=SEVERE` |
| `safety-service` | 8083 | the safety rules | `GET /api/medicines/{id}/safety` |

Every service also exposes `GET /actuator/health`. The public API (URLs, JSON
shapes, 404 / 400 / 409 behaviour) is identical to the monolith in `backend/`.
If the community service is down, `/safety` answers **503** instead of guessing
SAFE.

**Run it** (MySQL must be running; set `DB_USERNAME` / `DB_PASSWORD` if they are not `root` / `root`):

```bash
cd services
./start-all.sh          # macOS / Linux   (Windows: .\start-all.ps1)
# or manually, one terminal each, in this order:
#   cd medicine-service  && mvn spring-boot:run
#   cd community-service && mvn spring-boot:run
#   cd safety-service    && mvn spring-boot:run
#   cd api-gateway       && mvn spring-boot:run
```

Then, in the project root, `npm run dev`. Quick check:

```bash
curl http://localhost:8080/api/medicines
curl http://localhost:8080/api/medicines/1/safety
```

`mvn test` inside `services/` runs 29 automated tests (H2 in memory, other
services mocked, no MySQL needed). **Stop `backend/` before starting the
gateway** - both use port 8080.

## Quick start (everything working, in 3 steps)

Needs Java 17+, Maven, Node 18+. MySQL is **optional**.

```bash
# 1. Backend: 3 microservices + API gateway (use USE_H2=1 if you have no MySQL)
cd services
USE_H2=1 ./start-all.sh          # Windows: .\start-all.ps1 -UseH2

# 2. Frontend (new terminal, project root)
npm install
npm run dev                      # opens http://localhost:5173/app.html
```

The "Live tools" section shows **API online** once the gateway answers. Then:
the chat answers from the microservices, *Medicines* runs the safety check,
*Community* files and lists reports, and *Scan label* reads a photo with OCR
(tesseract.js, runs in the browser; the first scan needs internet to fetch OCR
data). `npm test` runs the label-parser tests.
Data is lost on restart with H2; with MySQL (default profile) it persists.

## Where to plug in a backend

Every network call is isolated in `src/services/`:

- `chatService.sendMessage()` → assistant replies
- `chatService.exportConversationToPdf()` → PDF export
- `ocrService.scanLabel()` → OCR pipeline
- `ocrService.fetchCommunityReports()` → community feedback
- `ocrService.linkAbhaAccount()` → ABHA linking

`medicineService.js` calls the gateway; `chatService.js` is a rule-based
assistant built on it; `ocrService.js` does browser OCR. ABHA linking is not
implemented (needs a real ABDM integration).

## Accessibility & motion

`prefers-reduced-motion` is respected everywhere: the looping chat demo, the
scroll-reveal animations and smooth anchor scrolling all switch off. The chat
demo also pauses when the tab is hidden.

Built by Yash Shekhar.
