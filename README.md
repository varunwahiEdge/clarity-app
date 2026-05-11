# Clarity

Your daily wellness score app.

## Stack
- Frontend: Vanilla HTML/CSS/JS (mobile-first PWA)
- Backend: Supabase (Auth + Postgres)
- Hosting: Netlify (auto-deploy from GitHub)

## Setup

### 1. Supabase — run the schema
Go to Supabase → SQL Editor → paste contents of `supabase_schema.sql` → Run.

### 2. Push to GitHub
```bash
git init
git add .
git commit -m "Initial Clarity app"
git branch -M main
git remote add origin https://github.com/varunwahiEdge/clarity-app.git
git push -u origin main
```

### 3. Netlify — connect GitHub
1. Go to netlify.com → Add new site → Import from GitHub
2. Choose `clarity-app` repo
3. Build command: leave empty
4. Publish directory: `.` (root)
5. Deploy!

Every `git push` to main auto-deploys.
