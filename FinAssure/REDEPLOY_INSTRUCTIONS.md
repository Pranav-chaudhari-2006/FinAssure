# 🚀 Vercel Redeploy Instructions

## Why You Need to Redeploy

Your AI features (Receipt Scan, Insights, Chatbot) are failing because:
- **Environment variables in React are compiled into the build**
- You added `REACT_APP_OPENROUTER_API_KEY` to Vercel AFTER the last deployment
- The currently running app was built without this key

## Steps to Fix (Choose ONE method)

### Method 1: Redeploy via Vercel Dashboard (Recommended)
1. Go to https://vercel.com/dashboard
2. Click on your **FinAssure** project
3. Go to the **"Deployments"** tab
4. Find the most recent deployment (top of the list)
5. Click the **three dots (⋮)** on the right side
6. Select **"Redeploy"**
7. Click **"Redeploy"** again to confirm
8. Wait 2-3 minutes for the build to complete
9. Test your AI features at https://finassure.vercel.app

### Method 2: Trigger Redeploy via Git Push
1. Make a small change to any file (e.g., add a comment to `README.md`)
2. Commit and push to your repository:
   ```bash
   git add .
   git commit -m "Trigger redeploy for env vars"
   git push
   ```
3. Vercel will automatically detect the push and rebuild
4. Wait for deployment to complete

### Method 3: Redeploy via Vercel CLI
```bash
vercel --prod
```

## Verification After Redeploy

1. Open https://finassure.vercel.app
2. Open Browser DevTools (F12)
3. Go to the **Console** tab
4. Look for the initialization message:
   ```
   === FinAssure API Services Initializing ===
   OpenRouter Key Present: true  ← Should now be TRUE
   Environment: production
   ```

5. Test AI features:
   - **Expenses Page** → AI Insights should load
   - **AI Tools Page** → Chatbot should respond
   - **Expenses Page** → AI Scan button should work

## Additional Issues Found

### 1. Mutual Fund API Error
**Error:** `api.mfapi.in/mf/[object Object]`

**Problem:** Your code is passing an object instead of a string to the MF API.

**Fix Applied:** I already fixed the `searchStocks` issue. The MF issue needs investigation in your Portfolio component where you're fetching mutual fund data.

### 2. Chart Rendering Warning
**Warning:** "The width(-1) and height(-1) of chart should be greater than 0"

**Problem:** Recharts is trying to render before the container has dimensions.

**Fix:** Add a loading state or ensure chart containers have explicit dimensions.

## Environment Variable Checklist

Ensure these are set in Vercel:
- ✅ `REACT_APP_OPENROUTER_API_KEY` (you added this)
- ✅ `REACT_APP_TWELVEDATA_API_KEY` (for stock search)
- ✅ `REACT_APP_SUPABASE_URL`
- ✅ `REACT_APP_SUPABASE_ANON_KEY`
- ✅ All other `REACT_APP_*` variables from your local `.env`

## Common Mistakes to Avoid

❌ **Don't** just update the environment variable and expect it to work
✅ **Do** redeploy after adding/changing environment variables

❌ **Don't** forget the `REACT_APP_` prefix for React environment variables
✅ **Do** use the exact same variable names as in your local `.env`

## Still Not Working?

If AI features still fail after redeploying:

1. **Check the API Key is Valid:**
   - Go to https://openrouter.ai/keys
   - Verify the key hasn't been revoked
   - Check if there are any usage limits

2. **Check Vercel Logs:**
   - Go to Vercel Dashboard → Your Project → Deployments
   - Click on the latest deployment
   - Check the build logs for errors

3. **Verify Environment Variables:**
   - Go to Vercel Dashboard → Your Project → Settings → Environment Variables
   - Confirm `REACT_APP_OPENROUTER_API_KEY` is listed
   - Make sure it's enabled for "Production" environment

## Contact Support

If issues persist, provide:
- Vercel deployment URL
- Browser console screenshot
- Vercel build logs
