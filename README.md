# RemaindU
Needs Java 17+, Maven, Node 18+, MongoDB (local or Atlas), an SMTP account (Gmail needs an app password).

## Run
    cd backend  && cp .env.example .env && mvn spring-boot:run    # :8080
    cd frontend && cp .env.example .env && npm install && npm run dev   # :5173
Fill in backend/.env first. The first admin comes from ADMIN_EMAIL and ADMIN_PASSWORD (12+ characters).

## API
| Method | Path | Access |
|---|---|---|
| POST | /api/auth/register, /verify-email, /login | public |
| GET | /api/tasks?view=&q=&type=&mine=&page= , /api/tasks/{id} | public |
| POST, PUT, DELETE | /api/tasks, /api/tasks/{id} | owner or admin |
| GET | /api/admin/students?q=&page= , /api/admin/stats | admin |
| DELETE, POST | /api/admin/students/{id} , /{id}/reactivate | admin |

Logout is client-side (the token is discarded).

## Test by hand
Register and verify two students. A creates a task; B's PUT and DELETE on it must return 403.
A student token on /api/admin/stats must return 403. Disabling a student must make their token return 401.

## Deploy
Backend: `mvn package`, run the jar with the variables set, behind HTTPS.
Frontend: set VITE_API_URL, `npm run build`, host dist/ with all routes rewritten to index.html.

## Not built yet
Admin panel screens, shadcn/ui, React Hook Form + Zod, password reset, automated tests.
