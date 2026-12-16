# KAVACH Deployment & Git Guide

## 1. Local Deployment

### Backend (FastAPI)
```bash
cd Kavach_AI-main
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

### Frontend (React + Vite)
```bash
cd Kavach_AI-main/frontend
npm install
npm run dev
```
Open `http://localhost:5173` (or run `.\start_kavach.ps1` on Windows).

---

## 2. Docker Deployment (Single Container)
Builds the React app and serves both the API (`/api/*`) and static frontend on port `8000`:
```bash
cd Kavach_AI-main
docker compose up --build -d
```
Then open `http://localhost:8000`.

---

## 3. Cloud Deployment (Render + Vercel)
1. **Backend on Render**:
   - Connect your GitHub repository and select `Kavach_AI-main` as Root Directory (or use `render.yaml`).
   - Set `CORS_ORIGINS` to your Vercel URL (e.g., `https://kavach.vercel.app`).
   - Optional: add `GEMINI_API_KEY` or `GROQ_API_KEY` in Render Environment Variables.
2. **Frontend on Vercel**:
   - Import the repo in Vercel with Root Directory `Kavach_AI-main/frontend`.
   - Framework Preset: `Vite` (includes `vercel.json` SPA rewrites).
   - Set `VITE_API_BASE_URL` to your Render backend URL.

---

## 4. Pushing to GitHub
```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```
