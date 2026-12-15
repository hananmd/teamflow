# TeamFlow — Team Task Board

**Live Demo:** https://teamflow-web-vnlr.onrender.com

TeamFlow is a full-stack Team Task Board application built with **React (JavaScript + Tailwind CSS)**, **ASP.NET Core Web API (.NET 10 / C#)**, **MySQL 8.0**, **Entity Framework Core**, and **Firebase (Authentication + Firestore)**.

Users can register and sign in via Firebase Authentication, create private projects, invite registered teammates by email, manage tasks across **To Do**, **In Progress**, and **Done**, collaborate on tasks with live Firestore comments, and monitor overdue tasks per team member.

---

## Architecture Overview

```text
React SPA (Vite + Tailwind CSS + React Router)
   │
   ├── Firebase Auth SDK ───────────────► Firebase Authentication (Email / Password)
   ├── Firestore SDK (onSnapshot) ──────► Cloud Firestore: tasks/{taskId}/comments/{commentId}
   └── Fetch API (Bearer ID Token) ─────► ASP.NET Core Web API (.NET 10)
                                             ├── GlobalExceptionMiddleware (JSON error envelope)
                                             ├── FirebaseAuthMiddleware (Admin SDK token verify + User sync)
                                             ├── Controllers (HTTP only)
                                             ├── Services (RBAC, validation, SQL report, Firestore sync)
                                             └── EF Core + MySQL 8.0 (Users, Projects, ProjectMembers, Tasks)
```

### Repository Structure

```text
teamflow/
├── backend/
│   ├── TeamFlow.sln
│   ├── Dockerfile
│   ├── TeamFlow.Api/
│   │   ├── Authorization/      # ProjectRoles & HttpContext current-user extensions
│   │   ├── Configuration/      # CorsOptions & FirebaseOptions
│   │   ├── Controllers/        # Health, Auth, Projects, Tasks, Reports
│   │   ├── Data/               # AppDbContext & Fluent API mappings/indexes
│   │   ├── DTOs/               # Request/Response records & ApiErrorResponse
│   │   ├── Exceptions/         # AppException
│   │   ├── Middleware/         # GlobalExceptionMiddleware & FirebaseAuthMiddleware
│   │   ├── Models/             # User, Project, ProjectMember, TaskItem, TaskConstants
│   │   ├── Services/           # Business logic, RBAC, Firestore access sync, SQL reports
│   │   └── Program.cs
│   └── TeamFlow.Tests/         # xUnit unit & service tests
├── frontend/
│   ├── public/images/          # Brand logo & auth showcase image
│   ├── src/
│   │   ├── __tests__/          # Vitest + React Testing Library tests
│   │   ├── components/         # Layout, Dashboard cards, Modals, TaskBoard, CommentSection
│   │   ├── config/             # Firebase Web SDK initialization
│   │   ├── context/            # AuthContext (loading / authenticated / unauthenticated)
│   │   ├── pages/              # Login, Register, Projects, ProjectBoard, Reports, NotFound
│   │   ├── services/           # Separate Fetch & Firestore service modules
│   │   └── utils/              # Dashboard metric aggregation & validation helpers
│   └── vite.config.js
├── .github/workflows/ci.yml    # GitHub Actions CI/CD pipeline
├── render.yaml                 # Render.com Blueprint (Docker API + Static Web)
├── schema.sql                  # MySQL 8.0 DDL with constraints & composite indexes
├── seed.sql                    # Sample users, projects, memberships, and tasks
├── firestore.rules             # Firestore security rules for task comments
├── docker-compose.yml          # MySQL 8.0 + ASP.NET Core API containers
├── api-requests.http           # REST client collection covering all endpoints
└── .env.example                # Environment variable template
```

---

## Technology Choices & Design Rationale

### Why Entity Framework Core (over Dapper) + Raw SQL for Reporting
- **EF Core (`MySql.EntityFrameworkCore` 10.x)** handles entity relationships, foreign keys, unique constraints, and dynamic filter composition (`status`, `priority`, `search`, `page`) cleanly with strong type safety and zero SQL string-concatenation boilerplate.
- **Single Raw SQL Query (`SqlQueryRaw`)** is used in [`ReportService.cs`](backend/TeamFlow.Api/Services/ReportService.cs) for `GET /api/reports/overdue-by-user` so the `JOIN` and `GROUP BY` aggregation executes in one database round trip with explicit SQL control.

### Why MySQL for Core Data & Firestore for Comments
- **MySQL** stores relational entities (`Users`, `Projects`, `ProjectMembers`, `Tasks`) that require foreign-key integrity, unique constraints, multi-filter queries, and `JOIN`/`GROUP BY` reporting.
- **Cloud Firestore** powers `tasks/{taskId}/comments/{commentId}` with `onSnapshot()` for zero-polling real-time updates across connected clients.
- **Trade-off:** Data spans two stores, so authorization cannot rely on a single MySQL `JOIN` inside Firestore. TeamFlow solves this by having the backend service account sync `memberUids` onto `tasks/{taskId}` whenever tasks or project memberships change, and enforcing membership in [`firestore.rules`](firestore.rules).

### Database Schema & Index Rationale
The schema in [`schema.sql`](schema.sql) and [`AppDbContext.cs`](backend/TeamFlow.Api/Data/AppDbContext.cs) defines two composite indexes on `Tasks`:

1. **`IX_Tasks_ProjectId_Priority_Status (ProjectId, Priority, Status)`**
   - Supports `GET /api/projects/{id}/tasks` via MySQL's leftmost-prefix rule:
     - `WHERE ProjectId = ?`
     - `WHERE ProjectId = ? AND Priority = ?`
     - `WHERE ProjectId = ? AND Priority = ? AND Status = ?`
2. **`IX_Tasks_AssigneeId_Status_DueDate (AssigneeId, Status, DueDate)`**
   - Supports `GET /api/reports/overdue-by-user` by indexing `AssigneeId` alongside `Status <> 'Done'` and `DueDate < CURDATE()`.

Overdue report SQL executed by `GET /api/reports/overdue-by-user`:
```sql
SELECT
    u.Id AS AssigneeId,
    u.Name AS AssigneeName,
    u.Email AS AssigneeEmail,
    COUNT(t.Id) AS OverdueTaskCount
FROM Tasks t
INNER JOIN ProjectMembers pm
    ON pm.ProjectId = t.ProjectId
    AND pm.UserId = @currentUserId
INNER JOIN Users u
    ON u.Id = t.AssigneeId
WHERE t.Status <> 'Done'
    AND t.DueDate IS NOT NULL
    AND t.DueDate < @todayUtc
GROUP BY u.Id, u.Name, u.Email
ORDER BY OverdueTaskCount DESC, u.Name ASC;
```

---

## Prerequisites & Setup (Under 10 Minutes)

- **.NET SDK 10.0+**
- **Node.js 20+** and **npm**
- **Docker** (recommended for MySQL 8.0) or a local MySQL 8.0 server
- A free **Firebase** project

### 1. Firebase Setup
1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Build → Authentication → Sign-in method → Email/Password**.
3. Create **Build → Firestore Database** in production mode.
4. In **Firestore Database → Rules**, paste the contents of [`firestore.rules`](firestore.rules) and click **Publish**.
5. Under **Project settings → General → Your apps → Web (`</>`)**, register a web app and copy its config into `frontend/.env`.
6. Under **Project settings → Service accounts → Generate new private key**, download the JSON file and save it locally as `backend/TeamFlow.Api/firebase-service-account.json` (gitignored).

### 2. Environment Variables
Use [`.env.example`](.env.example) as reference (never commit `.env`, `appsettings.Local.json`, or service-account keys):

**`frontend/.env`:**
```env
VITE_API_BASE_URL=http://localhost:5000
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-firebase-app-id
```

**`backend/TeamFlow.Api/appsettings.Local.json`:**
```json
{
  "Firebase": {
    "ProjectId": "your-firebase-project-id",
    "CredentialsPath": "firebase-service-account.json"
  }
}
```

### 3. Database Setup (Docker Compose)
Start MySQL 8.0 (automatically runs [`schema.sql`](schema.sql) on first start):
```bash
docker compose up -d mysql
```

Load sample seed data (optional):
```bash
docker exec -i teamflow-mysql mysql -uteamflow_user -pteamflow_pass teamflow < seed.sql
```

*(Alternatively, using EF Core tools if running outside Docker: `dotnet ef migrations add InitialCreate --project backend/TeamFlow.Api` and `dotnet ef database update --project backend/TeamFlow.Api`.)*

### 4. Run Backend & Frontend
**Backend (`http://localhost:5000`):**
```bash
dotnet restore backend/TeamFlow.sln
dotnet run --project backend/TeamFlow.Api
```

**Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm install
npm run dev
```

*(To run both MySQL and the API in containers: `docker compose up --build`.)*

### 5. Run Automated Tests
**Backend (xUnit — 23 tests):**
```bash
dotnet test backend/TeamFlow.sln -c Release
```

**Frontend (Vitest + React Testing Library — 27 tests):**
```bash
cd frontend
npm test
```

---

## Deployment (Render.com) & CI/CD

### CI/CD Pipeline (GitHub Actions)
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request targeting `main` or `dev`:
1. **`backend-ci`**: Restores, builds in `Release`, runs all xUnit tests, and checks NuGet dependencies for known vulnerabilities.
2. **`frontend-ci`**: Runs `npm ci`, `npm test`, `npm run build` (with vendor/Firebase chunk splitting), and `npm audit --omit=dev --audit-level=high`.
3. **`docker-verify`**: Builds [`backend/Dockerfile`](backend/Dockerfile) to verify the production container image compiles cleanly.
4. **`deploy-render`**: On pushes to `main` (or manual dispatch), optionally triggers `RENDER_API_DEPLOY_HOOK` / `RENDER_WEB_DEPLOY_HOOK` secrets and verifies `/api/health` if `RENDER_API_URL` is configured.

### Deploying to Render.com via Blueprint
[`render.yaml`](render.yaml) defines two Render services tracking `main`:
- **`teamflow-api`** (Docker Web Service, `rootDir: backend`, health check `/api/health`, automatically binds to Render's `$PORT`).
- **`teamflow-web`** (Static Site, `rootDir: frontend`, build `npm ci && npm run build`, SPA rewrite `/* -> /index.html`, security headers).

**Setup Steps:**
1. **Provision a MySQL 8.0 database** (Render natively provisions PostgreSQL, so use an external MySQL host such as Aiven, Railway, or PlanetScale/DigitalOcean) and execute [`schema.sql`](schema.sql) once.
2. In the Render Dashboard, click **New → Blueprint**, select this repository (`main` branch), and apply [`render.yaml`](render.yaml).
3. Configure environment variables in Render:
   - **`teamflow-api`**:
     - `ConnectionStrings__DefaultConnection`: MySQL connection string (`Server=...;Port=3306;Database=teamflow;User=...;Password=...;SslMode=Required;`)
     - `Firebase__ProjectId`: your Firebase project ID
     - `Firebase__CredentialsPath`: `/etc/secrets/firebase-service-account.json` *(recommended: upload your service account JSON as a Render Secret File named `firebase-service-account.json`)* or use `Firebase__CredentialsJson` with single-line minified JSON
     - `Cors__AllowedOrigins`: `https://<your-teamflow-web>.onrender.com` (supports comma-separated origins)
   - **`teamflow-web`**:
     - `VITE_API_BASE_URL`: `https://<your-teamflow-api>.onrender.com`
     - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
4. In **Firebase Console → Authentication → Settings → Authorized domains**, add `<your-teamflow-web>.onrender.com`.

---

## REST API Reference

All `/api/*` endpoints except `GET /api/health` and `GET /api/health/db` require `Authorization: Bearer <Firebase ID Token>`.
All errors follow one consistent JSON envelope:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Task validation failed.",
    "details": {
      "title": ["Task title is required."]
    }
  }
}
```

| Method | Endpoint | Purpose | Status Codes |
|---|---|---|---|
| `GET` | `/api/health` | Health check | `200` |
| `GET` | `/api/health/db` | Database connectivity check | `200`, `503` |
| `POST` | `/api/auth/sync` | Idempotent MySQL user provisioning | `200`, `201`, `401` |
| `GET` | `/api/auth/me` | Current user profile | `200`, `401` |
| `GET` | `/api/projects` | List authenticated user's projects | `200`, `401` |
| `POST` | `/api/projects` | Create project (caller becomes `Owner`) | `201`, `400`, `401` |
| `GET` | `/api/projects/{id}` | Project details & members list | `200`, `401`, `404` |
| `DELETE` | `/api/projects/{id}` | Delete project (`Owner` only) | `204`, `401`, `403`, `404` |
| `POST` | `/api/projects/{id}/members` | Add registered user by email (`Owner` only) | `201`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/projects/{id}/members/{userId}` | Remove member (`Owner` only) | `204`, `401`, `403`, `404` |
| `GET` | `/api/projects/{id}/tasks` | Paginated tasks (`status`, `priority`, `search`, `page`, `pageSize`) | `200`, `400`, `401`, `404` |
| `POST` | `/api/projects/{id}/tasks` | Create task (`Owner` only) | `201`, `400`, `401`, `403`, `404` |
| `PUT` | `/api/tasks/{id}` | Update task (`Owner` any; `Member` assigned only) | `200`, `400`, `401`, `403`, `404` |
| `DELETE` | `/api/tasks/{id}` | Delete task (`Owner` only) | `204`, `401`, `403`, `404` |
| `POST` | `/api/tasks/{id}/comments-access` | Sync Firestore `memberUids` access for task | `204`, `401`, `404` |
| `GET` | `/api/reports/overdue-by-user` | Overdue non-Done task counts per assignee | `200`, `401` |

See [`api-requests.http`](api-requests.http) for ready-to-run HTTP requests covering every endpoint.

---

## Key Security & Engineering Decisions

- **Server-side identity & RBAC:** The backend never trusts user IDs from request bodies. Every request verifies the Firebase ID token via Firebase Admin SDK (`FirebaseAuthMiddleware`), provisions/loads the MySQL `Users` record idempotently (`UX_Users_FirebaseUid` + concurrent insert handling), and enforces `Owner` vs. `Member` permissions in services.
- **Token expiry handling:** The frontend registers a dynamic token provider calling `auth.currentUser.getIdToken()`, so the Firebase JS SDK transparently refreshes expired ID tokens before API requests; invalid or expired tokens sent directly to the API are rejected with `401 Unauthorized`.
- **Stale request cancellation:** React data-fetching hooks use `AbortController` and debounced search so out-of-order responses never overwrite newer filter state.
- **Scaling to 100k+ tasks:** `IX_Tasks_ProjectId_Priority_Status` handles filtered queries, and `GET /api/projects/{id}/tasks` already uses server-side pagination (`TotalCount`, `TotalPages`). For `Title` search at 100k+ rows, substring `LIKE '%term%'` would degrade to a scan; adding a MySQL `FULLTEXT` index on `(Title, Description)` or keyset/cursor pagination would keep latency flat.

---

## Known Limitations & Future Enhancements

- **EF Core Migrations:** Schema delivery currently uses [`schema.sql`](schema.sql) (auto-loaded by Docker Compose) rather than checked-in EF Core migration snapshots; `AppDbContext` models match `schema.sql` 1:1.
- **Title Search at Scale:** Substring search uses `LOWER(Title) LIKE '%...%'` without a full-text index.
- **Deferred Optional Enhancements:** Email & in-app notifications, SignalR push updates, drag-and-drop board cards, and first-time guided onboarding were intentionally deferred to keep V1 clean, tested, and focused.

---

## AI Tools Used

AI-assisted coding tools were used to help organize boilerplate, unit tests, and documentation; all architecture, authorization rules, SQL queries, and code have been reviewed for clarity and maintainability.
