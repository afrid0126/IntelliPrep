import { useState, useEffect } from 'react';
import { Layers, RotateCcw, Check, X, Sparkles, Loader, ChevronLeft, ChevronRight } from 'lucide-react';
import { fetchTopics, fetchFlashcards, generateFlashcards, reviewFlashcard } from '../api';
import { topics as fallbackTopics } from '../data/sampleData';

export default function FlashCards() {
  const [topics, setTopics] = useState(fallbackTopics);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [cards, setCards] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [studyMode, setStudyMode] = useState(false);
  const [stats, setStats] = useState({ correct: 0, incorrect: 0 });

  useEffect(() => {
    fetchTopics().then(t => { if (t && t.length > 0) setTopics(t); }).catch(() => {});
  }, []);

  const loadCards = async (topic) => {
    setLoading(true);
    try {
      const all = await fetchFlashcards(topic || null);
      setCards(topic ? all : all);
      setCurrentIdx(0);
      setFlipped(false);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => {
    if (selectedTopic) loadCards(selectedTopic);
    else loadCards(null);
  }, [selectedTopic]);

  const handleGenerate = async () => {
    if (!selectedTopic) return;
    setGenerating(true);
    try {
      await generateFlashcards(selectedTopic);
      await loadCards(selectedTopic);
    } catch (e) { console.error(e); }
    setGenerating(false);
  };

  const handleReview = async (correct) => {
    const card = cards[currentIdx];
    if (card) {
      reviewFlashcard(card.id, correct).catch(() => {});
      setStats(s => correct ? { ...s, correct: s.correct + 1 } : { ...s, incorrect: s.incorrect + 1 });
    }
    nextCard();
  };

  const nextCard = () => {
    if (currentIdx < cards.length - 1) {
      setCurrentIdx(i => i + 1);
      setFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentIdx > 0) {
      setCurrentIdx(i => i - 1);
      setFlipped(false);
    }
  };

  const startStudy = () => {
    setStudyMode(true);
    setCurrentIdx(0);
    setFlipped(false);
    setStats({ correct: 0, incorrect: 0 });
  };

  const current = cards[currentIdx];

  // Study mode complete
  if (studyMode && currentIdx >= cards.length - 1 && flipped) {
    const total = stats.correct + stats.incorrect;
    return (
      <div className="flashcard-results">
        <div className="flashcard-results-card">
          <h2>Study Session Complete! 🎉</h2>
          <p>You reviewed {total} flashcards</p>
          <div className="flashcard-results-stats">
            <div className="flashcard-stat correct"><span>Knew It</span><strong>{stats.correct}</strong></div>
            <div className="flashcard-stat incorrect"><span>Learning</span><strong>{stats.incorrect}</strong></div>
            <div className="flashcard-stat pct"><span>Score</span><strong>{total > 0 ? Math.round((stats.correct / total) * 100) : 0}%</strong></div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button className="btn btn-outline" onClick={() => { setStudyMode(false); setStats({ correct: 0, incorrect: 0 }); }}>Back</button>
            <button className="btn btn-primary" onClick={startStudy}><RotateCcw size={14} /> Study Again</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div><h1>Flash Cards</h1><p>Master concepts with spaced repetition flashcards</p></div>
        {cards.length > 0 && !studyMode && (
          <button className="btn btn-primary" onClick={startStudy}>
            <Layers size={14} /> Study Mode ({cards.length} cards)
          </button>
        )}
      </div>

      {!studyMode ? (
        <div className="flashcard-setup">
          <div className="flashcard-controls">
            <select className="practice-select" value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)}>
              <option value="">All Topics</option>
              {topics.map((t, i) => <option key={t.id || i} value={t.title}>{t.title}</option>)}
            </select>
            {selectedTopic && (
              <button className="btn btn-primary" onClick={handleGenerate} disabled={generating}>
                {generating ? <><Loader size={14} className="spin" /> Generating...</> : <><Sparkles size={14} /> Generate Cards</>}
              </button>
            )}
          </div>

          {loading ? (
            <div className="flashcard-loading"><Loader size={24} className="spin" /></div>
          ) : cards.length === 0 ? (
            <div className="flashcard-empty">
              <Layers size={48} />
              <h3>No flashcards yet</h3>
              <p>Select a topic and generate flashcards to start studying</p>
            </div>
          ) : (
            <div className="flashcard-grid">
              {cards.map((card, i) => (
                <div key={card.id || i} className="flashcard-mini" onClick={() => { setCurrentIdx(i); setFlipped(false); setStudyMode(true); setStats({ correct: 0, incorrect: 0 }); }}>
                  <span className={`flashcard-diff ${card.difficulty?.toLowerCase()}`}>{card.difficulty}</span>
                  <p className="flashcard-mini-front">{card.front}</p>
                  <span className="flashcard-mini-topic">{card.topic_title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : current ? (
        <div className="flashcard-study">
          <div className="flashcard-progress">
            <div className="flashcard-progress-bar">
              <div className="flashcard-progress-fill" style={{ width: `${((currentIdx + 1) / cards.length) * 100}%` }} />
            </div>
            <span>{currentIdx + 1}/{cards.length}</span>
          </div>

          <div className={`flashcard-card ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(!flipped)}>
            <div className="flashcard-card-inner">
              <div className="flashcard-front">
                <span className={`flashcard-diff ${current.difficulty?.toLowerCase()}`}>{current.difficulty}</span>
                <p>{current.front}</p>
                <span className="flashcard-hint">Click to reveal answer</span>
              </div>
              <div className="flashcard-back">
                <p>{current.back}</p>
              </div>
            </div>
          </div>

          <div className="flashcard-actions">
            <button className="btn btn-outline" onClick={prevCard} disabled={currentIdx === 0}><ChevronLeft size={16} /> Prev</button>
            {flipped && (
              <>
                <button className="flashcard-action-btn incorrect" onClick={() => handleReview(false)}><X size={16} /> Still Learning</button>
                <button className="flashcard-action-btn correct" onClick={() => handleReview(true)}><Check size={16} /> Got It!</button>
              </>
            )}
            <button className="btn btn-outline" onClick={nextCard} disabled={currentIdx >= cards.length - 1}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      ) : null}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </>
  );
}
