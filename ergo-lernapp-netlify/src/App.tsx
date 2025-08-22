import React, { useEffect, useMemo, useRef, useState } from "react";

type CardItem = {
  id: string;
  topic: string;
  front: string;
  back: string;
  box: number;
  createdAt: number;
  updatedAt: number;
};

type Normwert = {
  id: string;
  kategorie: string;
  parameter: string;
  wert: string;
  bemerkung?: string;
};

const STORAGE_KEY = "ergo-lernapp-v1";

const seedCards: CardItem[] = [
  mkCard("Assessments", "COPM: Schritte der Durchführung?", "1) Problemfindung 2) Priorisierung 3) Bewertung (Bedeutung/Leistung/Zufriedenheit) 4) Intervention 5) Re-Evaluation"),
  mkCard("Dokumentation", "SOAP: Wofür steht die Abkürzung?", "S=Subjektiv, O=Objektiv, A=Assessment, P=Plan"),
  mkCard("Neurologie", "Bobath: Grundidee?", "Alltagsorientierte, problemlösende Behandlung mit Tonusregulation/Fazilitation, kein starres Programm."),
];

const seedNormwerte: Normwert[] = [
  { id: crypto.randomUUID(), kategorie: "Vitalparameter", parameter: "Puls (Erw.)", wert: "60–100/min", bemerkung: "in Ruhe" },
  { id: crypto.randomUUID(), kategorie: "Vitalparameter", parameter: "AF (Erw.)", wert: "12–20/min", bemerkung: "Atemfrequenz" },
  { id: crypto.randomUUID(), kategorie: "Vitalparameter", parameter: "BD (Erw.)", wert: "≈ 120/80 mmHg", bemerkung: "grobe Orientierung" },
  { id: crypto.randomUUID(), kategorie: "Vitalparameter", parameter: "SpO₂", wert: "≥ 95%", bemerkung: "Raumluft" },
];

function mkCard(topic: string, front: string, back: string): CardItem {
  const now = Date.now();
  return { id: crypto.randomUUID(), topic, front, back, box: 1, createdAt: now, updatedAt: now };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveState(state: any) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function pickRandom<T>(arr: T[], n: number) {
  const copy = [...arr];
  const out: T[] = [];
  while (copy.length && out.length < n) {
    const i = Math.floor(Math.random() * copy.length);
    out.push(copy.splice(i, 1)[0]);
  }
  return out;
}

export default function App() {
  const loaded = useMemo(loadState, []);
  const [cards, setCards] = useState<CardItem[]>(loaded?.cards ?? seedCards);
  const [normwerte, setNormwerte] = useState<Normwert[]>(loaded?.normwerte ?? seedNormwerte);
  const [topics, setTopics] = useState<string[]>(loaded?.topics ?? Array.from(new Set(seedCards.map(c => c.topic))));
  const [tab, setTab] = useState<string>("karten");
  const [search, setSearch] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<string>("Alle");
  const [streak, setStreak] = useState<number>(loaded?.streak ?? 0);
  const [lastStudyDay, setLastStudyDay] = useState<string>(loaded?.lastStudyDay ?? "");

  useEffect(() => {
    saveState({ cards, normwerte, topics, streak, lastStudyDay });
  }, [cards, normwerte, topics, streak, lastStudyDay]);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    if (!lastStudyDay) { setLastStudyDay(today); return; }
    if (lastStudyDay !== today) {
      const last = new Date(lastStudyDay);
      const diff = Math.round((new Date(today).getTime() - last.getTime()) / 86400000);
      if (diff === 1) setStreak(s => s + 1);
      else setStreak(1);
      setLastStudyDay(today);
    }
  }, []);

  const filtered = useMemo(() => {
    return cards.filter(c => {
      const topicOk = selectedTopic === "Alle" || c.topic === selectedTopic;
      const q = (c.front + " " + c.back + " " + c.topic).toLowerCase();
      return topicOk && q.includes(search.toLowerCase());
    });
  }, [cards, selectedTopic, search]);

  const addCard = (topic: string, front: string, back: string) => {
    const now = Date.now();
    const item: CardItem = { id: crypto.randomUUID(), topic, front, back, box: 1, createdAt: now, updatedAt: now };
    setCards(prev => [item, ...prev]);
    if (!topics.includes(topic)) setTopics(t => [...t, topic]);
  };

  const updateCard = (id: string, patch: Partial<CardItem>) => {
    setCards(prev => prev.map(c => c.id === id ? { ...c, ...patch, updatedAt: Date.now() } : c));
  };

  const removeCard = (id: string) => setCards(prev => prev.filter(c => c.id !== id));

  const exportJSON = () => {
    const blob = new Blob([JSON.stringify({ cards, normwerte, topics }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "ergo-lernapp-export.json"; a.click();
    URL.revokeObjectURL(url);
  };

  const importRef = useRef<HTMLInputElement>(null);
  const onImport = async (file: File) => {
    const text = await file.text();
    try {
      const data = JSON.parse(text);
      if (data.cards) setCards(data.cards);
      if (data.normwerte) setNormwerte(data.normwerte);
      if (data.topics) setTopics(data.topics);
    } catch { alert("Import fehlgeschlagen. Ungültige Datei."); }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <div className="text-xl font-semibold">Ergotherapie Lernapp</div>
          <div className="ml-auto flex items-center gap-2">
            <span className="badge badge-secondary">Streak: {streak} Tage</span>
            <button className="btn" onClick={exportJSON} title="Export als JSON">Export</button>
            <input ref={importRef} type="file" accept="application/json" className="hidden" onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
            <button className="btn" onClick={() => importRef.current?.click()} title="Import aus JSON">Import</button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-12">
        <aside className="md:col-span-3">
          <div className="card sticky top-20">
            <div className="card-header">
              <div className="card-title">Themen & Suche</div>
            </div>
            <div className="card-content">
              <input className="input mb-3" placeholder="Suche in Karten…" value={search} onChange={e => setSearch(e.target.value)} />
              <div className="mb-4 flex flex-wrap gap-2">
                <TopicPill label="Alle" active={selectedTopic === "Alle"} onClick={() => setSelectedTopic("Alle")} />
                {topics.map(t => <TopicPill key={t} label={t} active={selectedTopic === t} onClick={() => setSelectedTopic(t)} />)}
              </div>
              <AddCardForm onAdd={addCard} topics={topics} />
            </div>
          </div>
        </aside>

        <section className="md:col-span-9">
          <Tabs value={tab} onChange={setTab} />
          {tab === "karten" && (
            <FlashcardsView cards={filtered} onKnow={(id) => updateCard(id, { box: Math.min(5, (cards.find(c=>c.id===id)?.box ?? 1) + 1) })}
                            onDontKnow={(id) => updateCard(id, { box: 1 })}
                            onEdit={updateCard} onDelete={removeCard} />)}
          {tab === "quiz" && (<QuizView allCards={filtered.length ? filtered : cards} />)}
          {tab === "faelle" && (<FaelleView />)}
          {tab === "normwerte" && (<NormwerteView normwerte={normwerte} setNormwerte={setNormwerte} />)}
          {tab === "timer" && (<Pomodoro />)}
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-slate-500">
        <p>Hinweis: Ausbildungsunterstützung, keine medizinische Beratung. Inhalte bitte mit Lehrmaterial abgleichen.</p>
      </footer>
    </div>
  );
}

function TopicPill({ label, active, onClick }: { label: string, active?: boolean, onClick?: () => void }) {
  return <button onClick={onClick} className={"rounded-full px-3 py-1 text-xs " + (active ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200")}>{label}</button>;
}

function AddCardForm({ onAdd, topics }: { onAdd: (topic: string, front: string, back: string) => void, topics: string[] }) {
  const [topic, setTopic] = useState<string>(topics[0] ?? "Allgemein");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const canAdd = front.trim().length > 1 && back.trim().length > 1;
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-slate-600">Neue Karte anlegen</p>
      <div className="mb-2 grid grid-cols-2 gap-2">
        <input list="topic-list" className="input" placeholder="Thema" value={topic} onChange={e => setTopic(e.target.value)} />
        <datalist id="topic-list">
          {topics.map(t => <option key={t} value={t} />)}
        </datalist>
      </div>
      <textarea className="textarea mb-2" placeholder="Vorderseite (Frage/Begriff)" value={front} onChange={e => setFront(e.target.value)} />
      <textarea className="textarea mb-2" placeholder="Rückseite (Antwort/Erklärung)" value={back} onChange={e => setBack(e.target.value)} />
      <button className={"btn " + (canAdd ? "btn-primary" : "")} onClick={() => { if (!canAdd) return; onAdd(topic, front, back); setFront(""); setBack(""); }}>Hinzufügen</button>
    </div>
  );
}

function Tabs({ value, onChange }: { value: string, onChange: (v: string) => void }) {
  const items = [
    { id: "karten", label: "Karten" },
    { id: "quiz", label: "Quiz" },
    { id: "faelle", label: "Fälle" },
    { id: "normwerte", label: "Normwerte" },
    { id: "timer", label: "Timer" },
  ];
  return (
    <div className="grid grid-cols-5 gap-2">
      {items.map(it =>
        <button key={it.id} className={"btn text-xs " + (value === it.id ? "btn-primary" : "")} onClick={() => onChange(it.id)}>{it.label}</button>
      )}
    </div>
  );
}

function FlashcardsView({ cards, onKnow, onDontKnow, onEdit, onDelete }:
  { cards: CardItem[], onKnow: (id: string) => void, onDontKnow: (id: string) => void, onEdit: (id: string, patch: Partial<CardItem>) => void, onDelete: (id: string) => void }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const card = cards[index];
  useEffect(() => { setIndex(0); setFlipped(false); }, [cards]);
  if (!cards.length) return <p className="text-sm text-slate-500">Keine Karten gefunden. Leg oben neue an oder entferne Filter.</p>;
  const next = () => { setFlipped(false); setIndex(i => Math.min(cards.length - 1, i + 1)); };
  const prev = () => { setFlipped(false); setIndex(i => Math.max(0, i - 1)); };
  return (
    <div className="space-y-3 mt-4">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="badge badge-outline">{index + 1} / {cards.length}</span>
          <span className="badge badge-secondary">Box {card?.box ?? 1}</span>
        </div>
      </div>

      <div className="card cursor-pointer" onClick={() => setFlipped(f => !f)}>
        <div className="card-header"><div className="card-title">{card.topic}</div></div>
        <div className="card-content">
          <div className="min-h-[120px]">
            {!flipped ? (<p className="whitespace-pre-wrap text-lg leading-relaxed">{card.front}</p>) : (<p className="whitespace-pre-wrap text-lg leading-relaxed">{card.back}</p>)}
          </div>
          <p className="mt-3 text-xs text-slate-400">Zum Umdrehen klicken. Unten bewerten.</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button className="btn" onClick={prev} disabled={index === 0}>Zurück</button>
        <button className="btn" onClick={next} disabled={index === cards.length - 1}>Weiter</button>
        <div className="ml-auto flex items-center gap-2">
          <button className="btn" onClick={() => onDontKnow(card.id)}>Nicht gewusst</button>
          <button className="btn btn-primary" onClick={() => onKnow(card.id)}>Gewusst</button>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs">
        {editing === card.id ? (
          <InlineEditCard card={card} onSave={(patch) => { onEdit(card.id, patch); setEditing(null); }} onCancel={() => setEditing(null)} />
        ) : (
          <div className="flex gap-2">
            <button className="btn" onClick={() => setEditing(card.id)}>Bearbeiten</button>
            <button className="btn" onClick={() => onDelete(card.id)}>Löschen</button>
          </div>
        )}
      </div>
    </div>
  );
}

function InlineEditCard({ card, onSave, onCancel }: { card: CardItem, onSave: (p: Partial<CardItem>) => void, onCancel: () => void }) {
  const [topic, setTopic] = useState(card.topic);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  return (
    <div className="flex w-full flex-col gap-2 rounded-lg border p-3">
      <div className="grid grid-cols-3 gap-2">
        <input className="input" value={topic} onChange={e => setTopic(e.target.value)} />
      </div>
      <input className="input" value={front} onChange={e => setFront(e.target.value)} />
      <textarea className="textarea" value={back} onChange={e => setBack(e.target.value)} />
      <div className="flex gap-2">
        <button className="btn btn-primary" onClick={() => onSave({ topic, front, back })}>Speichern</button>
        <button className="btn" onClick={onCancel}>Abbrechen</button>
      </div>
    </div>
  );
}

function QuizView({ allCards }: { allCards: CardItem[] }) {
  const [started, setStarted] = useState(false);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [questions, setQuestions] = useState<any[]>([]);

  function buildQuestions() {
    const pool = allCards.length > 0 ? allCards : [];
    const picked = pickRandom(pool, Math.min(10, pool.length));
    return picked.map((c) => {
      const distractors = pickRandom(pool.filter(x => x.id !== c.id), 3).map(d => d.back);
      const options = pickRandom([c.back, ...distractors], Math.min(4, 1 + distractors.length));
      if (!options.includes(c.back) && options.length) options[Math.floor(Math.random()*options.length)] = c.back;
      return { id: c.id, question: c.front, answer: c.back, options };
    });
  }

  const start = () => {
    setQuestions(buildQuestions());
    setScore(0);
    setQIndex(0);
    setStarted(true);
  };

  if (!started) {
    return (
      <div className="card mt-4">
        <div className="card-header"><div className="card-title">Quiz aus deinen Karten</div></div>
        <div className="card-content">
          <p className="mb-4 text-sm text-slate-600">Bis zu 10 Fragen werden generiert. Jede Frage hat bis zu 4 Optionen.</p>
          <button className="btn btn-primary" onClick={start}>Start</button>
        </div>
      </div>
    );
  }

  const done = qIndex >= questions.length;
  if (done) {
    return (
      <div className="card mt-4">
        <div className="card-header"><div className="card-title">Ergebnis</div></div>
        <div className="card-content">
          <p className="mb-4 text-sm">Du hast {score} von {questions.length} richtig.</p>
          <button className="btn" onClick={start}>Neues Quiz</button>
        </div>
      </div>
    );
  }

  const q = questions[qIndex];
  return (
    <div className="card mt-4">
      <div className="card-header"><div className="card-title">Frage {qIndex + 1} / {questions.length}</div></div>
      <div className="card-content">
        <p className="mb-4 text-lg">{q.question}</p>
        <div className="grid gap-2">
          {q.options.map((opt: string, i: number) => (
            <button key={i} className="btn" onClick={() => { if (opt === q.answer) setScore(s => s + 1); setQIndex(i => i + 1); }}>{String.fromCharCode(65 + i)}. {opt}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

function FaelleView() {
  const cases = [{
    id: 1,
    titel: "Schlaganfall rechts, Hemiparese links",
    prompt: "Formuliere 2 Betätigungsziele (SV) und 2 Interventionen (1 Woche).",
    loesung: "Ziele: Hemdwechsel mit Anziehhilfe; Zähneputzen sitzend bimanual. Interventionen: Tonusmanagement, sitz. Gleichgewicht, bimanuale Aufgaben, Umfeld-/Hilfsmittelberatung."
  }];
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="grid gap-3 mt-4">
      {cases.map(c => (
        <div key={c.id} className="card">
          <div className="card-header flex items-center justify-between">
            <div className="card-title">{c.titel}</div>
            <button className="btn" onClick={() => setOpen(open === c.id ? null : c.id)}>{open === c.id ? "Lösung verbergen" : "Lösung anzeigen"}</button>
          </div>
          <div className="card-content">
            <p className="mb-3 text-sm text-slate-700">{c.prompt}</p>
            {open === c.id && (<div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{c.loesung}</div>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function NormwerteView({ normwerte, setNormwerte }: { normwerte: Normwert[], setNormwerte: (v: Normwert[]) => void }) {
  const [filter, setFilter] = useState("");
  const [nw, setNw] = useState<Normwert>({ id: "new", kategorie: "Vitalparameter", parameter: "", wert: "", bemerkung: "" });
  const filtered = normwerte.filter(n => (n.kategorie + " " + n.parameter + " " + n.wert + " " + (n.bemerkung ?? "")).toLowerCase().includes(filter.toLowerCase()));
  const add = () => {
    if (!nw.parameter.trim() || !nw.wert.trim()) return;
    setNormwerte([{ ...nw, id: crypto.randomUUID() }, ...normwerte]);
    setNw({ id: "new", kategorie: nw.kategorie, parameter: "", wert: "", bemerkung: "" });
  };
  const remove = (id: string) => setNormwerte(normwerte.filter(x => x.id !== id));
  return (
    <div className="space-y-4 mt-4">
      <input className="input" placeholder="Suche nach Normwerten…" value={filter} onChange={e => setFilter(e.target.value)} />
      <div className="card">
        <div className="card-header"><div className="card-title">Neuen Normwert hinzufügen</div></div>
        <div className="card-content grid grid-cols-1 gap-2 md:grid-cols-5">
          <input className="input" value={nw.kategorie} onChange={e => setNw({ ...nw, kategorie: e.target.value })} placeholder="Kategorie" />
          <input className="input" value={nw.parameter} onChange={e => setNw({ ...nw, parameter: e.target.value })} placeholder="Parameter" />
          <input className="input" value={nw.wert} onChange={e => setNw({ ...nw, wert: e.target.value })} placeholder="Wert(e)" />
          <input className="input" value={nw.bemerkung ?? ""} onChange={e => setNw({ ...nw, bemerkung: e.target.value })} placeholder="Bemerkung (optional)" />
          <button className="btn btn-primary" onClick={add}>Hinzufügen</button>
        </div>
      </div>

      <div className="grid gap-2">
        {filtered.map(n => (
          <div key={n.id} className="grid grid-cols-1 items-center gap-2 rounded-lg border p-3 md:grid-cols-5">
            <div className="text-sm font-medium">{n.kategorie}</div>
            <div className="text-sm">{n.parameter}</div>
            <div className="text-sm">{n.wert}</div>
            <div className="text-xs text-slate-500">{n.bemerkung}</div>
            <div className="flex justify-end"><button className="btn" onClick={() => remove(n.id)}>Löschen</button></div>
          </div>
        ))}
        {!filtered.length && <p className="text-sm text-slate-500">Keine Einträge gefunden.</p>}
      </div>
    </div>
  );
}

function Pomodoro() {
  const [workMin, setWorkMin] = useState(25);
  const [breakMin, setBreakMin] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(workMin * 60);
  const [running, setRunning] = useState(false);
  const [mode, setMode] = useState<'work'|'break'>('work');

  useEffect(() => { setSecondsLeft(workMin * 60); }, [workMin]);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSecondsLeft(s => s - 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  useEffect(() => {
    if (secondsLeft >= 0) return;
    if (mode === 'work') { setMode('break'); setSecondsLeft(breakMin * 60); }
    else { setMode('work'); setSecondsLeft(workMin * 60); }
  }, [secondsLeft, mode, workMin, breakMin]);

  const mm = String(Math.max(0, Math.floor(secondsLeft / 60))).padStart(2, '0');
  const ss = String(Math.max(0, secondsLeft % 60)).padStart(2, '0');

  return (
    <div className="card mt-4">
      <div className="card-header"><div className="card-title">Pomodoro‑Timer</div></div>
      <div className="card-content">
        <div className="mb-4 text-center text-5xl font-semibold tracking-tight">{mm}:{ss}</div>
        <div className="mb-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          <div className="rounded-lg border p-2">
            <div className="text-xs text-slate-500">Arbeitsminuten</div>
            <input className="input" type="number" value={workMin} onChange={(e) => setWorkMin(Math.max(1, Number(e.target.value)))} />
          </div>
          <div className="rounded-lg border p-2">
            <div className="text-xs text-slate-500">Pausenminuten</div>
            <input className="input" type="number" value={breakMin} onChange={(e) => setBreakMin(Math.max(1, Number(e.target.value)))} />
          </div>
          <div className="flex items-end"><button className="btn btn-primary w-full" onClick={() => setRunning(r => !r)}>{running ? "Stopp" : "Start"}</button></div>
          <div className="flex items-end"><button className="btn w-full" onClick={() => { setRunning(false); setMode('work'); setSecondsLeft(workMin * 60); }}>Reset</button></div>
        </div>
        <p className="text-xs text-slate-500">Tipp: 4 Pomodoros, dann längere Pause. Karten direkt wiederholen.</p>
      </div>
    </div>
  );
}
