import { useState, useEffect } from 'react';
import { Sparkles, ArrowRight, ChevronRight, Loader } from 'lucide-react';
import { fetchTopics, fetchPracticeQuestions, submitQuizResult, generateQuestions } from '../api';
import { topics as fallbackTopics, practiceQuestions as fallbackQuestions } from '../data/sampleData';

const difficultyOptions = ['Adaptive', 'Easy', 'Medium', 'Hard'];
const questionCounts = [5, 10, 15, 20];

export default function Practice() {
  const [topics, setTopics] = useState(fallbackTopics);
  const [allQuestions, setAllQuestions] = useState(fallbackQuestions);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [difficulty, setDifficulty] = useState('Adaptive');
  const [questionCount, setQuestionCount] = useState(5);
  const [quizMode, setQuizMode] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState(null);

  const loadData = async () => {
    try {
      const [t, q] = await Promise.all([fetchTopics(), fetchPracticeQuestions()]);
      if (t && t.length > 0) setTopics(t);
      if (q && Object.keys(q).length > 0) setAllQuestions(q);
    } catch (e) {
      console.log("API not available, using sample data");
    }
  };

  useEffect(() => { loadData(); }, []);

  const questions = selectedTopic
    ? (allQuestions[selectedTopic] || [])
        .filter(q => difficulty === 'Adaptive' || q.difficulty === difficulty)
        .slice(0, questionCount)
    : [];
  const current = questions[currentQ];
  const hasQuestions = selectedTopic && questions.length > 0;

  const handleGenerateQuestions = async () => {
    if (!selectedTopic) return;
    setGenerating(true);
    setGenError(null);
    try {
      await generateQuestions(selectedTopic);
      // Reload questions
      const q = await fetchPracticeQuestions();
      if (q && Object.keys(q).length > 0) setAllQuestions(q);
    } catch (err) {
      setGenError(err.message || 'Failed to generate questions');
    }
    setGenerating(false);
  };

  const startPractice = () => {
    if (!selectedTopic || questions.length === 0) return;
    setQuizMode(true);
    setCurrentQ(0);
    setScore(0);
    setSelectedAnswer(null);
    setShowAnswer(false);
    setFinished(false);
  };

  const handleAnswer = (idx) => { if (!showAnswer) setSelectedAnswer(idx); };

  const submitAnswer = () => {
    if (selectedAnswer === null) return;
    setShowAnswer(true);
    if (selectedAnswer === current.answer) setScore(s => s + 1);
  };

  const nextQuestion = () => {
    if (currentQ + 1 >= questions.length) {
      // Save quiz result to database
      submitQuizResult(selectedTopic, questions.length, score)
        .catch(e => console.log("Could not save quiz result:", e));
      setFinished(true);
    } else {
      setCurrentQ(q => q + 1);
      setSelectedAnswer(null);
      setShowAnswer(false);
    }
  };

  const reset = () => {
    setQuizMode(false);
    setFinished(false);
    setCurrentQ(0);
    setScore(0);
    setSelectedAnswer(null);
    setShowAnswer(false);
  };

  const optionLetters = ['A', 'B', 'C', 'D'];

  // ─── RESULTS ───
  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    const circumference = 2 * Math.PI * 54;
    const dashOffset = circumference - (pct / 100) * circumference;

    // Save result to backend
    submitQuizResult(selectedTopic, questions.length, score).catch(() => {});

    return (
      <div className="quiz-results">
        <div className="quiz-results-card">
          <div className="quiz-score-ring">
            <svg width="140" height="140" viewBox="0 0 140 140">
              <circle cx="70" cy="70" r="54" fill="none" stroke="#1e1e30" strokeWidth="10" />
              <circle cx="70" cy="70" r="54" fill="none" stroke={pct >= 60 ? '#22c55e' : '#f97316'} strokeWidth="10" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={dashOffset} />
            </svg>
            <div className="quiz-score-text">{pct}%</div>
          </div>
          <h2>{pct >= 60 ? 'Great Job!' : 'Keep Practicing!'}</h2>
          <p>You answered {score} out of {questions.length} questions correctly</p>
          <div className="quiz-results-stats">
            <div className="quiz-results-stat"><span>Correct</span><strong style={{ color: '#22c55e' }}>{score}</strong></div>
            <div className="quiz-results-stat"><span>Wrong</span><strong style={{ color: '#ef4444' }}>{questions.length - score}</strong></div>
            <div className="quiz-results-stat"><span>Score</span><strong>{pct}%</strong></div>
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button className="btn btn-outline" onClick={reset}>Back to Setup</button>
            <button className="btn btn-primary" onClick={startPractice}>Retry Quiz</button>
          </div>
        </div>
      </div>
    );
  }

  // ─── QUIZ MODE ───
  if (quizMode && current) {
    return (
      <div className="quiz-container">
        <div className="page-header">
          <div><h1>Practice</h1><p>{selectedTopic}</p></div>
        </div>
        <div className="quiz-progress">
          <div className="quiz-progress-bar">
            <div className="quiz-progress-bar-fill" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
          </div>
          <span className="quiz-progress-text">{currentQ + 1}/{questions.length}</span>
        </div>
        <div className="quiz-card">
          <span className={`quiz-difficulty ${current.difficulty.toLowerCase()}`}>{current.difficulty}</span>
          <p className="quiz-question">{current.question}</p>
          <div className="quiz-options">
            {current.options.map((opt, idx) => {
              let cls = 'quiz-option';
              if (showAnswer) {
                if (idx === current.answer) cls += ' correct';
                else if (idx === selectedAnswer) cls += ' wrong';
              } else if (idx === selectedAnswer) cls += ' selected';
              return (
                <button key={idx} className={cls} onClick={() => handleAnswer(idx)}>
                  <span className="quiz-option-letter">{optionLetters[idx]}</span>{opt}
                </button>
              );
            })}
          </div>
        </div>
        <div className="quiz-actions">
          {!showAnswer ? (
            <button className="btn btn-primary" onClick={submitAnswer} disabled={selectedAnswer === null}>Submit Answer</button>
          ) : (
            <button className="btn btn-primary" onClick={nextQuestion}>
              {currentQ + 1 >= questions.length ? 'See Results' : 'Next Question'}<ChevronRight size={15} />
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── SETUP ───
  return (
    <>
      <div className="page-header">
        <div><h1>Practice</h1><p>AI-generated adaptive questions tailored to your level</p></div>
      </div>
      <div className="practice-setup">
        <h3>Select Topic</h3>
        <select className="practice-select" value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)}>
          <option value="">Choose a topic to practice</option>
          {topics.map((t, i) => <option key={t.id || i} value={t.title}>{t.title}</option>)}
        </select>

        {/* Show question count for selected topic */}
        {selectedTopic && (
          <div style={{ margin: '12px 0', padding: '12px 16px', background: '#16162a', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, color: '#8b8ba3' }}>
                {hasQuestions
                  ? `✅ ${(allQuestions[selectedTopic] || []).length} questions available`
                  : '⚠️ No questions for this topic yet'}
              </span>
              <button
                className="btn btn-primary"
                style={{ padding: '6px 14px', fontSize: 12 }}
                onClick={handleGenerateQuestions}
                disabled={generating}
              >
                {generating
                  ? <><Loader size={12} style={{ animation: 'spin 1s linear infinite' }} /> Generating...</>
                  : <><Sparkles size={12} /> {hasQuestions ? 'Generate More' : 'Generate Questions'}</>}
              </button>
            </div>
            {genError && <p style={{ color: '#ef4444', fontSize: 12, marginTop: 8 }}>{genError}</p>}
          </div>
        )}

        <div className="option-group">
          <h3>Difficulty</h3>
          <div className="option-buttons">
            {difficultyOptions.map(d => (
              <button key={d} className={`option-btn${difficulty === d ? (d === 'Adaptive' ? ' adaptive-active' : ' active') : ''}`} onClick={() => setDifficulty(d)}>
                {d === 'Adaptive' && '🎯 '}{d}
              </button>
            ))}
          </div>
        </div>

        <div className="option-group">
          <h3>Questions</h3>
          <div className="option-buttons">
            {questionCounts.map(c => (
              <button key={c} className={`option-btn${questionCount === c ? ' active' : ''}`} onClick={() => setQuestionCount(c)}>{c}</button>
            ))}
          </div>
        </div>

        <button className="start-practice-btn" onClick={startPractice} disabled={!hasQuestions}>
          <Sparkles size={16} /> Start Practice <ArrowRight size={16} />
        </button>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
