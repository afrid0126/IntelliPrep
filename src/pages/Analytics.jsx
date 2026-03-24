import { useState, useEffect } from 'react';
import { BarChart3, PieChart, TrendingUp, Clock } from 'lucide-react';
import { fetchDashboard, fetchTopics, fetchQuizResults } from '../api';
import { dashboardData as fallbackDashboard, topics as fallbackTopics } from '../data/sampleData';

export default function Analytics() {
  const [dashboard, setDashboard] = useState(fallbackDashboard);
  const [topics, setTopics] = useState(fallbackTopics);
  const [quizResults, setQuizResults] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [d, t, q] = await Promise.all([fetchDashboard(), fetchTopics(), fetchQuizResults()]);
        if (d && d.total_topics > 0) setDashboard(d);
        if (t && t.length > 0) setTopics(t);
        if (q) setQuizResults(q);
      } catch (e) {
        console.log("API not available, using sample data");
      }
    }
    load();
  }, []);

  const masteredCount = topics.filter(t => t.status === 'Mastered').length;
  const learningCount = topics.filter(t => t.status === 'Learning').length;
  const notStartedCount = topics.filter(t => t.status === 'Not Started').length;
  const revisionCount = topics.filter(t => t.status === 'Revision').length;
  const totalAttempted = topics.reduce((s, t) => s + (t.questions_attempted || 0), 0);
  const totalCorrect = topics.reduce((s, t) => s + (t.correct || 0), 0);

  return (
    <>
      <div className="page-header">
        <div><h1>Analytics</h1><p>Track your learning progress and performance</p></div>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div><div className="stat-card-label">Total Questions</div><div className="stat-card-value">{totalAttempted}</div></div>
          <div className="stat-card-icon purple"><BarChart3 size={20} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-card-label">Correct Answers</div><div className="stat-card-value">{totalCorrect}</div></div>
          <div className="stat-card-icon green"><TrendingUp size={20} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-card-label">Overall Accuracy</div><div className="stat-card-value">{totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 100) : 0}%</div></div>
          <div className="stat-card-icon orange"><PieChart size={20} /></div>
        </div>
        <div className="stat-card">
          <div><div className="stat-card-label">Quiz Sessions</div><div className="stat-card-value">{quizResults.length || dashboard.quiz_sessions}</div></div>
          <div className="stat-card-icon blue"><Clock size={20} /></div>
        </div>
      </div>

      <div className="analytics-grid">
        <div className="analytics-card">
          <h3>Topic Distribution</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 16 }}>
            {[
              { label: 'Mastered', count: masteredCount, color: '#22c55e' },
              { label: 'Revision', count: revisionCount, color: '#f97316' },
              { label: 'Learning', count: learningCount, color: '#eab308' },
              { label: 'Not Started', count: notStartedCount, color: '#5a5a72' },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: item.color, flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: 13, color: '#8b8ba3' }}>{item.label}</span>
                <span style={{ fontSize: 18, fontWeight: 700 }}>{item.count}</span>
                <div style={{ width: 100, height: 6, background: '#1e1e30', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ width: `${topics.length > 0 ? (item.count / topics.length) * 100 : 0}%`, height: '100%', background: item.color, borderRadius: 3 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="analytics-card">
          <h3>Performance by Topic</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
            {topics.filter(t => (t.questions_attempted || 0) > 0).map((t, i) => {
              const pct = Math.round((t.correct / t.questions_attempted) * 100);
              return (
                <div key={t.id || i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                    <span style={{ color: '#8b8ba3' }}>{t.title}</span>
                    <span style={{ fontWeight: 600 }}>{pct}%</span>
                  </div>
                  <div style={{ height: 5, background: '#1e1e30', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: pct >= 70 ? '#22c55e' : pct >= 40 ? '#eab308' : '#ef4444', borderRadius: 3 }} />
                  </div>
                </div>
              );
            })}
            {topics.filter(t => (t.questions_attempted || 0) > 0).length === 0 && (
              <p style={{ color: '#5a5a72', fontSize: 13 }}>No quiz data yet. Complete some practice sessions!</p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
