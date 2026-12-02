# FoodCheck v2 (`restaurantQ`) — Scientific Quality-Based Service Recommendation Platform

> **M.Sc. Thesis Implementation & Production Upgrade**  
> **Thesis:** *ارزیابی کیفیت خدمات (رستوران‌ها) در وبگاه معرفی خدمات* (Service Quality Assessment in a Service Recommendation Website)  
> **Author:** Ali Aslani Katooli — Amirkabir University of Technology (Tehran Polytechnic)  
> **Supervisor:** Dr. Mohammad Reza Razzazi

---

## Core Architecture & Thesis Capabilities

1. **7-Dimension Extended Model (SERVQUAL / DINESERV + FAMM + Cultural Fit)**
   - 5 classic dimensions: `TANGIBLES`, `RELIABILITY`, `RESPONSIVENESS`, `ASSURANCE`, `EMPATHY`
   - `FOOD_QUALITY` (FAMM culinary attributes: flavor, freshness, temperature, hygiene, dietary options)
   - `CULTURAL_FIT` (thesis contribution: cultural etiquette, family-friendly calm, halal standards)
   - Domain-agnostic schema (`ServiceDomain` → `ServiceCategory` → `QualityDimension` → `Question`) supporting Restaurants/Cafes (`foodcheck`) first while allowing new verticals (clinics, hotels, e-services) to plug in via the Quality Committee Console.

2. **Gap-5 Scoring Engine & Paradox Resolution (`backend/src/engine/qualityEngine.ts`)**
   - Computes Expected ($E \in [1, 5]$), Perceived ($P \in [1, 5]$), and Gap-5 ($G = P - E \in [-4, +4]$).
   - Resolves the classic Gap=0 paradox via normalized score:
     $$\text{DimScore}_d = 0.65 \cdot \frac{P_d - 1}{4} \cdot 100 + 0.35 \cdot \frac{G_d + 4}{8} \cdot 100$$
   - Blends **Expert Mystery-Shopper Audits** (default `65%`) with **Customer Evaluations** (`35%`) and socio-demographic context calibration.
   - Implements **Spiral Periodic Waves** ($\lambda^{\Delta w}$, default $\lambda = 0.78$) so newer evaluation cycles weigh more heavily and capture improvement trajectories.
   - Applies **Empirical Bayes Shrinkage** ($\frac{n_{\text{eff}} \cdot \text{Raw} + m \cdot \mu_0}{n_{\text{eff}} + m}$) and assigns confidence scores (`0–100%`), grades (`A+` to `D`), and trust badges (`EXPERT_AUDITED`, `COMMUNITY_VERIFIED`, `PROVISIONAL`).

3. **Personalized Suggestion & Hybrid Ranking Engine (`backend/src/engine/recommendationEngine.ts`)**
   - Interactive priority weights across all 7 dimensions + Persona Presets (Balanced, Family & Cultural, Quick & Budget, Foodie, Study Cafe).
   - Spatial proximity utility (`Haversine` distance + exponential decay from GPS or Amirkabir University origin) + price tier + audit trust filters.
   - Explainable match reasons, negative-gap warnings, side-by-side comparison (`/compare`), and an **Owner Quality Improvement Advisor**.

4. **Simplified Animated UI & Snippets (`frontend/`)**
   - Clean progressive disclosure powered by `framer-motion`: compact hero header with a toggleable *"How Scoring Works"* methodology snippet, a collapsible priority-weights drawer inside the Recommendation Workbench, expandable *"Quick Snippet"* quality breakdown drawers inside each venue card, and animated `layoutId` segmented tabs on Venue Details (`Gap-5`, `Spiral Waves`, `Owner Advisor`, `Location & Menu`).
   - Bilingual **Persian (`fa`, RTL default)** and **English (`en`, LTR)** instant toggle.

5. **Always-On Edge Deployment (GitHub Pages + Cloudflare Workers + D1)**
   - **Frontend**: Built as a static SPA (`HashRouter`, relative `./` asset base) and published via `.github/workflows/deploy-pages.yml`, served at **`https://restaurantq.startstar.ir`**.
   - **Edge API & Database (`worker/`)**: TypeScript Cloudflare Worker (`restaurantq-api`) serving `/api/*` directly on `https://restaurantq.startstar.ir/api/*`, backed by **Cloudflare D1** (`restaurantq-db`) seeded from the PostgreSQL thesis dataset (`worker/migrations/0001_init.sql` & `0002_seed.sql`), using WebCrypto `PBKDF2-SHA256` authentication and `HMAC-SHA256` JWT tokens.

---

## Always-On Edge Deployment (`worker/`)

```bash
cd worker
npm install
npm run typecheck && npm test
npx wrangler d1 migrations apply restaurantq-db --remote
npx wrangler deploy
npx wrangler secret put JWT_SECRET
```
- GitHub Actions automatically builds and publishes GitHub Pages (`deploy-pages.yml`) and optionally deploys Worker/D1 updates (`deploy-worker.yml` when `CLOUDFLARE_DEPLOY_ENABLED=true` and Cloudflare secrets are set).

---

## Local Development

### Option A — Cloudflare Worker + Local D1
```bash
cd worker
npm install
npx wrangler d1 migrations apply restaurantq-db --local
npx wrangler dev
```

### Option B — PostgreSQL + Express + Prisma (`backend/`)

### Prerequisites
- Node.js 22+
- PostgreSQL 14+

### Backend
```bash
cd backend
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
npm run dev
```
- API runs at `http://localhost:5080`
- Swagger / OpenAPI docs at `http://localhost:5080/api/docs`
- Engine unit tests: `npm test`

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
- App runs at `http://localhost:5173`

### Docker Compose
```bash
docker compose up --build
```

---

## Demo Accounts (Seeded)

| Role | Username | Password | Capabilities |
|---|---|---|---|
| **Quality Admin** | `admin` | `Admin123!` | Moderation queue, calibration console, wave management, domain extensibility |
| **Mystery Shopper** | `expert` | `Expert123!` | Expert-audience mystery audits with higher authority weight |
| **Venue Owner** | `owner` | `Owner123!` | Manage owned venues, register new venues, view Improvement Advisor |
| **Customer** | `customer` | `Customer123!` | Socio-demographic profile, submit evaluations & reviews |
