import { useState, useEffect, useRef, useCallback } from 'react';
import { Users, Plus, DoorOpen, Clock, BookOpen, Loader, X, Send, Trophy, Play, Pause, RotateCcw, Eraser } from 'lucide-react';
import { fetchStudyRooms, createStudyRoom, joinStudyRoom } from '../api';

export default function StudyRooms() {
  const [rooms, setRooms] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newRoom, setNewRoom] = useState({ name: '', subject: '', description: '' });
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(null);
  const [activeRoom, setActiveRoom] = useState(null);

  useEffect(() => {
    fetchStudyRooms().then(r => { if (r && r.length > 0) setRooms(r); }).catch(() => {});
  }, []);

  const handleCreate = async () => {
    if (!newRoom.name.trim() || !newRoom.subject.trim()) return;
    setCreating(true);
    try {
      await createStudyRoom(newRoom.name, newRoom.subject, newRoom.description);
      const updated = await fetchStudyRooms();
      if (updated && updated.length > 0) setRooms(updated);
      setNewRoom({ name: '', subject: '', description: '' });
      setShowCreate(false);
    } catch (e) { console.error(e); }
    setCreating(false);
  };

  const handleJoin = async (room) => {
    setJoining(room.id);
    try {
      await joinStudyRoom(room.id);
      const updated = await fetchStudyRooms();
      if (updated && updated.length > 0) setRooms(updated);
      setActiveRoom(room);
    } catch (e) { console.error(e); }
    setJoining(null);
  };

  const handleLeave = () => {
    setActiveRoom(null);
  };

  const subjectColors = {
    'Computer Science': 'purple', 'Database Systems': 'green',
    'Operating Systems': 'orange', 'Computer Networks': 'blue',
    'Software Engineering': 'purple', 'Cloud Computing': 'blue',
  };

  // If inside a room, show the room interior
  if (activeRoom) {
    return <RoomInterior room={activeRoom} onLeave={handleLeave} />;
  }

  return (
    <>
      <div className="page-header">
        <div><h1>Study Rooms</h1><p>Collaborate and learn together with peers</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          <Plus size={14} /> Create Room
        </button>
      </div>

      {showCreate && (
        <div className="room-create-form">
          <h3>Create New Study Room</h3>
          <div className="room-form-grid">
            <div>
              <label>Room Name</label>
              <input type="text" placeholder="e.g., GATE CSE Study Group" value={newRoom.name} onChange={e => setNewRoom({ ...newRoom, name: e.target.value })} />
            </div>
            <div>
              <label>Subject</label>
              <input type="text" placeholder="e.g., Computer Science" value={newRoom.subject} onChange={e => setNewRoom({ ...newRoom, subject: e.target.value })} />
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <label>Description</label>
              <input type="text" placeholder="Brief description of this study room..." value={newRoom.description} onChange={e => setNewRoom({ ...newRoom, description: e.target.value })} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={handleCreate} disabled={creating}>
              {creating ? <><Loader size={14} className="spin" /> Creating...</> : <><Plus size={14} /> Create Room</>}
            </button>
          </div>
        </div>
      )}

      <div className="rooms-grid">
        {rooms.map(room => {
          const color = subjectColors[room.subject] || 'purple';
          const pct = Math.round((room.members / room.max_members) * 100);
          return (
            <div key={room.id} className="room-card">
              <div className="room-card-header">
                <div className={`room-icon ${color}`}><BookOpen size={20} /></div>
                <div className="room-info">
                  <h3>{room.name}</h3>
                  <span className="room-subject">{room.subject}</span>
                </div>
              </div>
              {room.description && <p className="room-description">{room.description}</p>}
              <div className="room-stats">
                <div className="room-stat"><Users size={14} /><span>{room.members}/{room.max_members} members</span></div>
                <div className="room-stat"><Clock size={14} /><span>Active</span></div>
              </div>
              <div className="room-capacity">
                <div className="room-capacity-bar">
                  <div className="room-capacity-fill" style={{ width: `${pct}%`, background: pct > 80 ? 'var(--accent-orange)' : 'var(--accent-green)' }} />
                </div>
                <span>{pct}% full</span>
              </div>
              <button
                className="btn btn-primary room-join-btn"
                onClick={() => handleJoin(room)}
                disabled={joining === room.id || room.members >= room.max_members}
              >
                {joining === room.id ? <Loader size={14} className="spin" /> : <DoorOpen size={14} />}
                {room.members >= room.max_members ? 'Room Full' : 'Join Room'}
              </button>
            </div>
          );
        })}
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .spin { animation: spin 1s linear infinite; }
      `}</style>
    </>
  );
}


/* ═══════════════════════════════════════════
   ROOM INTERIOR COMPONENT
   ═══════════════════════════════════════════ */
function RoomInterior({ room, onLeave }) {
  return (
    <div className="room-interior">
      {/* Header */}
      <div className="room-interior-header">
        <div className="room-interior-info">
          <h2>{room.name}</h2>
          <span>{room.subject} • {room.members} members</span>
        </div>
        <button className="btn btn-outline room-leave-btn" onClick={onLeave}>
          <X size={14} /> Leave Room
        </button>
      </div>

      {/* Main Layout */}
      <div className="room-interior-layout">
        {/* Left: Whiteboard */}
        <div className="room-interior-main">
          <Whiteboard />
        </div>

        {/* Right: Timer + Leaderboard + Chat */}
        <div className="room-interior-sidebar">
          <PomodoroTimer />
          <Leaderboard members={room.members} />
          <GroupChat roomName={room.name} />
        </div>
      </div>
    </div>
  );
}


/* ═══════════════════════════════════════════
   WHITEBOARD COMPONENT
   ═══════════════════════════════════════════ */
function Whiteboard() {
  const canvasRef = useRef(null);
  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState('#a855f7');
  const [lineWidth, setLineWidth] = useState(3);
  const lastPos = useRef(null);

  const colors = ['#ef4444', '#f97316', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#facc15', '#ffffff'];

  const getPos = useCallback((e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    if (e.touches) {
      return { x: (e.touches[0].clientX - rect.left) * scaleX, y: (e.touches[0].clientY - rect.top) * scaleY };
    }
    return { x: (e.clientX - rect.left) * scaleX, y: (e.clientY - rect.top) * scaleY };
  }, []);

  const startDraw = useCallback((e) => {
    e.preventDefault();
    setDrawing(true);
    lastPos.current = getPos(e);
  }, [getPos]);

  const draw = useCallback((e) => {
    if (!drawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const pos = getPos(e);
    ctx.beginPath();
    ctx.moveTo(lastPos.current.x, lastPos.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPos.current = pos;
  }, [drawing, color, lineWidth, getPos]);

  const stopDraw = useCallback(() => {
    setDrawing(false);
    lastPos.current = null;
  }, []);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas.width = canvas.offsetWidth * 2;
    canvas.height = canvas.offsetHeight * 2;
  }, []);

  return (
    <div className="wb-container">
      <div className="wb-toolbar">
        <span className="wb-title">Shared Whiteboard</span>
        <div className="wb-colors">
          {colors.map(c => (
            <button
              key={c}
              className={`wb-color-btn${color === c ? ' active' : ''}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
            />
          ))}
        </div>
        <button className="wb-clear-btn" onClick={clearCanvas}><Eraser size={14} /> Clear</button>
      </div>
      <canvas
        ref={canvasRef}
        className="wb-canvas"
        onMouseDown={startDraw}
        onMouseMove={draw}
        onMouseUp={stopDraw}
        onMouseLeave={stopDraw}
        onTouchStart={startDraw}
        onTouchMove={draw}
        onTouchEnd={stopDraw}
      />
    </div>
  );
}


/* ═══════════════════════════════════════════
   POMODORO TIMER COMPONENT
   ═══════════════════════════════════════════ */
function PomodoroTimer() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(t => {
          if (t <= 1) { setRunning(false); return 0; }
          return t - 1;
        });
      }, 1000);
    }
    return () => clearInterval(intervalRef.current);
  }, [running, timeLeft]);

  const toggleTimer = () => setRunning(!running);
  const resetTimer = () => { setRunning(false); setTimeLeft(25 * 60); };

  const mins = Math.floor(timeLeft / 60);
  const secs = timeLeft % 60;
  const pct = ((25 * 60 - timeLeft) / (25 * 60)) * 100;
  const circumference = 2 * Math.PI * 54;
  const dashOffset = circumference - (pct / 100) * circumference;

  return (
    <div className="pomo-card">
      <h4>🍅 Pomodoro Timer</h4>
      <div className="pomo-circle-wrap">
        <svg className="pomo-svg" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
          <circle cx="60" cy="60" r="54" fill="none" stroke="var(--accent-purple)" strokeWidth="6"
            strokeDasharray={circumference} strokeDashoffset={dashOffset}
            strokeLinecap="round" transform="rotate(-90 60 60)"
            style={{ transition: 'stroke-dashoffset 0.5s ease' }}
          />
        </svg>
        <div className="pomo-time">{String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}</div>
      </div>
      <div className="pomo-actions">
        <button className="btn btn-primary pomo-btn" onClick={toggleTimer}>
          {running ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Start</>}
        </button>
        <button className="pomo-reset" onClick={resetTimer}><RotateCcw size={16} /></button>
      </div>
    </div>
  );
}


/* ═══════════════════════════════════════════
   LEADERBOARD COMPONENT
   ═══════════════════════════════════════════ */
function Leaderboard({ members }) {
  const leaderData = [
    { name: 'You', points: 0, medal: '🥇' },
    { name: 'Student 2', points: 0, medal: '🥈' },
    { name: 'Student 3', points: 0, medal: '🥉' },
  ];

  return (
    <div className="lb-card">
      <h4><Trophy size={16} /> Leaderboard</h4>
      <div className="lb-list">
        {leaderData.slice(0, Math.min(members, 3)).map((m, i) => (
          <div key={i} className="lb-row">
            <span className="lb-medal">{m.medal}</span>
            <span className="lb-name">{m.name}</span>
            <span className="lb-pts">{m.points}pts</span>
          </div>
        ))}
      </div>
    </div>
  );
}


/* ═══════════════════════════════════════════
   GROUP CHAT COMPONENT
   ═══════════════════════════════════════════ */
function GroupChat({ roomName }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { sender: 'You', text: input.trim(), time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
    setInput('');
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') sendMessage();
  };

  return (
    <div className="gc-card">
      <h4>Group Chat</h4>
      <div className="gc-messages">
        {messages.length === 0 ? (
          <div className="gc-empty">No messages yet...</div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className="gc-msg">
              <strong>{m.sender}</strong>
              <span className="gc-msg-time">{m.time}</span>
              <p>{m.text}</p>
            </div>
          ))
        )}
        <div ref={chatEndRef} />
      </div>
      <div className="gc-input-bar">
        <input type="text" placeholder="Message..." value={input} onChange={e => setInput(e.target.value)} onKeyDown={handleKey} />
        <button className="gc-send-btn" onClick={sendMessage} disabled={!input.trim()}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
