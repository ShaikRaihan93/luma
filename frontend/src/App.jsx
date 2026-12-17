import React, { useState, useEffect, useRef, useMemo } from "react";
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
  Mic,
  Send,
  X,
  Settings,
  Sparkles,
  RotateCcw,
  Search,
  Star,
  Globe2,
  Sun,
  Coffee,
  Compass,
  Headphones,
  Clock,
  Play,
  GraduationCap,
  Heart,
  Download,
  Menu,
  Leaf,
  Lightbulb,
  Trophy,
  HelpCircle,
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
import { api, zone, shuffle, readSaved } from "./api";
import { speak, listen } from "./voice";
import Admin from "./Admin";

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
const SCENARIOS = [
  {
    id: "introductions",
    title: "A new friend",
    description: "Say hello. Find your words.",
    icon: Sun,
    color: "mint",
  },
  {
    id: "cafe",
    title: "The corner café",
    description: "A coffee and a conversation.",
    icon: Coffee,
    color: "peach",
  },
  {
    id: "directions",
    title: "Around town",
    description: "Ask around. Find your way.",
    icon: Compass,
    color: "lavender",
  },
  {
    id: "grammar",
    title: "Grammar workshop",
    description: "Turn a rule into a real sentence.",
    icon: GraduationCap,
    color: "butter",
  },
];
const GREETINGS = {
  es: [
    "¡Hola! Me llamo Luma. ¿Cómo te llamas?",
    "¡Hola! ¿Qué quieres beber?",
    "¡Hola! ¿Adónde quieres ir?",
    "Completa: Yo ___ estudiante.",
  ],
  en: [
    "Hello! I’m Luma. What’s your name?",
    "Hello! What would you like to drink?",
    "Hi! Where would you like to go?",
    "Complete: I ___ happy.",
  ],
  de: [
    "Hallo! Ich heiße Luma. Wie heißt du?",
    "Hallo! Was möchten Sie trinken?",
    "Hallo! Wohin möchten Sie gehen?",
    "Ergänze: Ich ___ hier.",
  ],
  nl: [
    "Hoi! Ik heet Luma. Hoe heet jij?",
    "Hallo! Wat wil je drinken?",
    "Hallo! Waar wil je naartoe?",
    "Vul in: Ik ___ hier.",
  ],
};
const INITIAL_SUGGESTIONS = {
  es: [
    "Me llamo Alex.",
    "Un café, por favor.",
    "A la estación.",
    "Yo soy estudiante.",
  ],
  en: [
    "My name is Alex.",
    "A coffee, please.",
    "To the station.",
    "I am happy.",
  ],
  de: [
    "Ich heiße Alex.",
    "Einen Kaffee, bitte.",
    "Zum Bahnhof.",
    "Ich bin hier.",
  ],
  nl: [
    "Ik heet Alex.",
    "Een koffie, alsjeblieft.",
    "Naar het station.",
    "Ik ben hier.",
  ],
};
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
function Dialog({ children, onClose, label, wide = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const key = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
      if (e.key === "Tab") {
        const els = ref.current?.querySelectorAll(
          'button:not([disabled]),input,select,textarea,[tabindex="0"]',
        );
        if (!els?.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = old;
      prev?.focus();
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`modal ${wide ? "wide" : ""}`}
      >
        <button
          className="icon-btn close"
          onClick={onClose}
          aria-label="Close dialog"
        >
          <X size={22} />
        </button>
        {children}
      </section>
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
        const data = await api("/session", {
          method: "POST",
          body: { name: "Explorer", course: "es", zone: zone() },
        });
        localStorage.setItem("luma-token", data.token);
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
          <a className="admin-shortcut" href="#admin">
            <Settings size={15} />
            Administration
            <ArrowUpRight size={13} />
          </a>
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
                          <strong>{flat.length}</strong>lessons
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
                      complete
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
function PageHeading({ eyebrow, title, description }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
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

function SettingsModal({ me, catalog, onClose, update, notify }) {
  const [name, setName] = useState(me.name),
    [course, setCourse] = useState(me.course),
    [goal, setGoal] = useState(me.dailyGoal),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [recovery, setRecovery] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await update({ name: name.trim(), course, dailyGoal: Number(goal) });
      notify("Preferences saved.");
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const backup = () => {
    const blob = new Blob(
        [
          JSON.stringify(
            {
              app: "Luma",
              version: 1,
              recoveryKey: localStorage.getItem("luma-token"),
              server: location.origin,
              profile: me,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "luma-private-profile-backup.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify(
      "Keep this backup private. Its recovery key gives access to your profile.",
    );
  };
  const restore = async () => {
    if (!recovery.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(
        `${(import.meta.env.VITE_API_URL || "").replace(/\/$/, "")}/api/me`,
        { headers: { Authorization: `Bearer ${recovery.trim()}` } },
      );
      if (!res.ok)
        throw new Error("That recovery key was not found on this server.");
      localStorage.setItem("luma-token", recovery.trim());
      location.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog onClose={onClose} label="Your learning profile">
      <span className="eyebrow">PROFILE & PREFERENCES</span>
      <h2>Make it your routine.</h2>
      <p className="muted">Choose your course and a daily practice target.</p>
      <form className="settings-form" onSubmit={save}>
        <label>
          Your name
          <input
            required
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          I’m learning
          <select value={course} onChange={(e) => setCourse(e.target.value)}>
            {catalog.map((c) => (
              <option value={c.id} key={c.id}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>Daily goal</legend>
          <div className="goal-options">
            {[30, 50, 100].map((n) => (
              <button
                key={n}
                type="button"
                className={Number(goal) === n ? "selected" : ""}
                onClick={() => setGoal(n)}
              >
                <strong>{n} XP</strong>
                <span>
                  {n === 30 ? "Light" : n === 50 ? "Regular" : "Intensive"}
                </span>
              </button>
            ))}
          </div>
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary full" disabled={busy || !name.trim()}>
          {busy ? "Saving…" : "Save my preferences"}
          <Check size={17} />
        </button>
      </form>
      <div className="profile-backup">
        <a href="#admin" className="text-button" onClick={onClose}>
          Open administration
          <ArrowUpRight size={13} />
        </a>
        <p>
          <Lock size={14} />
          This device uses a private learning profile, without a password. Back
          it up to recover it in another browser connected to the same server.
        </p>
        <button className="text-button" onClick={backup}>
          <Download size={15} />
          Download private backup
        </button>
        <details>
          <summary>Restore using a recovery key</summary>
          <label>
            Recovery key
            <input
              type="password"
              value={recovery}
              onChange={(e) => setRecovery(e.target.value)}
              autoComplete="off"
            />
          </label>
          <button
            className="btn outline"
            disabled={busy || !recovery.trim()}
            onClick={restore}
          >
            Restore profile
          </button>
        </details>
      </div>
    </Dialog>
  );
}

function Wordbook({ course, me, audio, flash }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [saved, setSaved] = useState(() => readSaved("luma-saved-words", []));
  const collected = course.units.flatMap((u) =>
    u.lessons.flatMap((l) =>
      l.words.map((w) => ({
        ...w,
        unit: u.title,
        learned: l.id in me.completed,
        key: `${course.id}:${w.term}`,
      })),
    ),
  );
  const uniqueWords = new Map();
  for (const word of collected) {
    const previous = uniqueWords.get(word.key);
    if (previous) previous.learned = previous.learned || word.learned;
    else uniqueWords.set(word.key, { ...word });
  }
  const words = [...uniqueWords.values()];
  const filtered = words.filter(
    (w) =>
      (filter === "all" ||
        (filter === "learned" && w.learned) ||
        (filter === "saved" && saved.includes(w.key))) &&
      `${w.term} ${w.translation}`.toLowerCase().includes(query.toLowerCase()),
  );
  const toggle = (w) => {
    const n = saved.includes(w.key)
      ? saved.filter((k) => k !== w.key)
      : [...saved, w.key];
    setSaved(n);
    localStorage.setItem("luma-saved-words", JSON.stringify(n));
  };
  return (
    <>
      <PageHeading
        eyebrow="VOCABULARY"
        title="Your wordbook."
        description="Search your course vocabulary, save words, or review with flashcards."
      />
      <div className="wordbook-toolbar">
        <div className="filter-tabs">
          {[
            ["all", "All words"],
            ["learned", "Explored"],
            ["saved", "Favourites"],
          ].map(([id, label]) => (
            <button
              className={filter === id ? "active" : ""}
              onClick={() => setFilter(id)}
              key={id}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="btn outline" onClick={flash}>
          <Library size={17} />
          Flashcards
        </button>
      </div>
      <label className="search-box">
        <Search size={19} />
        <input
          placeholder="Find a word or its meaning…"
          aria-label="Search your wordbook"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <span>{filtered.length} words</span>
      </label>
      <div className="word-grid">
        {filtered.map((w) => (
          <article className="word-card" key={w.key}>
            <div>
              <span className="eyebrow">{w.unit}</span>
              <button
                className={`icon-btn favourite ${saved.includes(w.key) ? "saved" : ""}`}
                onClick={() => toggle(w)}
                aria-label={`${saved.includes(w.key) ? "Unsave" : "Save"} ${w.term}`}
              >
                <Star
                  size={18}
                  fill={saved.includes(w.key) ? "currentColor" : "none"}
                />
              </button>
            </div>
            <h3>{w.term}</h3>
            <p>{w.translation}</p>
            {w.pronunciation && (
              <span className="pronunciation">{w.pronunciation}</span>
            )}
            <div className="word-card-foot">
              <span>
                {w.learned ? (
                  <>
                    <Check size={13} />
                    Explored
                  </>
                ) : (
                  "A word to discover"
                )}
              </span>
              <button
                className="icon-btn"
                onClick={() => audio(w.term)}
                aria-label={`Listen to ${w.term}`}
              >
                <Volume2 size={19} />
              </button>
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <div className="empty-state">
          <Library size={40} />
          <h2>
            {filter === "learned"
              ? "Your first words are waiting."
              : "No words found."}
          </h2>
          <p>
            {filter === "learned"
              ? "Complete a lesson to add words to your explored collection."
              : "Try another search, or save a few favourites."}
          </p>
        </div>
      )}
    </>
  );
}
function Flashcards({ words, course, audio, onClose }) {
  const [cards] = useState(() =>
      shuffle([...new Map(words.map((w) => [w.term, w])).values()]),
    ),
    [index, setIndex] = useState(0),
    [flipped, setFlipped] = useState(false);
  const w = cards[index];
  return (
    <Dialog onClose={onClose} label="Vocabulary flashcards">
      <span className="eyebrow">ONE WORD AT A TIME</span>
      <h2>Recall, then reveal.</h2>
      <p className="muted">Think of the meaning, then flip to check.</p>
      <button
        className={`flashcard ${flipped ? "flipped" : ""}`}
        onClick={() => setFlipped(!flipped)}
        aria-label="Flip flashcard"
      >
        <span className="eyebrow">
          {flipped ? "THE MEANING" : course.name.toUpperCase()}
        </span>
        <strong>{flipped ? w.translation : w.term}</strong>
        <span>
          <RotateCcw size={15} />
          Tap to flip
        </span>
      </button>
      <div className="flashcard-controls">
        <button
          className="icon-btn"
          onClick={() => audio(w.term)}
          aria-label="Listen to word"
        >
          <Volume2 />
        </button>
        <span>
          {index + 1} / {cards.length}
        </span>
        <button
          className="btn primary"
          onClick={() => {
            setIndex((index + 1) % cards.length);
            setFlipped(false);
          }}
        >
          Next word
          <ArrowRight size={17} />
        </button>
      </div>
    </Dialog>
  );
}

function Conversation({ course, status, setMe, notify, audio }) {
  const [scenario, setScenario] = useState("introductions");
  const key = `luma-chat-${course.id}-${scenario}`;
  const initial = () => [
    {
      role: "assistant",
      content:
        GREETINGS[course.id][SCENARIOS.findIndex((s) => s.id === scenario)],
      translation: "",
      suggestions: [
        INITIAL_SUGGESTIONS[course.id][
          SCENARIOS.findIndex((s) => s.id === scenario)
        ],
      ],
      mode: status.aiConfigured ? "ai" : "guided",
    },
  ];
  const [messages, setMessages] = useState(
      () => readSaved(key, null) || initial(),
    ),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [listening, setListening] = useState(false),
    [showMeaning, setShowMeaning] = useState(true),
    [chatError, setChatError] = useState("");
  const end = useRef(null),
    abort = useRef(null);
  useEffect(() => {
    setMessages(readSaved(key, null) || initial());
    setInput("");
    setChatError("");
  }, [key]);
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(messages.slice(-40)));
  }, [messages]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);
  useEffect(() => () => abort.current?.abort(), []);
  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy || message.length > 500) return;
    setBusy(true);
    setInput("");
    setChatError("");
    const before = messages;
    setMessages([...before, { role: "user", content: message }]);
    abort.current = new AbortController();
    try {
      const data = await api("/chat", {
        method: "POST",
        signal: abort.current.signal,
        body: {
          scenario,
          message,
          history: before
            .slice(-16)
            .map((m) => ({ role: m.role, content: m.content })),
        },
      });
      const r = data.response;
      setMessages([
        ...before,
        { role: "user", content: message },
        {
          role: "assistant",
          content: r.reply,
          translation: r.translation,
          correction: r.correction,
          suggestions: r.suggestions,
          mode: r.mode,
          notice: r.notice,
        },
      ]);
      setMe(data.dashboard);
      if (data.xpEarned) notify(`Conversation practice: +${data.xpEarned} XP.`);
    } catch (e) {
      if (e.name !== "AbortError") {
        setMessages(before);
        setInput(message);
        setChatError(e.message);
      }
    } finally {
      setBusy(false);
    }
  };
  const record = async () => {
    setListening(true);
    try {
      setInput(await listen(course.locale));
    } catch (e) {
      notify(e.message);
    } finally {
      setListening(false);
    }
  };
  const current = SCENARIOS.find((s) => s.id === scenario),
    Icon = current.icon,
    last = messages.at(-1);
  const goals = {
    introductions:
      "Introduce yourself, ask someone’s name, and ask how they are.",
    cafe: "Order a drink politely, answer a follow-up question, and ask for the bill.",
    directions:
      "Ask how to reach a place, understand the directions, and ask for clarification.",
    grammar:
      "Use the sentence pattern, explain your choice, and try a new example.",
  };
  return (
    <>
      <PageHeading
        eyebrow="SPEAKING PRACTICE"
        title="Let’s talk."
        description="Choose a situation. Type or dictate your reply. Listen and keep going."
      />
      <div className="conversation-layout">
        <section className="chat-panel">
          <div className="chat-header">
            <span className={`chat-avatar ${current.color}`}>
              <Icon size={23} />
            </span>
            <div>
              <h3>{current.title}</h3>
              <span className="mode-note">
                <span className="tiny-dot" />
                {status.aiConfigured
                  ? "AI conversation coach"
                  : "Guided conversation coach"}
                <span>•</span>
                {course.name}
              </span>
            </div>
            <button
              className="icon-btn"
              title="Start a fresh conversation"
              aria-label="Restart conversation"
              disabled={busy}
              onClick={() => {
                setMessages(initial());
                setChatError("");
              }}
            >
              <RotateCcw size={18} />
            </button>
          </div>
          <div className="conversation-goal">
            <Target size={16} />
            <span>
              <strong>Practice goal</strong>
              {goals[scenario]}
            </span>
          </div>
          <div
            className="chat-messages"
            aria-live="polite"
            aria-relevant="additions"
          >
            <div className="chat-day">
              <span>PRACTICE SESSION</span>
            </div>
            {messages.map((m, i) => (
              <div className={`message-row ${m.role}`} key={i}>
                {m.role === "assistant" && <span className="mini-pal">✳</span>}
                <div className="message-wrap">
                  <div className="message-bubble">
                    <p>{m.content}</p>
                    {m.role === "assistant" && (
                      <button
                        className="message-audio icon-btn"
                        onClick={() => audio(m.content)}
                        aria-label="Listen to coach’s message"
                      >
                        <Volume2 size={17} />
                      </button>
                    )}
                  </div>
                  {m.translation && showMeaning && (
                    <p className="message-translation">{m.translation}</p>
                  )}
                  {m.correction && (
                    <div className="correction">
                      <Lightbulb size={15} />
                      <p>{m.correction}</p>
                    </div>
                  )}
                  {m.mode === "guided" && m.notice && (
                    <span className="guided-label">
                      Guided practice ·{" "}
                      {status.aiConfigured
                        ? "AI unavailable for this reply"
                        : "Suggested paths, no AI corrections"}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {busy && (
              <div className="message-row assistant">
                <span className="mini-pal">✳</span>
                <div className="message-bubble typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="chat-composer-area">
            {last?.role === "assistant" && last.suggestions?.length > 0 && (
              <div className="suggested-replies">
                <span>TRY A REPLY</span>
                {last.suggestions.map((s) => (
                  <button key={s} disabled={busy} onClick={() => send(s)}>
                    {s}
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            )}
            {chatError && (
              <p className="error" role="alert">
                {chatError}
              </p>
            )}
            <form
              className="chat-composer"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <input
                aria-label="Your reply"
                maxLength={500}
                placeholder={`Reply in ${course.name}…`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={busy}
              />
              <button
                className={`icon-btn ${listening ? "recording" : ""}`}
                type="button"
                disabled={busy || listening}
                aria-label="Dictate your reply"
                onClick={record}
              >
                <Mic size={20} />
              </button>
              <button
                className="send-button"
                aria-label="Send message"
                disabled={busy || !input.trim()}
              >
                <Send size={18} />
              </button>
            </form>
            <div className="composer-note">
              <span>
                {listening
                  ? "Listening… speak naturally."
                  : "Mistakes welcome. That’s how we learn."}
              </span>
              <label>
                <input
                  type="checkbox"
                  checked={showMeaning}
                  onChange={(e) => setShowMeaning(e.target.checked)}
                />
                Show English help
              </label>
            </div>
          </div>
        </section>
        <aside className="scenario-sidebar">
          <h3>Where shall we go?</h3>
          <p>Pick a scene. Start a conversation.</p>
          {SCENARIOS.map((s) => {
            const I = s.icon;
            return (
              <button
                key={s.id}
                disabled={busy}
                className={`scenario-card ${scenario === s.id ? "selected" : ""}`}
                onClick={() => setScenario(s.id)}
              >
                <span className={`scenario-icon ${s.color}`}>
                  <I size={22} />
                </span>
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.description}</small>
                </span>
                {scenario === s.id ? (
                  <span className="selected-dot" />
                ) : (
                  <ChevronRight size={16} />
                )}
              </button>
            );
          })}
          <div className="coach-note">
            <Sparkles size={22} />
            <h3>
              {status.aiConfigured
                ? "Your AI practice partner"
                : "Your guided practice partner"}
            </h3>
            <p>
              {status.aiConfigured
                ? "Chat naturally, get gentle grammar corrections, and try a suggested reply when you need a hand."
                : "Follow short, scripted conversation paths. Ask the app owner to enable AI for open-ended conversations and personalised corrections."}
            </p>
            <small>
              {status.aiConfigured
                ? "Your messages are sent to the configured AI provider."
                : "Guided mode does not send messages to an AI provider."}{" "}
              Voice input may use your browser or device’s speech service. Voice
              recognition transcribes words; it does not grade pronunciation.
            </small>
          </div>
        </aside>
      </div>
    </>
  );
}

function Exercise({ id, game, course, onClose, onResult, audio }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(""),
    [phase, setPhase] = useState(game ? "intro" : "study"),
    [index, setIndex] = useState(0),
    [answers, setAnswers] = useState([]),
    [selected, setSelected] = useState(""),
    [result, setResult] = useState(null),
    [busy, setBusy] = useState(false),
    [left, setLeft] = useState(null),
    [matched, setMatched] = useState([]),
    [mismatch, setMismatch] = useState(""),
    [reviewing, setReviewing] = useState(false);
  const unit = course.units.find((u) =>
    game ? u.id === id : u.lessons.some((l) => l.id === id),
  );
  const lesson = game ? null : unit.lessons.find((l) => l.id === id);
  const load = async () => {
    setError("");
    try {
      const d = await api(`/${game ? "games" : "lessons"}/${id}`);
      d.questions = d.questions.map((q) => ({
        ...q,
        options: shuffle(q.options),
      }));
      setData(d);
    } catch (e) {
      setError(e.message);
    }
  };
  useEffect(() => {
    const controller = new AbortController();
    api(`/${game ? "games" : "lessons"}/${id}`, { signal: controller.signal })
      .then((d) => {
        d.questions = d.questions.map((q) => ({
          ...q,
          options: shuffle(q.options),
        }));
        setData(d);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, []);
  const rightOptions = useMemo(
    () => (data && game ? shuffle(data.questions[0].options) : []),
    [data, game],
  );
  const total = data?.questions.length || 0;
  const submit = async (all) => {
    setBusy(true);
    setError("");
    try {
      const r = await api(`/${game ? "games" : "lessons"}/${id}/submit`, {
        method: "POST",
        body: { answers: all },
      });
      setResult(r);
      setPhase("result");
      onResult(r);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const next = () => {
    if (!selected) return;
    const all = [...answers];
    all[index] = selected;
    setAnswers(all);
    if (index === total - 1) submit(all);
    else {
      setIndex(index + 1);
      setSelected("");
    }
  };
  const match = (option) => {
    if (left === null) return;
    const q = data.questions[left],
      term = q.prompt.replace("Match: ", ""),
      correct =
        unit.lessons[0].words.find((w) => w.term === term)?.translation ===
        option;
    setAnswers((prev) => {
      const a = [...prev];
      if (a[left] === undefined) a[left] = option;
      return a;
    });
    if (correct) {
      const n = [...matched, left];
      setMatched(n);
      setLeft(null);
      setMismatch("");
      if (n.length === 4) {
        setPhase("match-done");
        setIndex(4);
      }
    } else {
      setMismatch(
        "Not quite. Try another meaning—your first try counts toward your score.",
      );
    }
  };
  const retry = () => {
    setAnswers([]);
    setSelected("");
    setIndex(0);
    setMatched([]);
    setLeft(null);
    setResult(null);
    setError("");
    setReviewing(false);
    setPhase(game ? "intro" : "study");
  };
  const q = data?.questions[index];
  return (
    <Dialog
      onClose={onClose}
      label={game ? "Level-up challenge" : "Language lesson"}
      wide
    >
      <div className="exercise-top">
        <span className="exercise-badge">
          {game ? (
            <Gamepad2 size={18} />
          ) : lesson?.grammar.title ? (
            <GraduationCap size={18} />
          ) : (
            BookOpen && <BookOpen size={18} />
          )}
        </span>
        <div>
          <span className="eyebrow">
            {course.flag} {course.name.toUpperCase()} ·{" "}
            {game
              ? "LEVEL-UP CHALLENGE"
              : lesson?.grammar.title
                ? "GRAMMAR LAB"
                : "VOCABULARY & LISTENING"}
          </span>
          <h3>{data?.title || "Getting ready…"}</h3>
        </div>
      </div>
      {error && (
        <div className="error exercise-error" role="alert">
          {error}
          {!data && (
            <button className="text-button" onClick={load}>
              Try again
            </button>
          )}
        </div>
      )}
      {!data && !error && (
        <div className="exercise-content">
          <div className="loader" />
        </div>
      )}
      {data && (
        <>
          {phase === "study" && (
            <div className="exercise-content">
              <span className="eyebrow">FIRST, LET’S GET FAMILIAR</span>
              <h2>
                {lesson.grammar.title
                  ? "Understand the pattern."
                  : "Words for this lesson."}
              </h2>
              {lesson.grammar.title ? (
                <div className="grammar-study">
                  <span className="grammar-label">
                    <GraduationCap size={18} />
                    {lesson.grammar.title}
                  </span>
                  <p>{lesson.grammar.rule}</p>
                  <div className="grammar-examples">
                    {lesson.grammar.examples.map((e) => (
                      <div key={e}>
                        <span>{e}</span>
                        <button
                          className="icon-btn"
                          onClick={() => audio(e.split(" → ")[0])}
                          aria-label="Listen to example"
                        >
                          <Volume2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="study-words">
                  {lesson.words.map((w, i) => (
                    <div className="study-word" key={w.term}>
                      <span className="study-index">0{i + 1}</span>
                      <div>
                        <strong>{w.term}</strong>
                        <span>{w.translation}</span>
                        {w.pronunciation && <small>{w.pronunciation}</small>}
                        {w.example && (
                          <span className="word-example">
                            <span lang={course.id}>{w.example}</span>
                            <small>{w.exampleMeaning}</small>
                            <button
                              className="text-button"
                              onClick={() => audio(w.example)}
                            >
                              <Volume2 size={14} />
                              Listen to example
                            </button>
                          </span>
                        )}
                      </div>
                      <button
                        className="icon-btn"
                        onClick={() => audio(w.term)}
                        aria-label={`Listen to ${w.term}`}
                      >
                        <Volume2 size={21} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <p className="lesson-tip">
                <Headphones size={17} />
                Tap a speaker to listen. Then say it out loud.
              </p>
              <button
                className="btn primary full"
                onClick={() => {
                  setPhase("quiz");
                  if (!reviewing) setIndex(0);
                  setReviewing(false);
                }}
              >
                {reviewing ? "Back to question" : "Ready? Let’s practise"}
                <ArrowRight size={18} />
              </button>
            </div>
          )}
          {phase === "intro" && (
            <div className="exercise-content game-intro">
              <div className="challenge-art">
                <Gamepad2 size={70} />
                <span>✦</span>
              </div>
              <span className="eyebrow">LEVEL ASSESSMENT</span>
              <h2>Ready to test this level?</h2>
              <p>
                First, connect four words with their meanings.
                <br />
                Then put your phrases to the test.
              </p>
              <div className="challenge-rules">
                <span>
                  <Target size={17} />
                  70% to pass
                </span>
                <span>
                  <Zap size={17} />
                  60 XP on your first pass
                </span>
              </div>
              <button
                className="btn primary full"
                onClick={() => setPhase("match")}
              >
                Let’s play
                <Play size={17} />
              </button>
            </div>
          )}
          {phase === "match" && (
            <div className="exercise-content">
              <span className="eyebrow">ROUND 01 · WORD MATCH</span>
              <h2>Match each word.</h2>
              <p className="muted">
                Choose a word, then tap its meaning. First tries count toward
                your score.
              </p>
              <div className="match-grid">
                <div>
                  {data.questions.slice(0, 4).map((q, i) => (
                    <button
                      className={`match-tile ${left === i ? "selected" : ""} ${matched.includes(i) ? "matched" : ""}`}
                      key={q.prompt}
                      disabled={matched.includes(i)}
                      onClick={() => {
                        setLeft(i);
                        setMismatch("");
                      }}
                    >
                      {q.prompt.replace("Match: ", "")}
                      {matched.includes(i) && <Check size={17} />}
                    </button>
                  ))}
                </div>
                <div>
                  {rightOptions.map((opt) => {
                    const taken = matched.some(
                      (i) =>
                        unit.lessons[0].words.find(
                          (w) =>
                            w.term ===
                            data.questions[i].prompt.replace("Match: ", ""),
                        )?.translation === opt,
                    );
                    return (
                      <button
                        className={`match-tile ${taken ? "matched" : ""}`}
                        key={opt}
                        disabled={taken || left === null}
                        onClick={() => match(opt)}
                      >
                        {opt}
                        {taken && <Check size={17} />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p
                className={mismatch ? "error" : "lesson-tip"}
                aria-live="polite"
              >
                {mismatch ||
                  `${matched.length} of 4 pairs found. You’ve got this.`}
              </p>
            </div>
          )}
          {phase === "match-done" && (
            <div className="exercise-content game-intro">
              <CheckCircle2 size={65} className="success-icon" />
              <h2>All paired up!</h2>
              <p>
                Now let’s see those words in action.
                <br />
                Four phrase questions to finish.
              </p>
              <button
                className="btn primary full"
                onClick={() => setPhase("quiz")}
              >
                On to phrase quest
                <ArrowRight size={17} />
              </button>
            </div>
          )}
          {phase === "quiz" && q && (
            <div className="exercise-content">
              <div className="question-progress">
                <div className="progress-track">
                  <span style={{ width: `${(index / total) * 100}%` }} />
                </div>
                <span>
                  {index + 1} / {total}
                </span>
              </div>
              <span className="eyebrow">
                {game ? "ROUND 02 · PHRASE QUEST" : "LET’S SEE WHAT STUCK"}
              </span>
              <h2>{q.prompt}</h2>
              {q.audio && (
                <button
                  className="listen-prompt"
                  onClick={() => audio(q.audio)}
                >
                  <Volume2 size={21} />
                  Listen to the phrase
                </button>
              )}
              {!game && (
                <button
                  className="text-button review-study"
                  onClick={() => {
                    setReviewing(true);
                    setPhase("study");
                  }}
                >
                  Review this lesson
                  <BookOpen size={15} />
                </button>
              )}
              <div className="answer-options">
                {q.options.map((opt, i) => (
                  <button
                    key={opt}
                    aria-label={opt}
                    className={`answer-option ${selected === opt ? "selected" : ""}`}
                    onClick={() => setSelected(opt)}
                    disabled={busy}
                  >
                    <span>{i + 1}</span>
                    {opt}
                    {selected === opt && <CheckCircle2 size={20} />}
                  </button>
                ))}
              </div>
              <button
                className="btn primary full"
                disabled={!selected || busy}
                onClick={next}
              >
                {busy
                  ? "Checking your answers…"
                  : index === total - 1
                    ? "See how you did"
                    : "Next question"}
                <ArrowRight size={17} />
              </button>
              <small className="quiz-note">
                You’ll get explanations for every answer at the end.
              </small>
            </div>
          )}
          {phase === "result" && result && (
            <div className="exercise-content result-content">
              <div className={`result-icon ${result.passed ? "passed" : ""}`}>
                {result.passed ? <Trophy size={40} /> : <Leaf size={40} />}
              </div>
              <span className="eyebrow">
                {result.passed ? "ACTIVITY COMPLETE" : "REVIEW & RETRY"}
              </span>
              <h2>
                {result.passed ? "Practice complete." : "Review and try again."}
              </h2>
              <p>
                {result.passed
                  ? result.xpEarned
                    ? "Your progress is saved. The next activity is unlocked."
                    : "Review complete. Your best score is saved."
                  : "Score 70% or more to unlock your next step. Review the explanations and give it another go."}
              </p>
              <div className="result-stats">
                <div>
                  <strong>{result.score}%</strong>
                  <span>Accuracy</span>
                </div>
                <div>
                  <strong>
                    {result.correct}/{result.total}
                  </strong>
                  <span>Correct</span>
                </div>
                <div>
                  <strong>+{result.xpEarned}</strong>
                  <span>XP earned</span>
                </div>
              </div>
              <details className="answer-review" open={!result.passed}>
                <summary>Review your answers</summary>
                {result.feedback.map((f, i) => (
                  <div className={f.correct ? "correct" : "incorrect"} key={i}>
                    {f.correct ? (
                      <CheckCircle2 size={17} />
                    ) : (
                      <HelpCircle size={17} />
                    )}
                    <div>
                      <strong>{f.prompt}</strong>
                      <p>{f.explanation}</p>
                    </div>
                  </div>
                ))}
              </details>
              <div className="result-actions">
                <button className="btn outline" onClick={retry}>
                  <RotateCcw size={16} />
                  Practise again
                </button>
                <button className="btn primary" onClick={onClose}>
                  Back to my journey
                  <ArrowRight size={17} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </Dialog>
  );
}
