import { useState, useEffect, useRef } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  Target,
  Volume2,
  Mic,
  Send,
  Sparkles,
  RotateCcw,
  Sun,
  Coffee,
  Compass,
  GraduationCap,
  Lightbulb,
} from "lucide-react";
import { api, readSaved } from "../api";
import { listen } from "../voice";
import { PageHeading } from "./Shared";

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
export default function Conversation({ course, status, setMe, notify, audio }) {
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
    [chatError, setChatError] = useState(""),
    [review, setReview] = useState(null);
  const end = useRef(null),
    abort = useRef(null);
  useEffect(() => {
    setMessages(readSaved(key, null) || initial());
    setInput("");
    setChatError("");
    setReview(null);
  }, [key]);
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(messages.slice(-40)));
  }, [messages]);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, busy]);
  useEffect(() => () => abort.current?.abort(), []);
  const reviewConversation = async () => {
    const turns = messages.filter((m) => m.role === "user");
    if (!turns.length || busy) return;
    setBusy(true);
    setChatError("");
    try {
      setReview(
        await api("/chat/review", {
          method: "POST",
          body: {
            scenario,
            message: turns.at(-1).content,
            history: turns
              .slice(0, -1)
              .slice(-7)
              .map((m) => ({ role: m.role, content: m.content })),
          },
        }),
      );
    } catch (e) {
      setChatError(e.message);
    } finally {
      setBusy(false);
    }
  };
  const send = async (text) => {
    const message = (text ?? input).trim();
    if (!message || busy || message.length > 500) return;
    setBusy(true);
    setReview(null);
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
                        : "Scripted replies, limited grammar checks"}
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
            <button
              className="text-button"
              disabled={busy || !messages.some((m) => m.role === "user")}
              onClick={reviewConversation}
            >
              Review conversation
            </button>
            {review && (
              <section className="conversation-review" aria-live="polite">
                <strong>
                  {review.label}
                  {review.score != null ? ` · ${review.score}/100` : ""}
                </strong>
                <p>{review.summary}</p>
                <ul>
                  {review.improvements.map((text, i) => (
                    <li key={i}>{text}</li>
                  ))}
                </ul>
              </section>
            )}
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
