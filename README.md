# AI Career Coach

Full-stack-ready AI-powered career guidance app built with:

- React + Vite + Tailwind CSS
- Supabase (Auth, Postgres, Storage)
- Groq Cloud API for AI features
- Monaco Editor for coding practice

## Features Included

- Google OAuth login via Supabase
- Protected routes and persistent auth session
- Resume PDF upload to Supabase Storage
- PDF text extraction in browser (pdfjs-dist)
- AI skill-gap analysis (known/missing skills, feasibility, readiness score)
- AI-generated learning roadmap stored in Supabase
- AI tutor chat with repeated confusion re-explain behavior
- Monaco coding practice with AI hints + evaluation
- Quiz evaluation engine with adaptive difficulty tuning
- Project suggestion engine + project tracking in Supabase
- Mock interview chat + resume improvement assistant

## Project Structure

```text
src/
  components/
  hooks/
  pages/
  services/
  utils/
  supabaseClient.js
```

## Environment Variables

Create `.env` from `.env.example`:

```bash
VITE_SUPABASE_URL=your_url
VITE_SUPABASE_ANON_KEY=your_key
VITE_GROQ_API_KEY=your_groq_key
```

Do not hardcode API keys in source files.

## Supabase Setup Guide (Step-by-Step)

1. Create a Supabase project.
2. Go to **SQL Editor** and run [supabase/schema.sql](./supabase/schema.sql).
3. Go to **Authentication > Providers > Google**:
   - Enable Google provider.
   - Add client ID and client secret from Google Cloud Console.
4. In **Authentication > URL Configuration**:
   - Add your local app URL, for example `http://localhost:5173`, as Site URL and redirect URL.
5. Confirm bucket `resumes` exists in **Storage**.
6. Copy **Project URL** and **Anon Key** into `.env`.

## Google OAuth Setup Notes

In Google Cloud Console:

1. Create OAuth credentials for Web application.
2. Authorized JavaScript origin: `http://localhost:5173`
3. Authorized redirect URI:
   - `https://<YOUR_SUPABASE_PROJECT_ID>.supabase.co/auth/v1/callback`
4. Paste Google Client ID and Secret in Supabase provider config.

## Install and Run

```bash
npm install
npm run dev
```

Open: `http://localhost:5173`

## Build for Production

```bash
npm run build
npm run preview
```

## Groq API Integration

All AI logic is in [src/utils/groqClient.js](./src/utils/groqClient.js) with:

- `analyzeSkills()`
- `generateRoadmap()`
- `tutorChat()`
- `evaluateQuiz()`
- `suggestProjects()`

Endpoint used:

- `POST https://api.groq.com/openai/v1/chat/completions`

## Notes

- Current implementation uses direct frontend Groq calls (`VITE_GROQ_API_KEY`).
- For production-grade security, move Groq calls behind a server proxy or Supabase Edge Function.
