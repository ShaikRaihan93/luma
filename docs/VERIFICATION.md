# Verification

Observed on **18 December 2026**. This file describes checks performed on this build, not a guarantee of production readiness.

| Check | Result |
| --- | --- |
| Groovy backend: `./gradlew test bootJar` | **20 tests passed**, zero failures |
| Frontend production build | Passed |
| `npm audit --audit-level=low` | **0 known findings** across the installed dependency set at test time |
| Docker Compose | Web, API, and MariaDB healthy; web bound to **127.0.0.1:9090** |
| Web HTTP check | `http://localhost:9090/` returned 200 |
| Browser journeys against Docker/MariaDB | **5 passed**, including the protected admin journey |
| Android `assembleDebug` | Passed; debug APK generated |
| Actual Android WebView smoke test | Passed on an Android 15 / API 35 emulator |

## Backend coverage

- Valid question/answer data and grammar for all four courses.
- Completing every lesson and game in every course, including all 20 German core levels and four number modules per course.
- Server-side scoring, failure handling, prerequisite locks, and independent number-module access.
- Separate course and profile progress.
- Concurrent submissions award first-pass XP only once.
- Local-day streak and activity calculations.
- Request validation and protected endpoints.
- Guided conversation XP limits.
- AI adapter request/context/correction handling through a local fake provider, and labelled fallback on failure.
- Admin authentication, learner-token rejection, real analytics/search, session revocation, invalid pagination, and sign-in throttling.

## Browser journeys

The browser suite used Chromium at desktop size and **390 × 844** mobile size, connected to the real Docker/MariaDB deployment:

1. Study, select an answer, revisit contextual teaching material, return with the answer preserved, pass a lesson, reload, chat, switch courses, search, and favourite a word.
2. Complete grammar, both challenge rounds, and unlock the next level.
3. Navigate responsive pages, check horizontal overflow, save preferences, flip flashcards, and dismiss a dialog by keyboard.
4. Verify 20 German core levels, preview the last level, open independent number modules, and pass a counting lesson.
5. Sign in to admin, load actual statistics, search users, verify empty results and mobile layout, then sign out.

A duplicate-vocabulary rendering issue discovered when numbers repeated existing words was fixed by deduplicating the wordbook and flashcards while preserving learned/favourite state.

## Android coverage

The rebuilt native app was installed on an isolated emulator and checked through its actual WebView:

- Dashboard rendering and connectivity to `http://10.0.2.2:9090`.
- Opening the lesson/study screen.
- Receiving a conversation reply from the backend.
- Displaying all four number modules.
- Registration of the native `LumaVoice` plugin.

Screenshots: [lesson](luma-android-lesson.png), [conversation](luma-android-conversation.png), [numbers](luma-android-numbers.png).

The debug APK targets the emulator host address. Physical devices need a reachable HTTPS backend and a rebuilt `VITE_API_URL`, as documented in the README.

## Limits of these checks

- No real paid AI-provider request was made. The live deployment has no provider key configured; guided mode works immediately.
- No microphone recording, pronunciation assessment, or spoken-audio quality evaluation was automated. The native plugin compiled and registered; its device-service fallbacks remain dependent on installed Android voices/recognizers.
- The Android build is a debug/development APK; release signing and store publication were not performed.
- Learners are device profiles, not verified email/password accounts. Admin authentication is separate.
- Admin screenshots can contain profile data and are excluded from Git. Local statistics include automated test profiles.
- No production-scale load test, public-host security assessment, or complete accessibility audit was claimed.
