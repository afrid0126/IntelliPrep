import { useState, useEffect } from 'react';
import { FileSearch, TrendingUp, BarChart3, Target, Lightbulb, Loader, AlertTriangle } from 'lucide-react';
import { fetchTopics, fetchPYQAnalysis } from '../api';
import { topics as fallbackTopics } from '../data/sampleData';

export default function PYQIntelligence() {
  const [topics, setTopics] = useState(fallbackTopics);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchTopics().then(t => { if (t && t.length > 0) setTopics(t); }).catch(() => {});
  }, []);

  const handleAnalyze = async () => {
    if (!selectedTopic) return;
    setLoading(true);
    setError(null);
    setAnalysis(null);
    try {
      const res = await fetchPYQAnalysis(selectedTopic);
      setAnalysis(res.analysis);
    } catch (e) {
      setError(e.message || 'Failed to analyze');
    }
    setLoading(false);
  };

  const importanceBars = (score) => {
    return Array.from({ length: 10 }, (_, i) => (
      <div key={i} className={`pyq-bar ${i < score ? 'active' : ''}`} />
    ));
  };

  const frequencyColors = { High: 'var(--accent-green)', Medium: 'var(--accent-orange)', Low: 'var(--accent-red)' };
  const trendIcons = { Increasing: '📈', Stable: '➡️', Decreasing: '📉' };

  return (
    <>
      <div className="page-header">
        <div><h1>PYQ Intelligence</h1><p>AI-powered analysis of previous year question patterns</p></div>
      </div>

      <div className="pyq-setup">
        <h3><FileSearch size={18} /> Analyze Topic Patterns</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>
          Select a topic to get AI-powered insights on exam frequency, question types, and preparation tips.
        </p>
        <div className="pyq-controls">
          <select className="practice-select" value={selectedTopic} onChange={e => setSelectedTopic(e.target.value)} style={{ marginBottom: 0, flex: 1 }}>
            <option value="">Choose a topic to analyze</option>
            {topics.map((t, i) => <option key={t.id || i} value={t.title}>{t.title}</option>)}
          </select>
          <button className="btn btn-primary" onClick={handleAnalyze} disabled={!selectedTopic || loading}>
            {loading ? <><Loader size={14} className="spin" /> Analyzing...</> : <><FileSearch size={14} /> Analyze PYQ</>}
          </button>
        </div>
        {error && <p style={{ color: 'var(--accent-red)', fontSize: 13, marginTop: 12 }}><AlertTriangle size={14} /> {error}</p>}
      </div>

      {analysis && (
        <div className="pyq-results">
          <h3 className="pyq-results-title">Analysis: {selectedTopic}</h3>

          <div className="pyq-overview-cards">
            <div className="pyq-overview-card">
              <div className="pyq-overview-icon" style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--accent-purple-light)' }}>
                <BarChart3 size={20} />
              </div>
              <div>
                <span className="pyq-overview-label">Frequency</span>
                <strong style={{ color: frequencyColors[analysis.frequency] || '#fff' }}>{analysis.frequency}</strong>
              </div>
            </div>
            <div className="pyq-overview-card">
              <div className="pyq-overview-icon" style={{ background: 'var(--accent-green-bg)', color: 'var(--accent-green)' }}>
                <Target size={20} />
              </div>
              <div>
                <span className="pyq-overview-label">Importance</span>
                <strong>{analysis.importance}/10</strong>
              </div>
            </div>
            <div className="pyq-overview-card">
              <div className="pyq-overview-icon" style={{ background: 'var(--accent-orange-bg)', color: 'var(--accent-orange)' }}>
                <TrendingUp size={20} />
              </div>
              <div>
                <span className="pyq-overview-label">Trend</span>
                <strong>{trendIcons[analysis.trend] || ''} {analysis.trend}</strong>
              </div>
            </div>
          </div>

          <div className="pyq-importance-section">
            <span>Importance Score</span>
            <div className="pyq-importance-bars">{importanceBars(analysis.importance)}</div>
          </div>

          <div className="pyq-detail-grid">
            <div className="pyq-detail-card">
              <h4>📝 Common Question Types</h4>
              <ul>
                {(analysis.common_question_types || []).map((q, i) => <li key={i}>{q}</li>)}
              </ul>
            </div>
            <div className="pyq-detail-card">
              <h4>🎯 Key Focus Areas</h4>
              <ul>
                {(analysis.key_areas || []).map((a, i) => <li key={i}>{a}</li>)}
              </ul>
            </div>
          </div>

          <div className="pyq-prediction">
            <h4><Lightbulb size={16} /> Prediction for Upcoming Exams</h4>
            <p>{analysis.prediction}</p>
          </div>

          <div className="pyq-tips">
            <h4>💡 Preparation Tips</h4>
            <div className="pyq-tips-list">
              {(analysis.tips || []).map((tip, i) => (
                <div key={i} className="pyq-tip">
                  <span className="pyq-tip-number">{i + 1}</span>
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </>
  );
}
