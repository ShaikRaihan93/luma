# Luma

Language learning for web and Android, built with **Spring Boot + Groovy, React, MariaDB, Gradle, and Docker**.

- **Learning app:** http://localhost:9090
- **Admin panel:** http://localhost:9090/#admin
- **GitHub:** [ShaikRaihan93/luma](https://github.com/ShaikRaihan93/luma)

![German course](docs/luma-german-desktop.png)

## What is implemented

| Course for English-speaking learners | Core levels | Independent number modules | Total lessons |
| --- | ---: | ---: | ---: |
| German | 20 | 4 | 72 |
| Spanish | 3 | 4 | 21 |
| Dutch | 3 | 4 | 21 |
| English practice, with English explanations | 3 | 4 | 21 |

There are **135 lessons and 45 two-part level/module challenges**. Each level or module has two vocabulary lessons, a grammar/pattern lesson, and a challenge. This is original starter content, not an accredited CEFR course or certification programme.

### Learning

- Expandable syllabus with current, completed, and locked lessons.
- Grammar explanations and worked examples before testing.
- Selected introductory words include usage examples and example audio.
- Return to the teaching material during a quiz without losing your question or answer.
- Server-side grading and prerequisite enforcement; clients submit answers, not scores.
- Per-question feedback with explanations and working 1–4 answer shortcuts.
- Completed practice maintains the streak even when replay XP is zero. Lesson/challenge rewards remain one-time.
- At least 70% accuracy to pass. The next core level unlocks after all lessons and its challenge.
- Challenges combine word matching and phrase recall. First matching attempts count toward the result.
- Searchable, deduplicated vocabulary, favourites, and flashcards.
- Per-language progress, best scores, daily goals, XP, streaks, and a seven-day activity chart.

### Numbers

The Numbers section is independently accessible in every course. You do not have to finish the main syllabus first:

1. **Counting:** zero to twenty and larger-number patterns.
2. **Prices:** tens, hundreds, amounts, decimal notation, and payment phrases.
3. **Dates:** months, date expressions, and ordinal-number conventions.
4. **Times:** exact hours, quarter hours, and half hours—including German/Dutch “half eight” conventions.

Each module has its own prerequisites and assessment. Progress and XP contribute to the same learner profile.

### Conversation and audio

Introductions, café orders, directions, and grammar practice each have a clear practice goal. Type, select a suggested reply, or dictate on a supported device. Play back the coach's messages and teaching examples.

With AI configured, the coach uses recent context, responds in the target language, supplies English help, and suggests corrections and replies. Use **Review conversation** for an AI-estimated text grammar/clarity score and next steps. It is not a proficiency or pronunciation certification. Without a key, or if the provider fails, the app clearly labels its scripted **guided practice**. Guided mode is not an open-ended AI model. It catches a small set of explicitly defined errors (for example, “Yo es” → “Soy”), labels unchecked replies, and provides a limited pattern review without inventing a fluency score. Conversation XP rewards participation, not correctness.

Browser speech services and the native Android bridge provide text-to-speech and optional dictation. Device voices must support the selected language. Dictation transcribes words; **pronunciation is not graded**.

### Administration

A separate password-protected admin workspace provides:

- Profile totals, daily/weekly activity, XP, lesson and challenge completions, and average saved accuracy.
- Seven-day XP charts and course usage statistics.
- Searchable, paginated learner profiles with course, progress, XP, and activity dates.
- Individual administrator names/passwords, database-backed eight-hour sessions, sign-out/revocation, PBKDF2 password hashes, and per-client sign-in rate limiting.
- Administrator creation and a latest-100 security audit log for sign-ins, failed sign-ins, sign-outs, and account creation.

Learner data is read-only in admin. Analytics use SQL aggregation and database pagination rather than loading learner collections. Admin does not return recovery keys, token hashes, passwords, or chat transcripts. “Users” counts **learning profiles**, whether guests or linked to optional accounts; these are not verified email identities. Local analytics include profiles created during manual and automated testing. Historical profiles may lack registration timestamps.

### Optional accounts and guest privacy

Browsing the curriculum does not create a database profile. Starting a practice activity creates a guest profile; creation is limited to 10 per client IP per hour. In profile settings, create an optional sign-in name/password account to retain existing progress, or sign in on another device. Learner sessions last 30 days; administrator sessions last eight hours and survive API restarts. Sign-out revokes that session. Passwords use PBKDF2-HMAC-SHA256 with 210,000 iterations and random salts; they are never stored in plain text.

Email-like names are accepted as identifiers only: email verification, reset emails, Google sign-in, and automatic merging of two profiles are not implemented. Keep your credentials and private guest recovery key. A backup downloaded while signed in contains an expiring session token; sign-in remains the long-term recovery method. Chat transcripts and favourites remain local to each device; account sync currently covers server-held course progress, XP and preferences.

## Architecture

```mermaid
flowchart LR
    Browser[Browser: React] -->|localhost:9090| Web[Nginx container: 8080]
    Android[Android: React + Capacitor] -->|emulator / HTTPS deployment| Web
    Web -->|/api| API[Spring Boot + Groovy: 8080]
    API --> Learning[Courses, prerequisites, grading and progress]
    API --> Admin[Admin sessions and analytics]
    API --> JPA[Spring Data JPA / Hibernate]
    JPA --> DB[(MariaDB: 3306)]
    API --> Tutor[Conversation adapter]
    Tutor --> Guided[Built-in guided scenarios]
    Tutor -. optional .-> AI[OpenAI-compatible provider]
```

React is shared by web and Android. Android adds a native speech plugin. Nginx serves the production frontend and forwards API requests. The Groovy backend owns scores, unlocks, profiles, and analytics. MariaDB persists data in a named Docker volume.

Course material is versioned in `backend/src/main/resources/courses.json`. Chat transcripts and vocabulary favourites stay in device storage. Recent dialogue is sent to the API when asking the coach for a reply. Provider credentials remain server-side.

Docker runs **web + API + database**. Android is compiled separately with Gradle and connects to the same API.

## Tech stack

| Layer | Technology |
| --- | --- |
| Backend | Spring Boot 3.5.16, Groovy 4, Java 17 runtime |
| API and validation | Spring Web, Jakarta Bean Validation |
| Persistence | Spring Data JPA / Hibernate, JDBC analytics, Flyway, MariaDB 11.4 |
| Local development database | Persistent H2 file, MySQL compatibility mode |
| Backend build | Gradle 8.14 wrapper, **Groovy DSL** |
| Frontend | React 19, JavaScript/JSX, Vite 7, custom CSS, Lucide icons |
| Android | Capacitor 6.2.4, Android SDK 34, native text-to-speech/speech-input plugin |
| AI | Server-side OpenAI-compatible and Anthropic Messages adapters |
| Deployment | Docker Compose, multi-stage Dockerfiles, Nginx |
| Tests | JUnit/Spring tests in Groovy, Playwright browser journeys |

## Ports

| Service | Address | Host exposure |
| --- | --- | --- |
| Complete Docker app | **http://localhost:9090** → Nginx `8080` | Localhost only |
| Admin UI | **http://localhost:9090/#admin** | Same web port; password required |
| API in Docker | `api:8080` | Internal only; accessed through `/api` |
| MariaDB in Docker | `db:3306` | Internal only |
| Optional Vite development server | `http://localhost:5173` | When running `npm run dev` |
| Optional standalone Spring Boot | `http://localhost:8080` | When running `./gradlew bootRun` |
| Android emulator → host app | `http://10.0.2.2:9090` | Uses host port 9090 |

Change `WEB_PORT` in `.env` for another host port, and update `ALLOWED_ORIGINS` and Android's `VITE_API_URL` accordingly. Internal API/database ports can remain unchanged.

## Run with Docker

Requirements: Docker Desktop with Compose v2.

```sh
git clone git@github.com:ShaikRaihan93/luma.git
cd luma
cp .env.example .env
```

Edit `.env`: choose database passwords and a **unique admin password of at least 16 characters**. The example admin password is deliberately rejected by the API.

```sh
docker compose up --build -d
docker compose ps
```

Open http://localhost:9090. Open `/#admin` directly (it is not advertised in learner navigation). The first administrator uses `ADMIN_USERNAME` (default `owner`) and `ADMIN_PASSWORD`. This bootstraps only when no administrator exists; later environment changes do not reset stored passwords. Add individual administrators through the admin security section. Startup waits for database and API health.

```sh
docker compose logs -f api          # logs
docker compose up -d --build        # rebuild after code changes
docker compose restart api         # restart only the API
docker compose down                # stop; keep the database
```

**`docker compose down -v` deletes the database volume and all saved learner data.** Admin sessions expire on API restart; learner profiles persist in MariaDB.

For the initial local build, an operator-only credential file is provided outside the repository. It must not be committed or shared. New checkouts should configure their own password.

## Run locally without Docker

Requirements: **Java 17** and **Node 22.12+**.

```sh
# Terminal 1
cd backend
./gradlew bootRun

# Terminal 2
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` to port 8080. Local development uses `backend/data/luma`, a persistent H2 file. Docker uses MariaDB; the two databases are separate.

To use a local MariaDB instead, export `DATABASE_URL=jdbc:mariadb://localhost:3306/luma`, `DATABASE_USER`, and `DATABASE_PASSWORD` in the backend terminal. Export `ADMIN_PASSWORD` there to enable local admin access.

Spring Boot does **not** automatically load the root `.env`; Docker Compose does. For standalone development, export the relevant values before running Gradle.

## AI configuration

In the root `.env`:

```dotenv
AI_API_KEY=your-provider-key
AI_API_URL=https://api.openai.com/v1/chat/completions
AI_MODEL=gpt-4o-mini
```

The model is an example; select a model available to your provider/account that supports JSON-object output and `max_completion_tokens`.

```sh
docker compose up -d --force-recreate api
```

Refresh the conversation page. AI calls can incur provider charges. No external AI request is made when the key is empty. The adapter bounds message/history lengths and limits each learner to 12 requests per minute. A failure falls back to explicitly labelled guided practice.

For an OpenAI-compatible local provider, configure its endpoint/model and use `AI_API_KEY=local` if it accepts any nonempty key. From Docker on macOS/Windows, a host service is generally reached through `host.docker.internal`. Model installation and provider compatibility are separate setup tasks.

Keep credentials out of `VITE_` variables, frontend source, Android assets, logs, and Git.

References: [OpenAI quickstart](https://developers.openai.com/api/docs/quickstart), [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create).

### Anthropic / Claude

Set `AI_PROVIDER=anthropic`, `AI_API_URL=https://api.anthropic.com/v1/messages`, `AI_MODEL` to a Claude model ID enabled for your account, and `AI_API_KEY` to your Anthropic API key. Recreate the API container. The adapter sends `system`, `messages`, `max_tokens`, `x-api-key`, and `anthropic-version` and parses text content blocks using the [Anthropic Messages API](https://platform.claude.com/docs/en/api/messages/create). Do not put provider keys in frontend variables. Adapter tests use local fake providers; no paid request is required to run tests.

### Database upgrades and proxy deployment

Flyway migrations live in `backend/src/main/resources/db/migration`; Hibernate uses `validate`. Fresh databases migrate automatically. For a database created by the older Hibernate `update` build, make a database backup first, then run once:

```sh
FLYWAY_BASELINE_ON_MIGRATE=true docker compose up -d --build --wait
docker compose up -d --wait
```

The first command baselines the existing learner schema at V1 and applies V2 for accounts/indexes. The second returns baseline protection to its default `false`. This assumes the existing four learner tables match the old Luma schema; do not enable baselining for an arbitrary database. Never use `down -v` to upgrade a database you want to keep.

Nginx runs as an unprivileged user on internal port 8080, and replaces incoming forwarded-IP headers before proxying. Spring's native forwarding support trusts the internal proxy; the API is not published on the host. When introducing another load balancer, explicitly configure its trusted addresses and real-IP handling. API/profile/auth burst limits are per process; multiple replicas need a shared gateway limiter. Admin security events are persisted; configure retention appropriate for your deployment.

CSP and standard security headers apply to HTML and assets. HSTS is sent only when Nginx itself serves HTTPS. This localhost HTTP demo deliberately does not send HSTS; an external HTTPS terminator must set it there.

## Android

The native project is in `frontend/android`. Requirements: Java 17, Android SDK 34, Build Tools 34.0.0, and Android Studio or command-line tools. Set `ANDROID_HOME`, or configure `frontend/android/local.properties` locally.

### Emulator debug APK

Start Docker on port 9090, then:

```sh
cd frontend
npm ci
VITE_API_URL=http://10.0.2.2:9090 npm run build
npx cap sync android
cd android
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

The debug-only networking policy permits HTTP to `10.0.2.2` and `localhost`. Native speech recognition launches the installed Android recognizer and its permission flow. If no recognizer or language voice is installed, text practice remains available.

### Physical devices and release builds

```sh
cd frontend
VITE_API_URL=https://your-backend.example.com npm run build
npx cap sync android
npx cap open android
```

Use an HTTPS backend reachable from the phone and allow `https://localhost` as a native origin. Release builds do not enable mixed HTTP content. Configure current store SDK requirements, signing, and a Play Store account before publishing. The current APK is a **development build**, not a signed production release.

Run `npm run build` without `VITE_API_URL` to restore a relative-API web bundle after building Android. Docker builds its own web bundle.

## Profiles, storage, and security boundaries

The learner app uses a device profile rather than email/password registration. A random 256-bit bearer recovery key is kept in browser/WebView storage; the database stores only its SHA-256 hash. Possession of the recovery key grants profile access. Web settings can export a private backup and restore its key against the same server.

- Database: name, course, preferences, scores, activity dates, and profile metadata.
- Device storage: dialogue history, vocabulary favourites, learner recovery key.
- AI provider: recent dialogue only when AI is enabled and a reply is requested.
- Optional browser/device speech service: dictation may use that service.
- Admin credential: backend environment only. Admin session tokens expire after eight hours and are revocable on sign-out.

Do not expose this pilot publicly without adding production identity/recovery, HTTPS, deployment-wide rate limiting, AI budgets, operational backups, and appropriate privacy/consent controls. Schema management currently uses Hibernate update; migration tooling is a planned improvement.

## Tests and verification

```sh
cd backend
./gradlew test bootJar

cd ../frontend
npm ci
npm audit
npm run build
npx playwright install chromium
# With Docker running:
E2E_BASE_URL=http://localhost:9090 npm run test:e2e
```

Set `ADMIN_E2E_PASSWORD` in the test environment to include the protected admin journey; otherwise that one test is skipped. An existing Chromium executable can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

The backend suite covers all courses, grading, unlocks, number-module independence, profile isolation, concurrent submissions, streak dates, validation, AI request/failure handling, admin access, search, and sign-out. AI tests use a local fake provider without paid calls. Browser tests cover the full learning journey, both games, grammar, vocabulary, 20 German levels, numbers, mobile layouts, and admin workflows.

See [verification notes](docs/VERIFICATION.md) for observed results and limits. Live paid AI calls and real-world pronunciation assessment are not claimed as tested.

## Project structure

```text
backend/
  src/main/groovy/com/luma/  API, learning rules, persistence, tutor and admin
  src/main/resources/       Course data and server configuration
  src/test/groovy/          Backend integration/provider tests
frontend/
  src/                      React interface and speech adapters
  android/                  Native Android project and voice plugin
  scripts/                  Build-tool compatibility patch
  tests/                    Browser journeys
compose.yaml                Web + API + MariaDB
.env.example                Configuration template; contains no real credentials
```

Capacitor 6.2.4 keeps the Android build compatible with Java 17. The CLI's old default import is adapted by `scripts/patch-capacitor.cjs` so it can use patched `tar` 8. Dependency overrides also patch `glob` and `minimatch`. `npm ci` applies this tooling patch automatically; the native runtime is not modified.

## GitHub repository

Repository: **[github.com/ShaikRaihan93/luma](https://github.com/ShaikRaihan93/luma)**. Default branch: `main`.

The repository contains application source, original curriculum, tests, Docker configuration, Gradle wrappers, and the npm lockfile. `.gitignore` excludes credentials, databases, dependencies, generated builds, Android signing keys, recovery backups, and machine-specific SDK paths. Admin screenshots containing profile data are also excluded.

Use a dedicated checkout of this repository. The existing `main` history is preserved; contribute through normal commits and pull requests.

Choose a licence before publishing as open source. No open-source licence is assumed. Recommended next repository steps: protected branches, pull requests, CI, and tagged releases.

## Future improvements

1. **Teaching:** expand other core courses to German's depth, native-speaker review, CEFR-aligned objectives, placement tests, and additional instruction languages.
2. **Practice:** spaced repetition driven by mistakes, sentence construction, listening-only challenges, and optional learning plans/reminders.
3. **AI:** streamed replies, real-time spoken sessions, lesson-aware coaching, richer conversation evaluations, provider budgets, and model evaluations.
4. **Speech:** dedicated pronunciation assessment; dictation alone cannot provide a valid pronunciation score.
5. **Accounts:** email verification/reset, Google sign-in, secure account recovery, transcript/favourite sync, and offline Android lessons.
6. **Analytics:** exercise-attempt history, lesson funnels, difficult-question analysis, retention cohorts, and indexed search tuning at production scale.
7. **Operations:** migration CI checks, automated backups/restore drills, CI, API contracts, visual regression checks, monitoring, and global abuse controls.
8. **Accessibility:** screen-reader and keyboard audits, adjustable typography, stronger contrast options, and reduced-data mode.
9. **Release:** update Android tooling for store requirements, configure release signing, build an AAB, and deploy behind HTTPS.
10. **Maintainability:** continue splitting the remaining dashboard views, document the API with OpenAPI, and add a reviewed curriculum editor.

These are proposed next steps, not implemented features.

## Review remediation

See [the review resolution log](docs/REVIEW-FIXES.md) and [verification details](docs/VERIFICATION.md) for the supplied report’s fixes, upgrade checks and limits.
