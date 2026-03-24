import { useState, useEffect } from 'react';
import { Search, Plus, Play, X, Loader } from 'lucide-react';
import { fetchTopics, addTopic } from '../api';
import { topics as fallbackTopics } from '../data/sampleData';
import { useNavigate } from 'react-router-dom';

const filters = ['All', 'Not Started', 'Learning', 'Revision', 'Mastered'];

export default function Topics() {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [topics, setTopics] = useState(fallbackTopics);
  const [showModal, setShowModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const loadTopics = () => {
    fetchTopics().then(t => { if (t && t.length > 0) setTopics(t); }).catch(() => {});
  };

  useEffect(() => { loadTopics(); }, []);

  const filteredTopics = topics.filter(t => {
    const matchFilter = filter === 'All' || t.status === filter;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const handleAddTopic = async () => {
    if (!newTitle.trim() || !newSubject.trim()) return;
    setAdding(true);
    setError(null);
    try {
      await addTopic(newTitle.trim(), newSubject.trim());
      setNewTitle('');
      setNewSubject('');
      setShowModal(false);
      // Reload topics
      const t = await fetchTopics();
      if (t && t.length > 0) setTopics(t);
    } catch (err) {
      setError(err.message || 'Failed to add topic');
    }
    setAdding(false);
  };

  const statusClass = (s) => s.toLowerCase().replace(' ', '-');

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Topics</h1>
          <p>Manage your study topics and track mastery</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}><Plus size={15} /> Add Topic</button>
      </div>

      {/* Add Topic Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add New Topic</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Topic Title</label>
                <input
                  type="text"
                  placeholder="e.g. Data Structures"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="form-group">
                <label>Subject</label>
                <input
                  type="text"
                  placeholder="e.g. Computer Science"
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                />
              </div>
              {error && <p style={{ color: '#ef4444', fontSize: 13 }}>{error}</p>}
            </div>
            <div className="modal-actions">
              <button className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAddTopic} disabled={adding || !newTitle.trim() || !newSubject.trim()}>
                {adding ? <><Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> Adding...</> : <><Plus size={14} /> Add Topic</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="topics-filter-bar">
        <div className="topics-search">
          <Search size={16} />
          <input type="text" placeholder="Search topics..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div className="filter-tabs">
          {filters.map(f => (
            <button key={f} className={`filter-tab${filter === f ? ' active' : ''}`} onClick={() => setFilter(f)}>{f}</button>
          ))}
        </div>
      </div>

      <div className="grid-3">
        {filteredTopics.map((t, i) => (
          <div className="topic-card" key={t.id || i}>
            <span className={`topic-card-status ${statusClass(t.status)}`}>{t.status}</span>
            <h3>{t.title}</h3>
            <p className="topic-card-subject">{t.subject}</p>
            <div className="topic-card-mastery"><span>Mastery</span><span>{t.mastery}%</span></div>
            <div className="mastery-bar"><div className="mastery-bar-fill" style={{ width: `${t.mastery}%` }} /></div>
            <div className="topic-card-stats">
              <span>{t.questions_attempted} questions attempted</span>
              <span>{t.correct} correct</span>
            </div>
            <button className="btn-practice" onClick={() => navigate(`/topics/${encodeURIComponent(t.title)}`)}>
              <Play size={14} /> Study & Practice
            </button>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .modal-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(0,0,0,0.6); backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center; z-index: 1000;
        }
        .modal-content {
          background: #16162a; border: 1px solid rgba(124,58,237,0.3);
          border-radius: 16px; padding: 0; width: 420px; max-width: 90vw;
          box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        }
        .modal-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 20px 24px; border-bottom: 1px solid rgba(255,255,255,0.06);
        }
        .modal-header h3 { margin: 0; font-size: 16px; }
        .modal-close {
          background: none; border: none; color: #8b8ba3; cursor: pointer;
          padding: 4px; border-radius: 6px; display: flex;
        }
        .modal-close:hover { color: #fff; background: rgba(255,255,255,0.1); }
        .modal-body { padding: 20px 24px; }
        .form-group { margin-bottom: 16px; }
        .form-group label {
          display: block; font-size: 12px; font-weight: 600; color: #8b8ba3;
          margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px;
        }
        .form-group input {
          width: 100%; padding: 10px 14px; border-radius: 10px;
          border: 1px solid rgba(255,255,255,0.1); background: #0d0d1a;
          color: #fff; font-size: 14px; outline: none; box-sizing: border-box;
        }
        .form-group input:focus { border-color: #7c3aed; }
        .modal-actions {
          padding: 16px 24px; border-top: 1px solid rgba(255,255,255,0.06);
          display: flex; gap: 10px; justify-content: flex-end;
        }
      `}</style>
    </>
  );
}
