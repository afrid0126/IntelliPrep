import { useState, useEffect } from 'react';
import { BookOpen, Globe, Target, Brain, FileSearch, Flame, Check } from 'lucide-react';
import { fetchDashboard, fetchTopics, fetchQuizResults } from '../api';
import { dashboardData as fallbackDashboard, topics as fallbackTopics } from '../data/sampleData';
import { useNavigate } from 'react-router-dom';

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function Dashboard() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(fallbackDashboard);
  const [topics, setTopics] = useState(fallbackTopics);
  const [quizHistory, setQuizHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [d, t, q] = await Promise.all([fetchDashboard(), fetchTopics(), fetchQuizResults()]);
        if (d && d.total_topics > 0) setDashboard(d);
        if (t && t.length > 0) setTopics(t);
        if (q && q.length > 0) setQuizHistory(q);
      } catch (e) {
        console.log("API not available, using sample data");
      }
      setLoading(false);
    }
    load();
  }, []);

  const topFiveTopics = topics.slice(0, 5);
  const streakDays = dashboard.streak_days || 0;
  const streakActive = dayLabels.map((_, i) => i < streakDays);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Dashboard</h1>
          <p>Your AI-powered learning command center</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/practice')}>
          <Target size={15} />
          Quick Practice
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Topics</div>
            <div className="stat-card-value">{dashboard.total_topics}</div>
            <div className="stat-card-sub">{topics.filter(t => t.status === 'Mastered').length} mastered</div>
            <div className="stat-card-change positive">+12% vs last week</div>
          </div>
          <div className="stat-card-icon purple"><BookOpen size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Questions Solved</div>
            <div className="stat-card-value">{dashboard.questions_solved}</div>
            <div className="stat-card-sub">Total attempted</div>
            <div className="stat-card-change positive">+8% vs last week</div>
          </div>
          <div className="stat-card-icon green"><Globe size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Accuracy</div>
            <div className="stat-card-value">{dashboard.accuracy}%</div>
            <div className="stat-card-sub">Overall average</div>
            <div className={`stat-card-change ${dashboard.accuracy >= 50 ? 'positive' : 'negative'}`}>
              {dashboard.accuracy >= 50 ? '+' : ''}{dashboard.accuracy >= 50 ? '5' : '-3'}% vs last week
            </div>
          </div>
          <div className="stat-card-icon orange"><Target size={20} /></div>
        </div>
        <div className="stat-card">
          <div>
            <div className="stat-card-label">Quiz Sessions</div>
            <div className="stat-card-value">{dashboard.quiz_sessions}</div>
            <div className="stat-card-sub">Completed</div>
            <div className="stat-card-change positive">+15% vs last week</div>
          </div>
          <div className="stat-card-icon blue"><Flame size={20} /></div>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="feature-cards">
        <div className="feature-card" onClick={() => navigate('/mentor')}>
          <div className="feature-card-icon purple"><Brain size={20} /></div>
          <div className="feature-card-info"><h4>AI Mentor</h4><span>Personal tutor</span></div>
        </div>
        <div className="feature-card" onClick={() => navigate('/pyq')}>
          <div className="feature-card-icon orange"><FileSearch size={20} /></div>
          <div className="feature-card-info"><h4>PYQ Intelligence</h4><span>Pattern analysis</span></div>
        </div>
        <div className="feature-card" onClick={() => navigate('/study-rooms')}>
          <div className="feature-card-icon green"><Globe size={20} /></div>
          <div className="feature-card-info"><h4>Study Rooms</h4><span>Learn together</span></div>
        </div>
        <div className="feature-card" onClick={() => navigate('/flashcards')}>
          <div className="feature-card-icon blue"><Target size={20} /></div>
          <div className="feature-card-info"><h4>Flash Cards</h4><span>Quick revision</span></div>
        </div>
      </div>

      {/* Streak + Topic Progress */}
      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="streak-section">
          <div className="streak-header">
            <h3>Study Streak</h3>
            <div className="streak-badge"><Flame size={16} />{streakDays} days</div>
          </div>
          <div className="streak-days">
            {dayLabels.map((d, i) => (
              <div className="streak-day" key={i}>
                <div className={`streak-circle ${streakActive[i] ? 'active' : 'inactive'}`}>
                  {streakActive[i] && <Check size={14} />}
                </div>
                <span className="streak-day-label">{d}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="topic-progress-section">
          <h3>Topic Progress</h3>
          {topFiveTopics.map((t, i) => (
            <div className="topic-progress-item" key={t.id || i}>
              <span className="topic-progress-name">{t.title}</span>
              <div className="topic-progress-bar-container">
                <div className="topic-progress-bar" style={{ width: `${t.mastery}%` }} />
              </div>
              <span className={`topic-progress-status ${t.status.toLowerCase().replace(' ', '-')}`}>{t.status}</span>
              <span className="topic-progress-pct">{t.mastery}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity + Forgetting Curve */}
      <div className="grid-2">
        <div className="recent-activity">
          <h3>Recent Activity</h3>
          {quizHistory.length > 0 ? quizHistory.slice(0, 5).map((q, i) => (
            <div className="activity-item" key={i}>
              <div className="activity-icon"><Globe size={16} /></div>
              <div className="activity-info">
                <h4>{q.topic_title}</h4>
                <span>{q.correct_answers}/{q.total_questions} correct • {q.score}%</span>
              </div>
              <span className="activity-time">{q.completed_at ? new Date(q.completed_at).toLocaleDateString() : ''}</span>
            </div>
          )) : (
            <>
              <div className="activity-item">
                <div className="activity-icon"><Globe size={16} /></div>
                <div className="activity-info">
                  <h4>No quiz activity yet</h4>
                  <span>Upload materials and start practicing!</span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="forgetting-curve">
          <div className="forgetting-curve-header">
            <h3>Forgetting Curve <span className="ebbinghaus-badge">Ebbinghaus</span></h3>
            <a href="#" className="revise-link">Revise →</a>
          </div>
          {topFiveTopics.filter(t => t.status === 'Learning' || t.status === 'Revision').slice(0, 3).map((t, i) => (
            <div className="forgetting-item" key={i}>
              <div className="forgetting-item-left">
                <h4>{t.title}</h4>
                <div className="forgetting-bar">
                  <div className={`forgetting-bar-fill ${t.mastery > 60 ? 'green' : t.mastery > 30 ? 'orange' : 'red'}`}
                    style={{ width: `${Math.max(t.mastery, 20)}%` }} />
                </div>
              </div>
              <div className="forgetting-item-right">
                <span className="days-badge">1d</span>
                <span className="retained">{Math.max(t.mastery, 20)}% retained</span>
                <span className="revise-badge soon">Revise Soon</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
