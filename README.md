# AI Business Co-Pilot

A MERN stack SaaS platform that centralizes business data and provides AI-driven insights, natural language Q&A, and actionable recommendations for small and medium businesses.

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS 4, React Router
- **Backend:** Node.js, Express 5
- **Database:** MongoDB with Mongoose
- **AI:** OpenRouter (GPT-3.5 Turbo or compatible models)

## Project Structure

```
dafinitiq-ai-task/
├── backend/
│   ├── config/          # Database, env config
│   ├── controllers/     # Route handlers
│   ├── middleware/      # Auth, error handling
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API routes
│   ├── services/        # Business logic, OpenRouter
│   ├── scripts/         # Seed script
│   └── index.js         # Entry point
├── frontend/
│   └── src/
│       ├── api/         # API client & endpoints
│       ├── components/  # Reusable components
│       ├── context/     # Auth context
│       ├── pages/       # Page components
│       └── ...
└── README.md
```

## Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your values:
# MONGODB_URI=mongodb://localhost:27017/aiBusiness
# OPENROUTER_API_KEY=your_key         # Required for AI Q&A (free trial at openrouter.ai)
# JWT_SECRET=your_random_secret
```

### 2. Seed Demo Data (optional)

```bash
cd backend
npm run seed
```

Creates a demo user: `demo@aibusiness.com` / `demo1234` and sample business data, insights, and recommendations.

### 3. Frontend

```bash
cd frontend
npm install
```

### 4. Run Development

**Terminal 1 – Backend:**
```bash
cd backend
npm run dev
```

**Terminal 2 – Frontend:**
```bash
cd frontend
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:5000

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get current user |
| GET | /api/dashboard/overview | Dashboard summary |
| POST | /api/qa/ask | Ask AI question |
| GET | /api/qa/history | Q&A history |
| GET | /api/insights | List insights |
| PATCH | /api/insights/:id/read | Mark insight read |
| GET | /api/recommendations | List recommendations |
| PATCH | /api/recommendations/:id/adopt | Adopt recommendation |

## Environment Variables

### Backend (.env)
- `MONGODB_URI` – MongoDB connection string
- `OPENROUTER_API_KEY` – OpenRouter API key
- `JWT_SECRET` – Secret for JWT signing
- `FRONTEND_URL` – Frontend origin (for CORS)
- `PORT` – Server port (default 5000)

### Frontend
- `VITE_API_URL` – API base URL (optional; dev uses proxy)
