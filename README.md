# MiraiGo

MiraiGo is a Japanese learning platform: courses, vocabulary, grammar, kanji,
JLPT practice and AI conversation practice. This repository holds every part
of it.

## Layout

| Folder | What it is | Stack |
|---|---|---|
| [`apps/web/`](apps/web/README.md) | Learner app for iOS, Android and web from one codebase | Expo SDK 58, React Native, Expo Router, MUI, Tailwind |
| [`apps/admin/`](apps/admin/README.md) | Admin console for users, courses, study content and JLPT exams | Next.js 16, MUI 6, Tailwind |
| [`apps/api/`](apps/api/README.md) | Backend API: auth, courses, study data, progress, JLPT exams, AI chat | Java 21, Spring Boot 3, PostgreSQL, Redis |
| [`apps/ai/`](apps/ai/README.md) | Japanese speech and language service: transcription, pronunciation, analysis | Python, FastAPI |
| [`docs/`](docs) | Documentation: `docs/web`, `docs/admin`, `docs/api`, `docs/lab` (AI research) and the demo runbook | Markdown |

## Run everything with Docker

Step-by-step guide (Vietnamese), with troubleshooting and phone setup:
[docs/LOCAL-SETUP.md](docs/LOCAL-SETUP.md).

One command from the repository root starts the API (with PostgreSQL and
Redis), the admin console, the learner app and the AI service:

```bash
cp .env.example .env                     # every setting, with local values
docker-compose up -d --build             # or: docker compose up -d --build
```

| Service | Address |
|---|---|
| API | http://localhost:8080 |
| Admin console | http://localhost:3002 |
| Learner app on the web | http://localhost:8081 |
| Learner app on iOS and Android | scan the QR code from `docker-compose logs -f web` with Expo Go |
| AI service | http://localhost:8090 (API docs at /docs) |

For a phone, set `LAN_IP` and `MOBILE_API_BASE_URL=http://<LAN_IP>:8080` in
`.env`. The phone must be on the same network as this machine.

Log in to the admin console with `ADMIN_USERNAME` / `ADMIN_PASSWORD` from
`.env`. Speech recognition in the AI service needs models first:
`apps/ai/scripts/download_models.sh apps/ai/models`.

Stop everything with `docker-compose down`. Database and Redis data are kept in
the `nihongo-master_postgres_data` and `nihongo-master_redis_data` volumes.

## Account types

| Role | Who | What it can do | How to get one |
|---|---|---|---|
| `USER` | Learner (Học viên) | Study courses, vocabulary, grammar and kanji; take JLPT exams; use AI practice | Register in the learner app |
| `LECTURER` | Lecturer (Giảng viên) | Everything a learner can, plus create JLPT exams with AI and review them (approve or reject) | An admin sets the role on the Users page of the admin console |
| `ADMIN` | Administrator (Quản trị viên) | Sign in to the admin console; manage users and roles, courses, study content and JLPT exam imports; create JLPT exams with AI | Created on first start from `ADMIN_USERNAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`, or promoted by another admin |

- New registrations are always `USER`. After a role change, sign out and in again.
- Only `ADMIN` accounts can use the admin console. Reviewing exams is for
  `LECTURER` accounts only.
- The admin account is only created when the database has no admin yet, so
  changing `ADMIN_PASSWORD` later does not change an existing account.
- The values in `.env.example` are for local use only. Choose your own password
  on a public server and never commit real passwords.

## Run one app without Docker

```bash
cd apps/web && npm install && npm run web     # learner app, http://localhost:3001
cd apps/admin && npm install && npm run dev   # admin console, http://localhost:3002
```

Each app also keeps its own compose file (`apps/api/compose.yaml`,
`apps/web/compose.yaml`, `apps/ai/docker-compose.yml`).

## Checks

```bash
cd apps/web && npm run typecheck && npm run lint
cd apps/admin && npm run lint && npm run build
cd apps/api && ./mvnw test
```

## Deployment

- **Web:** Vercel, with Root Directory set to `apps/web`. See
  [docs/web/vercel-deployment.md](docs/web/vercel-deployment.md).
- **API:** [`.github/workflows/deploy-api-ec2.yml`](.github/workflows/deploy-api-ec2.yml)
  rebuilds the API on EC2 when `apps/api/` changes on `main`.

## Documentation

- [Run everything locally](docs/LOCAL-SETUP.md)
- [Demo runbook](docs/DEMO-RUNBOOK.md)
- [API and study data](docs/api/API_AND_STUDY_DATA.md)
- [Learner database audit](docs/api/LEARNER_DATABASE_AUDIT.md)
- [Web integration](docs/web/web-integration.md)
- [Admin dashboard](docs/admin/ADMIN_DASHBOARD_IMPLEMENTATION.md)
- [AI lab](docs/lab/README.md)

## License

See [LICENSE](LICENSE).
