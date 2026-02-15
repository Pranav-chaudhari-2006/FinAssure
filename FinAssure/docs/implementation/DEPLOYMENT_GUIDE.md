# Deployment Guide (Vercel)

Deploying your app to Vercel is free and easy. Once deployed, you will get a production URL (e.g., `https://finassure.vercel.app`) that Facebook will accept.

## Part 1: How to Deploy

1.  **Push your code to GitHub:**
    *   Make sure your latest code is pushed to a GitHub repository.
    *   *(If you haven't done this yet, search "how to push code to GitHub" - it is the standard first step).*

2.  **Go to Vercel:**
    *   Visit [vercel.com](https://vercel.com) and Sign Up/Login (you can log in with GitHub).

3.  **Import Project:**
    *   Click **"Add New..."** > **"Project"**.
    *   Select your GitHub repository (`FinAssure` or whatever you named it).
    *   Click **Import**.

4.  **Framework Configuration (IMPORTANT):**
    *   **Framework Preset:** Because you are using `craco`, Vercel might detect it as "Creating React App" or "Other". 
    *   If it defaults to **"Create React App"**: Great, leave it.
    *   If it defaults to **"Other"**:
        *   **Build Command:** `npm run build`
        *   **Output Directory:** `build`
    *   **Root Directory:** 
        *   If your repo has a folder `FinAssure` inside it, you might need to click "Edit" next to Root Directory and select `FinAssure`. 
        *   (*Check: Does your repo have `package.json` at the very top? If yes, keep `./`. If `package.json` is inside `FinAssure/`, pick that folder.*)

5.  **Configure Environment Variables:**
    *   **Refer to your `.env` file!**
    *   In Vercel, expand the **"Environment Variables"** section.
    *   You MUST add all the keys from your local `.env` file here. Use the exact same names and values.
        *   `REACT_APP_SUPABASE_URL`
        *   `REACT_APP_SUPABASE_ANON_KEY`
        *   *(Any other keys you might have added)*.

6.  **Deploy:**
    *   Click **Deploy**.
    *   Wait a minute or two. Vercel will build your site and give you a **Deployment URL** (e.g., `https://finassure-cep-123.vercel.app`).

---

## Part 2: Update URLs (CRITICAL STEP)

Once you have your new Vercel URL (let's assume it is `https://finassure.vercel.app`), you must update `localhost` to this new URL in **3 places**:

### 1. Supabase Dashboard
*   Go to **Authentication** > **URL Configuration**.
*   **Site URL:** Change `http://localhost:3000` to `https://finassure.vercel.app`.
*   **Redirect URLs:** Add `https://finassure.vercel.app` and `https://finassure.vercel.app/dashboard` and `https://finassure.vercel.app/auth/v1/callback` to the list.
*   Click **Save**.

### 2. Facebook Developer Console
*   **Basic Settings:**
    *   **App Domains:** Add `finassure.vercel.app` (do not add https:// here).
    *   **Site URL:** Change `http://localhost:3000/` to `https://finassure.vercel.app/`.
*   **Facebook Login > Settings:**
    *   **Valid OAuth Redirect URIs:** Add your Supabase Callback URI again.
        *   *(It should be `https://<PROJECT_REF>.supabase.co/auth/v1/callback` - this generally stays the same, but double check)*.

### 3. Google Cloud Console (If you use Google Login)
*   Go to **APIs & Services** > **Credentials**.
*   Edit your OAuth 2.0 Client.
*   **Authorized JavaScript origins:** Add `https://finassure.vercel.app`.
*   **Authorized redirect URIs:** Add `https://finassure.vercel.app`.

---

## Troubleshooting

**Error: `sh: line 1: react-scripts: command not found`**
If your Vercel build fails with this error, it means `craco` cannot find `react-scripts`.
1.  **Vercel Settings:** Go to your Project Settings > **General** > **Build & Development Settings**.
2.  **Install Command:** Toggle "Override" and enter: `npm install` (or `yarn install` if you use yarn).
3.  **Redeploy:** Go to Deployments > Redeploy.

**Alternative Fix (in code):**
Sometimes deleting `node_modules` and the lock file (`package-lock.json` or `yarn.lock`) locally, re-installing, and pushing again fixes this.
