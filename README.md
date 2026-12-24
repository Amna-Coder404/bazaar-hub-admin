# Bazaar Hub Admin

Admin dashboard for the Bazaar Hub store: orders, products and variants, categories, inventory and customers.

- **Frontend** - React 19, TypeScript, Vite, Mantine, React Query, Clerk (sign in)
- **Backend** - `server/`: Express 5, Neon Postgres, Clerk (token verification)

## 1. Set up the database (Neon)

1. Create a Neon project and copy the connection string.
2. Put it in `server/.env` as `DATABASE_URL` (see `server/.env.example`).
3. Create the tables:

```bash
cd server
npm install
npm run db:migrate
npm run db:seed        # optional demo products, customers and orders
```

## 2. Set up Clerk

1. Create a Clerk application with **email + password** sign-in.
2. Create your admin user in the Clerk dashboard (Users -> Create user).
3. Add the keys: `CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `server/.env`, and `VITE_CLERK_PUBLISHABLE_KEY` in the root `.env`.
4. Give that user admin access:

```bash
cd server
npm run make-admin -- you@example.com
```

Only users whose role is `admin` in the `users` table can use the admin site.

## 3. Run it

```bash
# terminal 1 - API on http://localhost:4000
cd server
npm run dev

# terminal 2 - website on http://localhost:5173
npm install
npm run dev
```

Copy `.env.example` to `.env` (root) and `server/.env.example` to `server/.env` first.

## Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| `.env` | `VITE_CLERK_PUBLISHABLE_KEY` | Clerk publishable key |
| `.env` | `VITE_API_URL` | API address (default `http://localhost:4000`) |
| `server/.env` | `DATABASE_URL` | Neon connection string |
| `server/.env` | `CLERK_SECRET_KEY` / `CLERK_PUBLISHABLE_KEY` | Clerk keys |
| `server/.env` | `FRONTEND_URL` | Allowed website origin(s) for CORS, comma separated |
| `server/.env` | `PORT` | API port (default 4000) |

## Deploying

- Frontend: `npm run build` produces `dist/` (a `vercel.json` SPA rewrite is included). Set `VITE_CLERK_PUBLISHABLE_KEY` and `VITE_API_URL` in the host.
- Backend: run `npm start` inside `server/` on any Node host (Render, Railway, Fly...). Set the `server/.env` variables there, and set `FRONTEND_URL` to your deployed website address.

## Scripts

Root: `dev`, `build` (typecheck + build), `typecheck`, `lint`, `preview`.
Server: `dev`, `start`, `db:migrate`, `db:seed`, `make-admin`.
