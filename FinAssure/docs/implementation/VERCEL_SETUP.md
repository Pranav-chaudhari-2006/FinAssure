# Vercel setup for this project ⚡

## Quick summary
- Framework: Create React App (CRA)
- Build command: `yarn build` (or `npm run build`)
- Output directory: `build`
- Ensure these **env vars** are set in Vercel for each environment (Production / Preview / Development):
  - `REACT_APP_API_URL` — your production or staging API base URL (e.g. `https://api.example.com`)
  - `ENABLE_HEALTH_CHECK` — `true` / `false` (optional)

---

## Recommended Vercel dashboard steps (GUI)
1. Go to https://vercel.com and sign in.
2. Import/Connect your GitHub repository and select the `frontend` project folder if needed.
3. In Project Settings → General:
   - Framework Preset: _Create React App_ (Vercel usually detects automatically)
   - Build command: `yarn build` (or `npm run build`)
   - Output Directory: `build`
4. In Settings → Environment Variables add:
   - `REACT_APP_API_URL` → Production: `https://api.example.com` (replace with your real URL)
   - `REACT_APP_API_URL` → Preview: `https://staging-api.example.com` (optional)
   - `REACT_APP_API_URL` → Development: `http://localhost:5000/api` (optional)
   - `ENABLE_HEALTH_CHECK` → `false` (optional)
5. Trigger a deployment (push to `main` or click Deploy) to see the live site.

---

## CLI setup (vercel CLI)
```bash
# Install and login
npm i -g vercel
vercel login

# From the repository root (or within frontend/):
cd frontend
vercel link          # links this folder to a Vercel project

# Add environment variables (example):
vercel env add REACT_APP_API_URL production https://api.example.com
vercel env add REACT_APP_API_URL preview https://staging-api.example.com
vercel env add REACT_APP_API_URL development http://localhost:5000/api
vercel env add ENABLE_HEALTH_CHECK production false

# Deploy (production):
vercel --prod
```

> Note: Using `vercel env add` stores the variable securely and makes it available at build time.

---

## SPA routing
`vercel.json` contains a rewrite that sends unknown routes to `index.html` so React Router will work correctly.

---

## Optional: GitHub Action
If you prefer GitHub Actions to trigger and/or annotate deployments, I can add a workflow that calls the `vercel` action or uses the Vercel GitHub integration — tell me if you want that and I will add it.

---

If you want, I can also create a `.github/workflows/vercel-deploy.yml` to automate deployments via the Vercel Action; tell me which branch you want to auto-deploy (e.g., `main`).
