import { useState, useEffect } from "react";
import {
  BookOpen,
  MessageCircle,
  Gamepad2,
  Library,
  BarChart3,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Check,
  CheckCircle2,
  Lock,
  Flame,
  Zap,
  Target,
  Volume2,
  X,
  Settings,
  Sparkles,
  RotateCcw,
  Sun,
  Coffee,
  Compass,
  Clock,
  GraduationCap,
  Heart,
  Menu,
  Leaf,
  Hash,
  Users,
  Repeat,
  Utensils,
  ShoppingBag,
  Calendar,
  Home,
  Cloud,
  Briefcase,
  Train,
  Music,
  History,
  MapPin,
  CalendarClock,
  Quote,
  Flag,
} from "lucide-react";
import { api, zone, readSaved } from "./api";
import { speak } from "./voice";
import Admin from "./Admin";
import AccountPanel from "./components/AccountPanel";
import Exercise from "./components/Exercise";
import Wordbook, { Flashcards } from "./components/Wordbook";
import SettingsModal from "./components/SettingsModal";
import Conversation from "./components/Conversation";
import { PageHeading } from "./components/Shared";

const NAV = [
  ["learn", "Learn", BookOpen],
  ["numbers", "Numbers", Hash],
  ["speak", "Conversation", MessageCircle],
  ["arcade", "Play & practise", Gamepad2],
  ["words", "My wordbook", Library],
  ["progress", "My progress", BarChart3],
];
const ICONS = {
  sun: Sun,
  coffee: Coffee,
  compass: Compass,
  numbers: Hash,
  family: Users,
  routine: Repeat,
  food: Utensils,
  shopping: ShoppingBag,
  calendar: Calendar,
  home: Home,
  weather: Cloud,
  work: Briefcase,
  transport: Train,
  health: Heart,
  hobbies: Music,
  past: History,
  places: MapPin,
  plans: CalendarClock,
  opinions: Quote,
  finish: Flag,
};
const COURSE_HELLO = { es: "¡Hola", en: "Hello", de: "Hallo", nl: "Hoi" };
function Logo({ small = false }) {
  return (
    <span className={`logo ${small ? "small" : ""}`}>
      <span className="logo-symbol" aria-hidden="true">
        l<span>_</span>
      </span>
      {!small && "luma"}
    </span>
  );
}
function PhrasePoster({ course, word, audio }) {
  return (
    <div className="phrase-poster">
      <div className="poster-header">
        <span>{course.nativeName.toUpperCase()}</span>
        <span>/{course.id.toUpperCase()}</span>
      </div>
      <strong className={word.term.length > 15 ? "long-word" : ""}>
        {word.term}
        <span>.</span>
      </strong>
      <div className="poster-footer">
        <span>{word.translation}</span>
        <button
          className="poster-audio"
          onClick={() => audio(word.term)}
          aria-label={`Hear ${word.term}`}
        >
          <Volume2 size={21} />
        </button>
      </div>
    </div>
  );
}
function ProgressRing({ value, size = 76, children }) {
  const r = (size - 10) / 2,
    c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#e9eee6"
          strokeWidth="7"
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#507a42"
          strokeWidth="7"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c * Math.min(1, value)} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span>{children}</span>
    </div>
  );
}

export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1));
  useEffect(() => {
    const change = () => setRoute(location.hash.slice(1));
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  return route === "admin" ? <Admin /> : <LearningApp />;
}
function LearningApp() {
  const [catalog, setCatalog] = useState([]),
    [me, setMe] = useState(null),
    [status, setStatus] = useState({ aiConfigured: false }),
    [loading, setLoading] = useState(true),
    [bootError, setBootError] = useState(""),
    [needsReconnect, setNeedsReconnect] = useState(false);
  const [page, setPage] = useState(location.hash.slice(1) || "learn"),
    [toast, setToast] = useState(""),
    [settings, setSettings] = useState(false),
    [courseMenu, setCourseMenu] = useState(false),
    [exercise, setExercise] = useState(null),
    [flash, setFlash] = useState(false),
    [mobileMenu, setMobileMenu] = useState(false);
  const init = async () => {
    setLoading(true);
    setBootError("");
    setNeedsReconnect(false);
    try {
      const [cat, st] = await Promise.all([api("/catalog"), api("/status")]);
      setCatalog(cat.courses);
      setStatus(st);
      if (!localStorage.getItem("luma-token")) {
        const preferences = readSaved("luma-guest", {
          name: "Explorer",
          course: "es",
          dailyGoal: 50,
          zone: zone(),
        });
        const c =
          cat.courses.find((c) => c.id === preferences.course) ||
          cat.courses[0];
        setMe({
          ...preferences,
          course: c.id,
          xp: 0,
          todayXp: 0,
          streak: 0,
          week: [],
          completed: {},
          wordsLearned: 0,
          next: c.units[0].lessons[0].id,
        });
        return;
      }
      setMe(await api("/me"));
    } catch (e) {
      setBootError(e.message);
      setNeedsReconnect(e.status === 401);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    init();
    const handler = () => setPage(location.hash.slice(1) || "learn");
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(""), 5000);
      return () => clearTimeout(t);
    }
  }, [toast]);
  const navigate = (id) => {
    location.hash = id;
    setPage(id);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const course = catalog.find((c) => c.id === me?.course);
  const notify = (message) => setToast(message);
  const audio = (text) =>
    speak(text, course.locale).catch((e) => notify(e.message));
  const update = async (changes) => {
    if (!localStorage.getItem("luma-token")) {
      const updated = { ...me, ...changes };
      const c = catalog.find((c) => c.id === updated.course);
      updated.next = c.units[0].lessons[0].id;
      localStorage.setItem("luma-guest", JSON.stringify(updated));
      setMe(updated);
      return updated;
    }
    const updated = await api("/me", {
      method: "PATCH",
      body: {
        name: me.name,
        course: me.course,
        dailyGoal: me.dailyGoal,
        zone: me.zone,
        ...changes,
      },
    });
    setMe(updated);
    return updated;
  };
  const changeCourse = async (id) => {
    setCourseMenu(false);
    if (id === me.course) return;
    try {
      await update({ course: id });
      navigate("learn");
      notify("Course changed. Your progress in other languages is saved.");
    } catch (e) {
      notify(e.message);
    }
  };
  const start = (id, game = false) => {
    setExercise({ id, game, course: me.course });
  };
  if (loading)
    return (
      <main className="boot">
        <Logo />
        <div className="loader" />
        <h2>Your next conversation starts here.</h2>
        <p>Getting your learning space ready…</p>
      </main>
    );
  if (bootError || !course)
    return (
      <main className="boot">
        <Logo />
        <h1>Let’s get connected.</h1>
        <p>{bootError || "Your course could not be loaded."}</p>
        <button className="btn primary" onClick={init}>
          <RotateCcw size={17} />
          Try again
        </button>
        {needsReconnect && (
          <button
            className="btn ghost"
            onClick={() => {
              if (
                confirm(
                  "Create a new device profile? Your existing profile will remain on the server, but you will need its recovery key to access it.",
                )
              ) {
                localStorage.removeItem("luma-token");
                init();
              }
            }}
          >
            Create a new profile
          </button>
        )}
        {needsReconnect && <AccountPanel />}
        <small>
          Start the backend on port 8080, or run Docker Compose. See the project
          README.
        </small>
      </main>
    );
  const units = course.units,
    flat = units.flatMap((u) => u.lessons),
    sequence = units.flatMap((u) => [
      ...u.lessons.map((l) => l.id),
      u.id + "-game",
    ]);
  const isUnlocked = (id) => {
    if (id in me.completed) return true;
    if (id.startsWith("num-")) {
      const u = units.find(
        (u) => u.lessons.some((l) => l.id === id) || u.id + "-game" === id,
      );
      if (!u) return false;
      const local = [...u.lessons.map((l) => l.id), u.id + "-game"];
      const next = local.findIndex((x) => !(x in me.completed));
      return next === -1 || local.indexOf(id) <= next;
    }
    return (
      sequence.indexOf(id) <= sequence.indexOf(me.next) ||
      me.next === "complete"
    );
  };
  const nextLesson = flat.find((l) => l.id === me.next),
    nextUnit = units.find((u) => u.id + "-game" === me.next);
  const resume = () => {
    if (nextUnit) start(nextUnit.id, true);
    else if (nextLesson) start(nextLesson.id);
    else navigate("arcade");
  };
  const coreUnits = units.filter((u) => !u.id.startsWith("num-")),
    numberUnits = units.filter((u) => u.id.startsWith("num-"));
  const currentIndex = Math.max(
    0,
    units.findIndex(
      (u) =>
        u.lessons.some((l) => l.id === me.next) || u.id + "-game" === me.next,
    ),
  );
  const currentUnit = units[currentIndex],
    wordCount = new Set(flat.flatMap((l) => l.words).map((w) => w.term)).size;
  const learned = flat
    .filter((l) => l.id in me.completed)
    .flatMap((l) => l.words);
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "is-open" : ""}`}>
        <div className="brand">
          <Logo />
          <span className="brand-tag">LANGUAGE STUDIO</span>
        </div>
        <div className="sidebar-label">WORKSPACE</div>
        <nav>
          {NAV.map(([id, label, Icon]) => (
            <button
              key={id}
              className={`nav-item ${page === id ? "active" : ""}`}
              onClick={() => navigate(id)}
            >
              <Icon size={21} />
              <span>{label}</span>
              {page === id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-course">
            <span className="eyebrow">CURRENT COURSE</span>
            <strong>{course.name}</strong>
            <span>
              {coreUnits.length} levels · {numberUnits.length} number modules
            </span>
            <div className="progress-track">
              <span
                style={{
                  width: `${(Object.keys(me.completed).length / sequence.length) * 100}%`,
                }}
              />
            </div>
            <small>
              {Object.keys(me.completed).length} of {sequence.length} activities
              complete
            </small>
          </div>
          <button className="profile" onClick={() => setSettings(true)}>
            <span className="avatar">{me.name.slice(0, 1).toUpperCase()}</span>
            <span>
              <strong>{me.name}</strong>
              <small>Your learning profile</small>
            </span>
            <Settings size={17} />
          </button>
        </div>
      </aside>
      {mobileMenu && (
        <button
          className="mobile-shade"
          aria-label="Close navigation"
          onClick={() => setMobileMenu(false)}
        />
      )}
      <div className="workspace">
        <header className="topbar">
          <button
            className="icon-btn mobile-toggle"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <span className="breadcrumb">
            Workspace <ChevronRight size={14} />
            <strong>{NAV.find((n) => n[0] === page)?.[1] || "Learn"}</strong>
          </span>
          <div className="top-actions">
            <div className="course-switch">
              <button
                className="language-button"
                onClick={() => setCourseMenu(!courseMenu)}
                aria-expanded={courseMenu}
              >
                <span className="flag">{course.flag}</span>
                <strong>{course.name}</strong>
                <ChevronDown size={15} />
              </button>
              {courseMenu && (
                <>
                  <button
                    className="popover-dismiss"
                    aria-label="Close language picker"
                    onClick={() => setCourseMenu(false)}
                  />
                  <div className="course-popover">
                    <span className="eyebrow">CHOOSE YOUR LANGUAGE</span>
                    {catalog.map((c) => (
                      <button key={c.id} onClick={() => changeCourse(c.id)}>
                        <span className="flag">{c.flag}</span>
                        <span>
                          <strong>{c.name}</strong>
                          <small>
                            {c.nativeName} · {c.units.length} levels
                          </small>
                        </span>
                        {c.id === course.id && <Check size={17} />}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            <span className="top-stat streak">
              <Flame size={19} />
              <strong>{me.streak}</strong>
              <span>day{me.streak !== 1 ? "s" : ""}</span>
            </span>
            <span className="top-stat xp">
              <Zap size={18} />
              <strong>{me.xp}</strong>
              <span>XP</span>
            </span>
            <button
              className="avatar top-avatar"
              aria-label="Edit your learning profile"
              onClick={() => setSettings(true)}
            >
              {me.name.slice(0, 1).toUpperCase()}
            </button>
          </div>
        </header>
        <main className="page" key={page}>
          {page === "learn" && (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    YOUR COURSE / {course.nativeName.toUpperCase()}
                  </span>
                  <h1>{course.name}, in practice.</h1>
                  <p>
                    Learn the words. Understand the grammar. Use them in a
                    conversation.
                  </p>
                </div>
                <span className="welcome-name">Welcome back, {me.name}.</span>
              </div>
              <div className="dashboard-grid">
                <div className="main-column">
                  <section className="hero">
                    <div className="hero-copy">
                      <span className="eyebrow">
                        {currentUnit.id.startsWith("num-")
                          ? "NUMBER MODULE"
                          : "LEVEL"}{" "}
                        {String(
                          currentUnit.id.startsWith("num-")
                            ? numberUnits.findIndex(
                                (u) => u.id === currentUnit.id,
                              ) + 1
                            : currentIndex + 1,
                        ).padStart(2, "0")}{" "}
                        /{" "}
                        {String(
                          currentUnit.id.startsWith("num-")
                            ? numberUnits.length
                            : coreUnits.length,
                        ).padStart(2, "0")}
                      </span>
                      <h2>
                        {currentUnit.title}
                        <span>.</span>
                      </h2>
                      <p>{currentUnit.subtitle}</p>
                      <div className="course-facts">
                        <span>
                          <strong>{flat.length}</strong> lessons
                        </span>
                        <span>
                          <strong>{wordCount}</strong>words & phrases
                        </span>
                        <span>
                          <strong>{units.length}</strong>challenges
                        </span>
                      </div>
                      <button className="btn primary" onClick={resume}>
                        {me.next === "complete"
                          ? "Keep practising"
                          : "Continue learning"}
                        <ArrowRight size={18} />
                      </button>
                      <span className="hero-caption">
                        {nextLesson
                          ? `Next: ${nextLesson.title}`
                          : nextUnit
                            ? "Next: level assessment"
                            : "Course complete. Review any level below."}
                      </span>
                    </div>
                    <PhrasePoster
                      course={course}
                      word={currentUnit.lessons[0].words[0]}
                      audio={audio}
                    />
                  </section>
                  <button
                    className="numbers-entry"
                    onClick={() => navigate("numbers")}
                  >
                    <Hash size={22} />
                    <span>
                      <strong>Numbers, without the guesswork.</strong>
                      <small>
                        Counting, money, dates, and time · 4 modules
                      </small>
                    </span>
                    <ArrowUpRight size={20} />
                  </button>
                  <div className="section-heading">
                    <div>
                      <h2>
                        Course syllabus{" "}
                        <span className="subtle-tag">
                          {coreUnits.length} CORE LEVELS
                        </span>
                      </h2>
                      <p>
                        Every level includes vocabulary, grammar, and a two-part
                        assessment.
                      </p>
                    </div>
                    <span className="path-count">
                      {Object.keys(me.completed).length} / {sequence.length}{" "}
                      activities complete
                    </span>
                  </div>
                  <LearningPath
                    key={course.id}
                    course={{ ...course, units: coreUnits }}
                    me={me}
                    start={start}
                    isUnlocked={isUnlocked}
                  />
                  <section className="conversation-banner">
                    <span className="round-icon">
                      <MessageCircle size={25} />
                    </span>
                    <div>
                      <span className="eyebrow">PUT IT INTO WORDS</span>
                      <h3>Make it a conversation.</h3>
                      <p>
                        Try introductions, café orders, directions, or grammar
                        practice.
                      </p>
                    </div>
                    <button
                      className="btn outline"
                      onClick={() => navigate("speak")}
                    >
                      Open practice
                      <ArrowUpRight size={17} />
                    </button>
                  </section>
                </div>
                <aside className="right-column">
                  <DailyGoal me={me} edit={() => setSettings(true)} />
                  <section className="side-card course-snapshot">
                    <div className="card-title">
                      <h3>Course overview</h3>
                      <span className="eyebrow">{course.id.toUpperCase()}</span>
                    </div>
                    <div>
                      <strong>
                        {flat.filter((l) => l.id in me.completed).length}
                        <span> / {flat.length}</span>
                      </strong>
                      <p>lessons completed</p>
                    </div>
                    <div>
                      <strong>
                        {me.wordsLearned}
                        <span> / {wordCount}</span>
                      </strong>
                      <p>words studied</p>
                    </div>
                    <div className="snapshot-foot">
                      <span>
                        {Math.round(
                          (Object.keys(me.completed).length / sequence.length) *
                            100,
                        )}
                        % complete
                      </span>
                      <div className="progress-track">
                        <span
                          style={{
                            width: `${(Object.keys(me.completed).length / sequence.length) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  </section>
                  <section className="speak-card">
                    <span className="eyebrow">CONVERSATION PRACTICE</span>
                    <MessageCircle size={35} strokeWidth={1.4} />
                    <h3>
                      You’ve learned it.
                      <br />
                      Now say it.
                    </h3>
                    <p>
                      Practise a real situation with a coach, at your own pace.
                    </p>
                    <button
                      className="btn outline"
                      onClick={() => navigate("speak")}
                    >
                      Start a conversation
                      <ArrowUpRight size={17} />
                    </button>
                    <span className="mode-note">
                      <span className="tiny-dot" />
                      {status.aiConfigured
                        ? "AI coach connected"
                        : "Guided practice available"}
                    </span>
                  </section>
                  <section className="tip-card">
                    <GraduationCap size={20} />
                    <div>
                      <span className="eyebrow">GRAMMAR IN THIS LEVEL</span>
                      <p>
                        {
                          currentUnit.lessons.find((l) => l.grammar.title)
                            ?.grammar.title
                        }
                      </p>
                    </div>
                  </section>
                </aside>
              </div>
            </>
          )}
          {page === "numbers" && (
            <>
              <PageHeading
                eyebrow="COUNTING / PRICES / DATES / TIMES"
                title="Make numbers make sense."
                description="Four independent modules. Start with the numbers you need today."
              />
              <Numbers
                course={course}
                me={me}
                start={start}
                isUnlocked={isUnlocked}
              />
            </>
          )}
          {page === "speak" && (
            <Conversation
              key={course.id}
              course={course}
              status={status}
              setMe={setMe}
              notify={notify}
              audio={audio}
            />
          )}
          {page === "arcade" && (
            <>
              <PageHeading
                eyebrow="LEVEL ASSESSMENTS"
                title="Test what you know."
                description="Match, remember, and make those new phrases stick."
              />
              <div className="arcade-intro">
                <span className="arcade-symbol">✳</span>
                <div>
                  <h2>Two rounds. One level assessment.</h2>
                  <p>
                    Finish each level’s lessons to unlock its two-part
                    challenge.
                    <br />
                    Score 70% or more to open your next chapter.
                  </p>
                </div>
                <Gamepad2 size={70} strokeWidth={1} />
              </div>
              <div className="game-grid">
                {units.map((u, i) => {
                  const unlocked = isUnlocked(u.id + "-game"),
                    done = u.id + "-game" in me.completed;
                  return (
                    <article className={`arcade-card ${u.color}`} key={u.id}>
                      <div className="arcade-card-top">
                        <span className="eyebrow">
                          LEVEL {String(i + 1).padStart(2, "0")}
                        </span>
                        {done ? (
                          <CheckCircle2 size={21} />
                        ) : !unlocked ? (
                          <Lock size={20} />
                        ) : (
                          <Sparkles size={21} />
                        )}
                      </div>
                      <div className="game-card-art">
                        <Gamepad2 size={74} strokeWidth={1.3} />
                        <span>✦</span>
                      </div>
                      <h2>{u.title}</h2>
                      <p>Word matching and phrase recall.</p>
                      <div className="game-details">
                        <span>
                          <Clock size={14} />
                          3–5 min
                        </span>
                        <span>
                          <Zap size={14} />
                          60 XP
                        </span>
                      </div>
                      <button
                        className={`btn ${unlocked ? "primary" : "outline"}`}
                        disabled={!unlocked}
                        onClick={() => start(u.id, true)}
                      >
                        {done
                          ? "Play again"
                          : unlocked
                            ? "Let’s play"
                            : "Complete the lessons"}
                        {unlocked && <ArrowRight size={16} />}
                      </button>
                      {done && (
                        <small className="best-score">
                          Your best: {me.completed[u.id + "-game"]}%
                        </small>
                      )}
                    </article>
                  );
                })}
              </div>
              <section className="flash-banner">
                <Library size={32} />
                <div>
                  <h3>Review with flashcards</h3>
                  <p>Flip through your words, at your own pace.</p>
                </div>
                <button className="btn outline" onClick={() => setFlash(true)}>
                  Open flashcards
                  <ArrowRight size={17} />
                </button>
              </section>
            </>
          )}
          {page === "words" && (
            <Wordbook
              course={course}
              me={me}
              audio={audio}
              flash={() => setFlash(true)}
            />
          )}
          {page === "progress" && (
            <>
              <PageHeading
                eyebrow="YOUR LEARNING RECORD"
                title="Your progress."
                description="Completed lessons, vocabulary, and practice history."
              />
              <div className="stat-grid">
                {[
                  [Zap, me.xp, "Total XP", "mint"],
                  [Flame, me.streak, "Day streak", "peach"],
                  [
                    BookOpen,
                    Object.keys(me.completed).filter(
                      (id) => !id.endsWith("-game"),
                    ).length,
                    "Lessons completed",
                    "lavender",
                  ],
                  [Library, me.wordsLearned, "Words explored", "butter"],
                ].map(([Icon, n, label, color]) => (
                  <section className="stat-card" key={label}>
                    <span className={`stat-icon ${color}`}>
                      <Icon size={24} />
                    </span>
                    <strong>{n}</strong>
                    <span>{label}</span>
                  </section>
                ))}
              </div>
              <div className="progress-columns">
                <section className="side-card big-chart">
                  <div className="card-title">
                    <h2>Practice this week</h2>
                    <span className="eyebrow">XP EARNED</span>
                  </div>
                  <WeeklyChart me={me} />
                </section>
                <DailyGoal me={me} edit={() => setSettings(true)} />
              </div>
              <div className="section-heading">
                <div>
                  <h2>Your chapters in {course.name}</h2>
                  <p>Track completed activities in each level.</p>
                </div>
              </div>
              <div className="milestone-list">
                {units.map((u, i) => {
                  const total = u.lessons.length + 1,
                    done = [
                      ...u.lessons.map((l) => l.id),
                      u.id + "-game",
                    ].filter((id) => id in me.completed).length;
                  const Icon = ICONS[u.icon];
                  return (
                    <section className="milestone" key={u.id}>
                      <span className={`unit-icon ${u.color}`}>
                        <Icon size={24} />
                      </span>
                      <div>
                        <h3>{u.title}</h3>
                        <p>
                          {done} of {total} activities completed
                        </p>
                        <div className="progress-track">
                          <span style={{ width: `${(done / total) * 100}%` }} />
                        </div>
                      </div>
                      <span>{Math.round((done / total) * 100)}%</span>
                    </section>
                  );
                })}
              </div>
              <p className="progress-note">
                <Leaf size={17} />
                XP and streaks combine all your languages. Chapter progress
                belongs to the selected course.
              </p>
            </>
          )}
          {!NAV.some((n) => n[0] === page) && (
            <div className="empty-state">
              <Compass size={40} />
              <h2>Page not found.</h2>
              <button className="btn primary" onClick={() => navigate("learn")}>
                Back to learning
              </button>
            </div>
          )}
          <footer className="page-footer">
            <span>
              <Logo small />
              Language practice. Your pace.
            </span>
            <span>LUMA / LANGUAGE STUDIO</span>
          </footer>
        </main>
      </div>
      <nav className="mobile-nav">
        {NAV.map(([id, label, Icon]) => (
          <button
            key={id}
            className={page === id ? "active" : ""}
            onClick={() => navigate(id)}
            aria-label={label}
          >
            <Icon size={20} />
            <span>
              {id === "numbers"
                ? "Numbers"
                : id === "speak"
                  ? "Talk"
                  : id === "arcade"
                    ? "Play"
                    : id === "words"
                      ? "Words"
                      : id === "progress"
                        ? "Progress"
                        : "Learn"}
            </span>
          </button>
        ))}
      </nav>
      {toast && (
        <div className="toast" role="status">
          <Sparkles size={18} />
          <span>{toast}</span>
          <button
            onClick={() => setToast("")}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}
      {settings && (
        <SettingsModal
          me={me}
          catalog={catalog}
          onClose={() => setSettings(false)}
          update={update}
          notify={notify}
        />
      )}
      {exercise && (
        <Exercise
          key={`${exercise.course}-${exercise.id}-${exercise.game}`}
          {...exercise}
          course={course}
          onClose={() => setExercise(null)}
          onResult={(result) => {
            setMe(result.dashboard);
            if (result.xpEarned)
              notify(`+${result.xpEarned} XP. Progress saved.`);
          }}
          audio={audio}
        />
      )}
      {flash && (
        <Flashcards
          words={learned.length ? learned : flat.flatMap((l) => l.words)}
          course={course}
          audio={audio}
          onClose={() => setFlash(false)}
        />
      )}
    </div>
  );
}
function Numbers({ course, me, start, isUnlocked }) {
  const modules = course.units.filter((u) => u.id.startsWith("num-"));
  return (
    <div className="number-modules">
      {modules.map((u, i) => {
        const local = [...u.lessons.map((l) => l.id), u.id + "-game"],
          next = local.find((id) => !(id in me.completed)),
          done = !next;
        const Icon = ICONS[u.icon] || Hash;
        return (
          <section className="number-module" key={u.id}>
            <div className="number-module-header">
              <span className="number-module-index">0{i + 1}</span>
              <Icon size={25} />
            </div>
            <h2>{u.title}</h2>
            <p>{u.subtitle}</p>
            <div className="number-module-lessons">
              {u.lessons.map((l) => (
                <button
                  key={l.id}
                  disabled={!isUnlocked(l.id)}
                  onClick={() => start(l.id)}
                >
                  <span>
                    {l.id in me.completed ? (
                      <CheckCircle2 size={17} />
                    ) : l.grammar.title ? (
                      <GraduationCap size={17} />
                    ) : (
                      BookOpen && <BookOpen size={17} />
                    )}
                  </span>
                  <span>{l.title}</span>
                  {!isUnlocked(l.id) ? (
                    <Lock size={14} />
                  ) : (
                    <ArrowUpRight size={15} />
                  )}
                </button>
              ))}
            </div>
            <button
              className="btn primary full"
              onClick={() =>
                next?.endsWith("-game")
                  ? start(u.id, true)
                  : start(next || u.lessons[0].id)
              }
            >
              {done
                ? "Review module"
                : next === u.lessons[0].id
                  ? "Start module"
                  : next?.endsWith("-game")
                    ? "Take the challenge"
                    : "Continue module"}
              <ArrowRight size={17} />
            </button>
            <span className="number-module-progress">
              {local.filter((id) => id in me.completed).length} of{" "}
              {local.length} activities complete
            </span>
          </section>
        );
      })}
    </div>
  );
}
function LearningPath({ course, me, start, isUnlocked }) {
  const current =
    course.units.find(
      (u) =>
        u.lessons.some((l) => l.id === me.next) || u.id + "-game" === me.next,
    ) || course.units[0];
  const [expanded, setExpanded] = useState(current.id);
  useEffect(() => setExpanded(current.id), [current.id]);
  return (
    <div className="learning-path">
      {course.units.map((u, ui) => {
        const Icon = ICONS[u.icon] || BookOpen,
          unlocked = isUnlocked(u.lessons[0].id),
          done = u.id + "-game" in me.completed,
          open = expanded === u.id;
        const completed = u.lessons.filter((l) => l.id in me.completed).length,
          grammar = u.lessons.find((l) => l.grammar.title);
        return (
          <section
            className={`unit-card ${open ? "is-expanded" : ""} ${!unlocked ? "unit-locked" : ""}`}
            key={u.id}
            data-level={ui + 1}
          >
            <button
              className="unit-header"
              onClick={() => setExpanded(open ? null : u.id)}
              aria-expanded={open}
              aria-label={`Level ${ui + 1}: ${u.title}`}
            >
              <span className={`unit-icon ${u.color}`}>
                <Icon size={22} />
              </span>
              <span className="unit-heading-copy">
                <span className="eyebrow">
                  LEVEL {String(ui + 1).padStart(2, "0")}
                  <span className="unit-status">
                    {done
                      ? "COMPLETE"
                      : current.id === u.id
                        ? "CURRENT"
                        : unlocked
                          ? "AVAILABLE"
                          : "LOCKED"}
                  </span>
                </span>
                <strong className="unit-title">{u.title}</strong>
                {open && <span className="unit-description">{u.subtitle}</span>}
              </span>
              {done ? (
                <CheckCircle2 size={20} />
              ) : (
                <ChevronDown className={open ? "chevron-open" : ""} size={18} />
              )}
            </button>
            {!open && (
              <div className="unit-preview">
                <span>{grammar?.title}</span>
                <span>{completed}/3 lessons</span>
              </div>
            )}
            {open && (
              <div className="lesson-list">
                {u.lessons.map((l, li) => {
                  const completed = l.id in me.completed,
                    active = me.next === l.id,
                    locked = !isUnlocked(l.id);
                  return (
                    <button
                      key={l.id}
                      className={`lesson-row ${active ? "current" : ""}`}
                      disabled={locked}
                      onClick={() => start(l.id)}
                    >
                      <span
                        className={`lesson-number ${completed ? "done" : ""}`}
                      >
                        {completed ? (
                          <Check size={18} />
                        ) : locked ? (
                          <Lock size={15} />
                        ) : l.grammar.title ? (
                          <GraduationCap size={18} />
                        ) : (
                          String(li + 1).padStart(2, "0")
                        )}
                      </span>
                      <span className="lesson-info">
                        <strong>{l.title}</strong>
                        <small>
                          {l.grammar.title
                            ? "Grammar"
                            : "Vocabulary & listening"}
                          <span>·</span>
                          {l.questionCount} questions
                        </small>
                      </span>
                      {active ? (
                        <span className="lesson-start">
                          Start
                          <ArrowRight size={16} />
                        </span>
                      ) : completed ? (
                        <span className="lesson-score">
                          {me.completed[l.id]}%<RotateCcw size={14} />
                        </span>
                      ) : (
                        <ChevronRight size={17} />
                      )}
                    </button>
                  );
                })}
                <button
                  className={`level-game ${me.next === u.id + "-game" ? "game-ready" : ""}`}
                  disabled={!isUnlocked(u.id + "-game")}
                  onClick={() => start(u.id, true)}
                >
                  <span className="game-icon">
                    <Gamepad2 size={22} />
                  </span>
                  <span>
                    <strong>Level assessment</strong>
                    <small>Word match + phrase recall · 70% to pass</small>
                  </span>
                  {done ? (
                    <CheckCircle2 size={20} />
                  ) : isUnlocked(u.id + "-game") ? (
                    <ArrowRight size={20} />
                  ) : (
                    <Lock size={17} />
                  )}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
function DailyGoal({ me, edit }) {
  const p = Math.min(100, Math.round((me.todayXp / me.dailyGoal) * 100));
  return (
    <section className="side-card goal-card">
      <div className="card-title">
        <h3>Daily practice goal</h3>
        <button className="text-button" onClick={edit}>
          Edit
        </button>
      </div>
      <div className="goal-content">
        <ProgressRing value={p / 100}>
          <Target size={26} />
        </ProgressRing>
        <div>
          <strong>
            {me.todayXp}
            <span> / {me.dailyGoal} XP</span>
          </strong>
          <p>
            {p >= 100
              ? "Daily goal reached."
              : "Earn XP by completing activities."}
          </p>
        </div>
      </div>
      <div className="goal-foot">
        <span>
          {p >= 100 ? <CheckCircle2 size={15} /> : <Leaf size={15} />}{" "}
          {p >= 100 ? "Today’s goal complete" : "Today’s target"}
        </span>
        <strong>{p}%</strong>
      </div>
    </section>
  );
}
function WeeklyChart({ me }) {
  const max = Math.max(me.dailyGoal, ...me.week.map((d) => d.xp));
  return (
    <div className="weekly-chart">
      {me.week.map((d, i) => (
        <div className={`day-col ${i === 6 ? "today" : ""}`} key={d.date}>
          <span className="day-xp">{d.xp || ""}</span>
          <div className="bar-space">
            <div
              className={`week-bar ${d.xp ? "has-xp" : ""}`}
              style={{ height: `${Math.max(5, (d.xp / max) * 100)}%` }}
              title={`${d.date}: ${d.xp} XP`}
            >
              {d.xp >= me.dailyGoal && <Check size={11} />}
            </div>
          </div>
          <span>
            {new Date(d.date + "T12:00:00").toLocaleDateString("en", {
              weekday: "narrow",
            })}
          </span>
          {i === 6 && <i />}
        </div>
      ))}
    </div>
  );
}
