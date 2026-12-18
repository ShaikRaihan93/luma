import { useState } from "react";
import {
  Library,
  ArrowRight,
  Check,
  Volume2,
  RotateCcw,
  Search,
  Star,
} from "lucide-react";
import { shuffle, readSaved } from "../api";

import { Dialog, PageHeading } from "./Shared";

export default function Wordbook({ course, me, audio, flash }) {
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
export function Flashcards({ words, course, audio, onClose }) {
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
