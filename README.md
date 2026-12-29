# StockSense AI

StockSense AI is a beginner-focused Indian market research and risk-learning platform. It does not trade, provide personalized investment recommendations, or pretend sample data is live.

## Project layout

```text
frontend/                 Next.js, React, TypeScript, Tailwind, Recharts
  app/                    Dashboard and module routes
  components/             Navigation, authentication, research modules
  lib/                    API client and Firebase setup
backend/
  app/                    FastAPI, SQLAlchemy models, authentication and analysis services
  tests/                  Focused calculations and safety checks
  .env.example             Backend configuration template
FIREBASE_SETUP.md          Optional Google sign-in and reset-email setup
.env.example               Root configuration reference
docker-compose.yml         Optional PostgreSQL for local development
```

## Run locally

Prerequisites: Node.js 24.12 or newer (npm is included) and stable Python 3.12. The backend defaults to SQLite; PostgreSQL is optional. Avoid preview Python releases such as 3.15 alpha for this project.

Install Node.js from [nodejs.org](https://nodejs.org/en/download/) and Python 3.12 from [python.org](https://www.python.org/downloads/). During Python setup, enable the Python launcher if offered. Open a new PowerShell terminal after installing, then check:

```powershell
node --version
npm --version
py -3.12 --version
```

If `npm` or `py -3.12` is not recognized, finish installing that runtime, ensure it is added to PATH, open a fresh terminal, and retry. Do not type a folder path by itself; use `cd` to change directories.

1. In Terminal 1, set up and start the API. These commands do not require enabling PowerShell script activation:

   ```powershell
   cd "C:\Users\HP\OneDrive\Documents\project\backend"
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   py -3.12 -m venv .venv312
   .\.venv312\Scripts\python.exe -m pip install -r requirements.txt
   .\.venv312\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   ```

2. In Terminal 2, start the frontend:

   ```powershell
   cd "C:\Users\HP\OneDrive\Documents\project\frontend"
   if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
   npm install
   npm run dev
   ```

3. Open `http://localhost:3000`. The API docs are at `http://localhost:8000/docs`. To stop either server, focus its terminal and press `Ctrl+C`.

Set `BACKEND_API_URL=http://localhost:8000` in `frontend/.env.local`. Browser API calls stay on the Next.js origin and the App Router proxy forwards them to FastAPI, including the session cookie. Opening the root `index.html` directly runs the older static prototype, not the full-stack app.

## Authentication

- Email/password accounts are stored in the backend database. Passwords are Argon2-hashed; raw passwords and session tokens are never stored.
- Browser sessions use random, opaque, HTTP-only cookies. Local development uses `SameSite=Lax` without `Secure` over HTTP. Set `APP_ENV=production` and serve over HTTPS before deployment.
- Workspace pages and research API routes require a valid session. Login, signup, logout, and profile endpoints are rate-limited per client IP in this single-process development setup; use a shared rate-limit store such as Redis when deploying multiple API workers.
- Signup requires a 12-character minimum password and explicit terms acceptance. Profile editing currently updates the account name; email changes are not allowed without an email-verification flow.
- On startup, the API migrates the earlier Firebase-only `users` table in place while preserving existing user IDs and portfolio references.
- Password reset replies do not disclose whether an email is registered. To deliver reset links, configure SMTP in `backend/.env`; without SMTP, the API logs that delivery is not configured and does not issue a usable reset link.
- Google sign-in is optional. Configure Firebase Web App values in `frontend/.env.local` and matching `FIREBASE_PROJECT_ID` in `backend/.env`; see [FIREBASE_SETUP.md](./FIREBASE_SETUP.md).

## Tests

```powershell
cd "C:\Users\HP\OneDrive\Documents\project\backend"
py -3.12 -m venv .venv312
.\.venv312\Scripts\python.exe -m pip install -r requirements.txt
.\.venv312\Scripts\python.exe -m pytest
```

## Data, evidence, and AI status

- The hackathon build uses `DemoMarketDataProvider`. Its index and stock quote values, fundamentals, volumes, and chart history are deterministic synthetic samples, visibly labeled **DEMO DATA – NOT LIVE MARKET DATA**. Refreshing does not turn them into exchange data.
- The company names, symbols, sector tags, and NSE/BSE labels are a sample reference directory and are not exchange-verified. Search supports partial names, symbols, and common `NSE:SYMBOL`, `.NS`, `BSE:SYMBOL`, and `.BO` formats.
- The demo market-session indicator estimates weekdays and standard session hours only; it does not check exchange holidays. It is not a verified NSE/BSE open/closed status.
- Authenticated API routes include `/api/market/overview`, `/api/market/indices`, `/api/stocks/search?q=`, `/api/stocks/{symbol}`, and `/api/stocks/{symbol}/history`. The frontend consumes these provider-neutral shapes.
- No live NSE/BSE feed is configured, and no market value is represented as verified or real-time. Do not treat demo values as investment information.
- The research pipeline has six deterministic demonstration agents. No LLM is called by default; `OPENAI_API_KEY` is a server-side configuration placeholder only and does not enable an integration by itself.
- News verification does not fetch submitted URLs in demo mode. It returns **insufficient evidence**, not “fake”, unless a future source connector retrieves and validates passages.
- Source links point to official directories; they are not citations supporting individual claims.
- Portfolio amounts and market shocks are hypothetical arithmetic only.
- API keys belong in backend environment variables. Never put provider secrets in `NEXT_PUBLIC_*` variables or source control. Firebase's browser config is a public project identifier, not a service-account credential.

## Database

SQLite is used by default for local development. For PostgreSQL, set `DATABASE_URL` in `backend/.env`, for example:

```text
DATABASE_URL=postgresql+psycopg://stocksense:stocksense@localhost:5432/stocksense
```

Start the optional database with `docker compose up -d db`. Do not use the example credentials outside local development.

## Cloud deployment preparation

Deployment configuration is prepared for Vercel (frontend) and Render (FastAPI). The project directory is not currently connected to a Git repository, so a host cannot import it until you create/push a repository and authorize Vercel and Render to access it.

### Vercel

- Import the GitHub repository and set **Root Directory** to `frontend`.
- Keep the detected Next.js framework, build command `npm run build`, and default `.next` output.
- Set the server-only `BACKEND_API_URL` for the Production environment to the Render service origin, with no trailing slash (for example, `https://your-service.onrender.com`). The Next.js App Router proxy forwards same-origin `/api/*` requests to FastAPI and preserves session cookies. `/api/health` is forwarded to the backend `/health` endpoint.
- Leave `NEXT_PUBLIC_API_URL` unset in Vercel. It remains `http://localhost:8000` only in the local `frontend/.env.local` example.
- Add the `NEXT_PUBLIC_FIREBASE_*` values only if Google sign-in is enabled.

### Render

- The root [`render.yaml`](./render.yaml) describes a Python 3.12.10 FastAPI web service rooted at `backend`, the install/start commands, demo provider, and `/health` check. The web service is configured on Render's free plan; it may sleep when idle.
- The Blueprint intentionally does **not** create a database. Create a persistent managed PostgreSQL database in Render, choose its plan yourself, and set its connection URL as the service's secret `DATABASE_URL`. This avoids silently creating a billable database. Keep the database and service in the same region.
- Set `CORS_ORIGINS` to the exact HTTPS Vercel origin (for example, the actual URL assigned to your project, without a path or trailing slash), and set `FRONTEND_URL` to that same origin. Production startup rejects SQLite and non-HTTPS/wildcard CORS origins.
- `APP_ENV=production` enables secure HTTP-only session cookies; Render and Vercel provide HTTPS. Do not set `COOKIE_SECURE=false` in production.

Deploy Vercel once to obtain the real site origin, configure and deploy Render with the database URL and that origin, then set Vercel's `BACKEND_API_URL` to the actual Render service URL and redeploy Vercel. Never place the database URL or other secrets in `NEXT_PUBLIC_*` variables or source control. Configure SMTP in Render if password-reset email delivery is required. Google sign-in remains optional.

The deployment has not been published from this workspace: GitHub/Vercel/Render account authorization and a persistent database choice are required first. Do not treat a local build or the Render Blueprint as a completed public deployment.

## Adding an authorized market-data provider

`backend/app/market_data.py` defines the `MarketDataProvider` interface used by the API. To add an authorized source, implement that interface and select the adapter in the backend provider factory; keep the API response shape and UI unchanged. The adapter must validate upstream responses, report its source and timestamp, respect its rate limits, and return missing metrics as unavailable rather than manufacturing them. Add only data fields covered by the provider's license.

For example, Twelve Data documents symbol search, quotes, and time series, and its exchange catalog lists Indian NSE/BSE equities as end-of-day data. Its current published terms say external display of non-US data requires additional approval and a suitable business agreement; a free/personal key is not enough for this customer-facing platform. Confirm index coverage, exchange licensing, delay, caching limits, and external-display rights with the provider before enabling a production adapter. Yahoo Finance automation and NSE/BSE website scraping are intentionally not used.

Useful provider references:

- [Twelve Data API docs](https://twelvedata.com/docs)
- [Twelve Data exchange availability and delays](https://twelvedata.com/exchanges?level=venture)
- [Twelve Data business plans and commercial display](https://twelvedata.com/pricing-business.md)
- [Twelve Data Terms of Use](https://twelvedata.com/terms)
- [Yahoo Terms of Service](https://legal.yahoo.com/us/en/yahoo/terms/otos/index.html)

Live NSE/BSE feeds, verified company fundamentals, news ingestion, source-document retrieval, an LLM provider, and production OAuth domain configuration still require authorized credentials and terms-compliant connectors.
