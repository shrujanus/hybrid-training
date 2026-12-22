# Hybrid Marathon Training

Hybrid strength + marathon training app based on the **Strength + Half-Marathon** template in Alex Viada's *The Ultimate Hybrid Athlete* (2025), which the book also adapts for marathon preparation.

**Race target:** June 6, 2027

## Architecture (GitHub Pages ready)

This app is a **static Next.js export** with **no backend**:

| Layer | Location | Role |
|--------|----------|------|
| Methodology | `methodology/REFERENCE.md` | Book-derived rules |
| Calculations | `src/lib/calc/*` | Deterministic, unit-tested |
| Plan generator | `src/lib/plan/*` | Day-by-day schedule |
| Persistence | `src/lib/storage/*` | Browser `localStorage` |
| UI | `src/app/*` | Client pages |

Why this shape for GitHub:

- GitHub Pages only hosts static files (no Node/Prisma/SQLite server).
- All math and plan generation run in the browser.
- Profile, plan, and workout logs persist locally; Profile → **Download backup** to move devices.

## Local development

```bash
npm install
npm test
npm run dev
```

Open http://localhost:3000

Preview the static build:

```bash
npm run build
npx serve out
```

## Deploy to GitHub Pages

1. Create a new GitHub repository.
2. Push **this folder** (`hybrid-training`) as the **repository root** (so `package.json` and `.github/workflows/deploy.yml` are at the root).
3. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually).

Site URL:

`https://<your-username>.github.io/<repo-name>/`

The workflow sets `NEXT_PUBLIC_BASE_PATH=/<repo-name>` automatically.

### Custom domain or `username.github.io` root repo

Build with an empty base path:

```bash
NEXT_PUBLIC_BASE_PATH= npm run build
```

Or clear `NEXT_PUBLIC_BASE_PATH` in the workflow.

## Data backup

Because data is browser-local, use **Profile → Download backup / Import backup** when switching phones or clearing site data.

## Methodology note

The book does not specify a fixed marathon mileage progression, recovery-week frequency, or marathon taper length for this template. Calendar and progression choices made by the app are not book prescriptions. Logged training does not automatically adjust later workouts. The book describes this program as unsuitable for novice runners. See `methodology/REFERENCE.md` for source pages and limitations.

**FTE** is not defined in the supplied edition.
