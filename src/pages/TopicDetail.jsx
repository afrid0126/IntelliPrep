import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Play, Loader, Sparkles } from 'lucide-react';
import { fetchTopicDetail, fetchPracticeQuestions } from '../api';

export default function TopicDetail() {
  const { title } = useParams();
  const navigate = useNavigate();
  const [topic, setTopic] = useState(null);
  const [loading, setLoading] = useState(true);
  const [questionCount, setQuestionCount] = useState(0);

  useEffect(() => {
    async function load() {
      const decodedTitle = decodeURIComponent(title);
      const [t, q] = await Promise.all([
        fetchTopicDetail(decodedTitle),
        fetchPracticeQuestions(decodedTitle),
      ]);
      if (t) setTopic(t);
      if (q && q[decodedTitle]) setQuestionCount(q[decodedTitle].length);
      setLoading(false);
    }
    load();
  }, [title]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300 }}>
        <Loader size={28} style={{ color: '#7c3aed', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!topic) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <h2>Topic not found</h2>
        <button className="btn btn-primary" onClick={() => navigate('/topics')} style={{ marginTop: 16 }}>
          <ArrowLeft size={15} /> Back to Topics
        </button>
      </div>
    );
  }

  // Simple markdown-like rendering
  const renderContent = (text) => {
    if (!text) return <p style={{ color: '#8b8ba3', fontStyle: 'italic' }}>No study content available yet. Re-upload your materials to generate study notes.</p>;

    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <br key={i} />;
      if (trimmed.startsWith('## ')) return <h3 key={i} style={{ color: '#c4b5fd', marginTop: 20, marginBottom: 8, fontSize: 17, fontWeight: 700 }}>{trimmed.slice(3)}</h3>;
      if (trimmed.startsWith('# ')) return <h2 key={i} style={{ color: '#7c3aed', marginTop: 24, marginBottom: 10, fontSize: 20, fontWeight: 700 }}>{trimmed.slice(2)}</h2>;
      if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
        const bulletText = trimmed.slice(2);
        return (
          <div key={i} style={{ display: 'flex', gap: 10, marginBottom: 6, paddingLeft: 8 }}>
            <span style={{ color: '#7c3aed', flexShrink: 0 }}>•</span>
            <span style={{ color: '#c8c8d8', fontSize: 14, lineHeight: 1.7 }} dangerouslySetInnerHTML={{ __html: bulletText.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e0d4ff">$1</strong>') }} />
          </div>
        );
      }
      return <p key={i} style={{ color: '#c8c8d8', fontSize: 14, lineHeight: 1.8, marginBottom: 8 }} dangerouslySetInnerHTML={{ __html: trimmed.replace(/\*\*(.*?)\*\*/g, '<strong style="color:#e0d4ff">$1</strong>') }} />;
    });
  };

  const statusColor = {
    'Not Started': '#5a5a72',
    'Learning': '#eab308',
    'Revision': '#f97316',
    'Mastered': '#22c55e',
  };

  return (
    <>
      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-outline" onClick={() => navigate('/topics')} style={{ padding: '8px 12px' }}>
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1>{topic.title}</h1>
            <p>{topic.subject}</p>
          </div>
        </div>
      </div>

      {/* Topic stats */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <div className="stat-card" style={{ flex: '1 1 150px', minWidth: 150 }}>
          <div>
            <div className="stat-card-label">Status</div>
            <div className="stat-card-value" style={{ color: statusColor[topic.status] || '#fff', fontSize: 18 }}>{topic.status}</div>
          </div>
        </div>
        <div className="stat-card" style={{ flex: '1 1 150px', minWidth: 150 }}>
          <div>
            <div className="stat-card-label">Mastery</div>
            <div className="stat-card-value" style={{ fontSize: 18 }}>{topic.mastery}%</div>
          </div>
        </div>
        <div className="stat-card" style={{ flex: '1 1 150px', minWidth: 150 }}>
          <div>
            <div className="stat-card-label">Questions Attempted</div>
            <div className="stat-card-value" style={{ fontSize: 18 }}>{topic.questions_attempted}</div>
          </div>
        </div>
        <div className="stat-card" style={{ flex: '1 1 150px', minWidth: 150 }}>
          <div>
            <div className="stat-card-label">Correct</div>
            <div className="stat-card-value" style={{ color: '#22c55e', fontSize: 18 }}>{topic.correct}</div>
          </div>
        </div>
      </div>

      {/* Study Content */}
      <div style={{
        background: '#12122280',
        border: '1px solid rgba(124,58,237,0.15)',
        borderRadius: 16,
        padding: '28px 32px',
        marginBottom: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <BookOpen size={20} style={{ color: '#7c3aed' }} />
          <h2 style={{ margin: 0, fontSize: 18 }}>Study Material</h2>
        </div>
        <div style={{ maxWidth: 800 }}>
          {renderContent(topic.content)}
        </div>
      </div>

      {/* Start Test Button */}
      <div style={{
        background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(99,102,241,0.1))',
        border: '1px solid rgba(124,58,237,0.25)',
        borderRadius: 16,
        padding: '24px 32px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 16,
      }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>Ready to test your knowledge?</h3>
          <p style={{ margin: 0, color: '#8b8ba3', fontSize: 13 }}>
            {questionCount > 0
              ? `${questionCount} practice questions available for this topic`
              : 'Practice questions will be generated when you start'}
          </p>
        </div>
        <button
          className="start-practice-btn"
          onClick={() => navigate('/practice')}
          style={{ margin: 0 }}
        >
          <Sparkles size={16} /> Start Test <Play size={16} />
        </button>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
