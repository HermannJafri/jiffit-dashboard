# Jiffit Dashboard — Developer Setup

## Prerequisites

- Node.js 18+
- The backend (`jiffit-backend`) running locally — set that up first
- Git

---

## 1. Clone & Install

```bash
git clone https://gitlab.com/hermannjafri-group/jiffit-dashboard-next.git
cd jiffit-dashboard-next
npm install
```

---

## 2. Environment Variables

Copy the example file:

```bash
cp .env.example .env.local
```

Open `.env.local` — it contains:

```
NEXT_PUBLIC_API_BASE_URL=/api/v1
JIFFIT_API_ORIGIN=http://localhost:3044
NEXT_PUBLIC_UPLOAD_API_BASE_URL=
NEXT_PUBLIC_SOCKET_URL=
```

| Variable | What to set |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Leave as `/api/v1` — do not change |
| `JIFFIT_API_ORIGIN` | URL of your local backend. Default is `http://localhost:3044` |
| `NEXT_PUBLIC_UPLOAD_API_BASE_URL` | Optional direct backend `/api/v1` URL for large media uploads. Leave blank locally. |
| `NEXT_PUBLIC_SOCKET_URL` | Leave blank — auto-detects from `JIFFIT_API_ORIGIN` |

> **If the backend is running on a different port**, change only `JIFFIT_API_ORIGIN`:
> ```
> JIFFIT_API_ORIGIN=http://localhost:YOUR_PORT
> ```

> **Do NOT commit `.env.local`** — it is in `.gitignore`.

---

## 3. Run the Dev Server

```bash
npm run dev
```

Dashboard opens at `http://localhost:3000`.

Log in with the seeded super admin account:
- **Username:** `superadmin`
- **Password:** `Admin@123`

---

## Commands Reference

| Command | When to run |
|---|---|
| `npm install` | After pulling changes that added/updated packages |
| `npm run dev` | Every time you start development |
| `npm run build` | To check for build errors before pushing |
| `npm run lint` | Before pushing — fix any lint errors |

---

## How the API Proxy Works

All `/api/v1/*` requests in the browser are proxied by Next.js to `JIFFIT_API_ORIGIN`. This means:

- The browser never calls the backend directly
- You only need to set `JIFFIT_API_ORIGIN` — the app handles the rest
- No CORS issues in development

The real-time socket (Socket.IO) connects directly to the backend origin, not through the proxy. If you leave `NEXT_PUBLIC_SOCKET_URL` blank, it auto-detects using the page's hostname and port `3044`.

---

## Tech Stack

- Next.js + React + TypeScript
- Ant Design (UI components)
- TanStack React Query (server state)
- Zustand (auth + theme state, persisted to localStorage)
- Axios (HTTP, with JWT interceptor + auto-refresh)
- Socket.IO client (real-time hero arrival notifications)
