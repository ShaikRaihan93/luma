# Review fixes

Addresses the supplied **Luma: test and code review** report for port 9090. Existing learning data was retained.

| Report issue | Resolution |
| --- | --- |
| Admin throttle sees nginx's IP | Nginx overwrites forwarded headers; Spring handles forwarding through its internal proxy. Runtime check locked one client, rejected its spoofed forwarding header, and allowed another client to sign in. API stays internal. |
| Duplicate wordbook keys | Already deduplicated by course + term, with learned state merged. Regression covers repeated German numbers, filtering and favourites. |
| Claude key unsupported | Added an explicit Anthropic Messages adapter alongside OpenAI-compatible chat. Configure provider, key, endpoint and an enabled model ID. Local provider contract tests cover both. |
| Guided coach praises mistakes; no review | Known beginner error patterns now get corrections, including “Yo es de Inglaterra”. Guided replies state their scripted/limited nature. Review conversation provides AI-estimated text grammar/clarity scores when configured, or an honest unscored limited pattern review. XP is labelled participation credit. |
| Progress tied to a browser | Optional sign-in name/password accounts link existing guest progress; another browser can sign in. Password hashes and revocable expiring sessions are stored in the database. |
| Unrestricted automatic profile creation | Preview does not create a profile. Starting practice creates it on demand. Per-client creation and registration limits bound abuse. |
| Hibernate schema updates | Flyway V1/V2 migrations and Hibernate `validate`. Existing schema explicitly baselined after backup, with profile/completion/XP totals unchanged. |
| Admin loads all learners | SQL aggregates, search, count and pagination. Profile responses load at most 25 rows; recent profiles at most eight. No admin `findAll()` or learner collection traversal. |
| Shared admin password / visible link / volatile sessions / no audit | Learner admin links removed. Bootstrap owner creates the first named administrator; individual admins can be added. Eight-hour sessions and security audit events persist in MariaDB. Learner tokens cannot authenticate as admin. |
| Nonfunctional 1–4 hints | Number keys select options; shortcuts are ignored in text fields and after answer checking. Accessible names include number and text. |
| Feedback only at the end | Check answer calls a server-side endpoint and shows correctness, correct form and explanation before advancing. It does not award XP or complete the lesson. |
| Mobile chat overlap / bubble overflow | Composer/input/bubbles constrained, long words wrap, and content has bottom-nav/safe-area padding. Browser check covers 375 × 812 and a 480-character unbroken message. |
| Tiny / low-contrast labels | Text formerly below 10px raised to 11px, key secondary/locked/mobile labels darkened, and disabled lesson rows no longer faded. Full independent accessibility audit remains future work. |
| Long source lines / monolithic App / unused imports | Formatted source, extracted Exercise, Conversation, Wordbook/Flashcards, Settings, AccountPanel and shared dialog/heading components. Removed unused imports; fixes stylesheet separated. |
| Example secrets / nginx hardening | Generic placeholders retained; actual `.env` excluded. Nginx runs as an unprivileged user on internal 8080; CSP and other headers apply to app/assets. HSTS is HTTPS-only and must be set at the TLS terminator for public deployment. |
| Lesson/activity count ambiguity | Lessons and challenges listed separately; syllabus progress explicitly counts activities. |
| Streak stops after content is complete | A valid completed practice submission records the practice day even when one-time XP is already earned. Replay does not award extra lesson/challenge XP. |

## Verification results

- 28 backend tests passed.
- 9 browser tests passed in the final combined run against Docker/MariaDB.
- Runtime proxy isolation/header-spoof checks, CSP and non-root web checks passed.
- Final Android `assembleDebug` succeeded; no fresh emulator/audio test is claimed.
- Production frontend build and staged whitespace/secret checks passed.

## Upgrade validation

Before and immediately after the existing MariaDB upgrade: **22 profiles, 31 completion records, 1,150 XP**. Automated browser checks subsequently created additional test profiles. No database volume was deleted. One-time baseline mode was disabled after the upgrade.

## Deliberate limits

- Guided mode is a small rule/script system. It cannot reliably grade arbitrary language; a configured provider is required for broader corrections and an estimated conversation score.
- No paid provider calls were made. Contract tests use local fake HTTP providers.
- Account names can look like email addresses but are not verified. Email reset, Google sign-in, automatic profile merging and transcript/favourite sync are not included. Progress/XP/preferences sync is implemented.
- Guest recovery tokens retain access to their original profile. Keep them private. Account session backups expire; keep account credentials for long-term recovery.
- Burst limits are process-local; multiple API replicas require a shared gateway limiter. Published API ports or additional proxies require an explicit trusted-proxy configuration.
- HSTS is intentionally absent on localhost HTTP. The public HTTPS terminator must provide HSTS.
- Admin audit provides security events, not a full compliance audit system; deploy retention and operational controls appropriate to real use.
- The Android artifact is a debug APK. This revision was rebuilt; the changed learning/account flows were exercised in Chromium, without a fresh microphone/audio-quality evaluation or store release.
