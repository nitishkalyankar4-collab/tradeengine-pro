# TradeEngine Pro — Deployment Guide

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm/bun
- A [Vercel](https://vercel.com) account (free tier works)
- A [Neon](https://neon.tech) PostgreSQL database (free tier)
- An [OpenAI](https://platform.openai.com) API key

---

## Step 1: Set Up PostgreSQL Database (Neon)

1. Go to [neon.tech](https://neon.tech) and sign up (free).
2. Create a new project → choose the closest region.
3. Copy the **Connection string** — it looks like:
   ```
   postgresql://neondb_owner:xxxx@ep-xxx.us-east-1.aws.neon.tech/neondb?sslmode=require
   ```
4. **Remove** `&channel_binding=require` if present (Prisma doesn't support it).

> **Alternative:** You can use [Supabase](https://supabase.com), [Render](https://render.com), or any PostgreSQL provider. Just update the `DATABASE_URL`.

---

## Step 2: Push Database Schema

```bash
# Install dependencies
npm install

# Generate Prisma client
npx prisma generate

# Push schema to your database
DATABASE_URL="postgresql://user:pass@host/dbname?sslmode=require" npx prisma db push
```

> On Vercel, Prisma will auto-generate via the `postinstall` script. You only need to push the schema once from your local machine.

---

## Step 3: Deploy to Vercel

### Option A: GitHub Integration (Recommended)

1. Push your code to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin https://github.com/YOUR_USERNAME/tradeengine-pro.git
   git push -u origin main
   ```

2. Go to [vercel.com/new](https://vercel.com/new).
3. Import your GitHub repo.
4. Vercel will auto-detect Next.js.
5. **Add environment variables** in Vercel dashboard → Settings → Environment Variables:

   | Variable | Value |
   |----------|-------|
   | `DATABASE_URL` | Your Neon connection string |
   | `OPENAI_API_KEY` | Your OpenAI API key (`sk-proj-...`) |

6. Click **Deploy**.

### Option B: Vercel CLI

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Follow prompts to set environment variables
# DATABASE_URL and OPENAI_API_KEY
```

---

## Step 4: Verify Deployment

After deployment, visit your Vercel URL:

1. The onboarding wizard should load.
2. Complete the wizard to create your trading profile.
3. Try the AI features:
   - **AI Analysis** — click "Analyze" on the trading terminal.
   - **Daily Briefing** — click "Generate Briefing" on the dashboard.
   - **Trade Setup** — click "Generate Setup" on the setups page.
4. All features should work with your Neon database and OpenAI API.

---

## Environment Variables Reference

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | ✅ | PostgreSQL connection string (Neon, Supabase, etc.) |
| `OPENAI_API_KEY` | ✅ | OpenAI API key for AI analysis and trade setups |

---

## Database Migrations

When you modify `prisma/schema.prisma`:

```bash
# Local development
npx prisma db push

# For production with migration history
npx prisma migrate dev --name describe-change
npx prisma migrate deploy
```

---

## Troubleshooting

### Build fails with Prisma error
```bash
npx prisma generate
```

### Database connection error
- Ensure `sslmode=require` is in the `DATABASE_URL`.
- Check that your database IP allowlist includes Vercel's IPs (Neon allows all by default).

### AI features not working
- Verify `OPENAI_API_KEY` is set in Vercel environment variables.
- Check that the key has billing enabled at [platform.openai.com](https://platform.openai.com).

### OpenAI rate limit error
- The app uses `gpt-4o-mini` which is fast and cheap (~$0.15/1M input tokens).
- Free tier: $5 credit, enough for thousands of analyses.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router)
- **Language:** TypeScript 5
- **Database:** PostgreSQL via Prisma ORM 6
- **AI:** OpenAI GPT-4o-mini
- **UI:** Tailwind CSS 4 + shadcn/ui
- **Charts:** TradingView Lightweight Charts
- **State:** Zustand 5
