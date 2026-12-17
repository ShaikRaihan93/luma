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

With AI configured, the coach uses recent context, responds in the target language, supplies English help, and suggests corrections and replies. Without a key, or if the provider fails, the app clearly labels its scripted **guided practice**. Guided mode is not an open-ended AI model and does not analyse arbitrary grammar.

Browser speech services and the native Android bridge provide text-to-speech and optional dictation. Device voices must support the selected language. Dictation transcribes words; **pronunciation is not graded**.

### Administration

A separate password-protected admin workspace provides:

- Profile totals, daily/weekly activity, XP, lesson and challenge completions, and average saved accuracy.
- Seven-day XP charts and course usage statistics.
- Searchable, paginated learner profiles with course, progress, XP, and activity dates.
- Separate eight-hour admin sessions, sign-out/revocation, constant-time password comparison, and sign-in rate limiting.

The admin panel is read-only. It does not return recovery keys, token hashes, admin passwords, or chat transcripts. “Users” are currently **device profiles**, not verified email accounts. Local analytics include profiles created during manual and automated testing. Historical profiles may lack registration timestamps.

## Architecture

```mermaid
flowchart LR
    Browser[Browser: React] -->|localhost:9090| Web[Nginx container: 80]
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
| Persistence | Spring Data JPA / Hibernate, MariaDB 11.4 |
| Local development database | Persistent H2 file, MySQL compatibility mode |
| Backend build | Gradle 8.14 wrapper, **Groovy DSL** |
| Frontend | React 19, JavaScript/JSX, Vite 7, custom CSS, Lucide icons |
| Android | Capacitor 6.2.4, Android SDK 34, native text-to-speech/speech-input plugin |
| AI | Server-side OpenAI-compatible Chat Completions adapter |
| Deployment | Docker Compose, multi-stage Dockerfiles, Nginx |
| Tests | JUnit/Spring tests in Groovy, Playwright browser journeys |

## Ports

| Service | Address | Host exposure |
| --- | --- | --- |
| Complete Docker app | **http://localhost:9090** → Nginx `80` | Localhost only |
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

Open http://localhost:9090. Open `/#admin` and use your `ADMIN_PASSWORD` for administration. Startup waits for database and API health.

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
3. **AI:** streamed replies, real-time spoken sessions, lesson-aware coaching, post-conversation reviews, provider budgets, and model evaluations.
4. **Speech:** dedicated pronunciation assessment; dictation alone cannot provide a valid pronunciation score.
5. **Accounts:** real sign-in/recovery, verified identities where appropriate, cross-device sync, and offline Android lessons.
6. **Analytics:** exercise-attempt history, lesson funnels, difficult-question analysis, retention cohorts, and efficient database-level aggregation.
7. **Operations:** Flyway/Liquibase migrations, automated backups/restore drills, CI, API contracts, visual regression checks, monitoring, and global abuse controls.
8. **Accessibility:** screen-reader and keyboard audits, adjustable typography, stronger contrast options, and reduced-data mode.
9. **Release:** update Android tooling for store requirements, configure release signing, build an AAB, and deploy behind HTTPS.
10. **Maintainability:** split large React screens, document the API with OpenAPI, and add a reviewed curriculum editor.

These are proposed next steps, not implemented features.
