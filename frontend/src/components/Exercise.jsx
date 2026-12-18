import { useState, useEffect, useMemo } from "react";
import {
  BookOpen,
  Gamepad2,
  ArrowRight,
  Check,
  CheckCircle2,
  Zap,
  Target,
  Volume2,
  RotateCcw,
  Headphones,
  Play,
  GraduationCap,
  Leaf,
  Trophy,
  HelpCircle,
} from "lucide-react";
import { api, shuffle } from "../api";

import { Dialog } from "./Shared";

export default function Exercise({
  id,
  game,
  course,
  onClose,
  onResult,
  audio,
}) {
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
    [reviewing, setReviewing] = useState(false),
    [feedback, setFeedback] = useState(null);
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
  const next = async () => {
    if (!selected || busy) return;
    if (!feedback) {
      setBusy(true);
      setError("");
      try {
        const checked = await api(
          `/${game ? "games" : "lessons"}/${id}/check`,
          { method: "POST", body: { index, answer: selected } },
        );
        setFeedback(checked);
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
      return;
    }
    setFeedback(null);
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
    setFeedback(null);
    setPhase(game ? "intro" : "study");
  };
  const q = data?.questions[index];
  useEffect(() => {
    const shortcut = (e) => {
      if (
        phase !== "quiz" ||
        busy ||
        feedback ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      )
        return;
      const option = q?.options[Number(e.key) - 1];
      if (/^[1-4]$/.test(e.key) && option) {
        e.preventDefault();
        setSelected(option);
      }
    };
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, [phase, q, busy, feedback]);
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
                    aria-label={`Option ${i + 1}: ${opt}`}
                    className={`answer-option ${selected === opt ? "selected" : ""}`}
                    onClick={() => setSelected(opt)}
                    disabled={busy || !!feedback}
                  >
                    <span>{i + 1}</span>
                    {opt}
                    {selected === opt && <CheckCircle2 size={20} />}
                  </button>
                ))}
              </div>
              {feedback && (
                <div
                  className={`answer-feedback ${feedback.correct ? "correct" : "incorrect"}`}
                  role="status"
                >
                  <strong>
                    {feedback.correct
                      ? "Correct."
                      : `Correct answer: ${feedback.answer}`}
                  </strong>
                  <p>{feedback.explanation}</p>
                </div>
              )}
              <button
                className="btn primary full"
                disabled={!selected || busy}
                onClick={next}
              >
                {busy
                  ? "Checking your answers…"
                  : !feedback
                    ? "Check answer"
                    : index === total - 1
                      ? "See how you did"
                      : "Next question"}
                <ArrowRight size={17} />
              </button>
              <small className="quiz-note">
                Use keys 1–4 to select. Check your answer to see why.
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
