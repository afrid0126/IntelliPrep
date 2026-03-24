import { useState, useEffect } from 'react';
import { Sparkles, Check, Loader, ChevronLeft, ChevronRight, Calendar, LayoutGrid } from 'lucide-react';
import { fetchStudyPlan, regenerateStudyPlan, fetchUploads } from '../api';
import { studyPlan as fallbackPlan } from '../data/sampleData';

export default function StudyPlan() {
  const [exam, setExam] = useState('');
  const [duration, setDuration] = useState(14);
  const [hours, setHours] = useState(4);
  const [plan, setPlan] = useState(fallbackPlan);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [viewMode, setViewMode] = useState('calendar'); // 'calendar' or 'grid'

  const loadPlan = () => {
    fetchStudyPlan().then(p => {
      if (p && p.days && p.days.length > 0) setPlan(p);
    }).catch(() => {});
  };

  useEffect(() => {
    loadPlan();
    fetchUploads().then(u => {
      if (u && u.length > 0) {
        setUploads(u);
        setExam(u[0].filename);
      }
    }).catch(() => {});
  }, []);

  const handleGenerate = async () => {
    if (!exam) return;
    setGenerating(true);
    setError(null);
    try {
      await regenerateStudyPlan(exam, parseInt(duration), parseInt(hours));
      const p = await fetchStudyPlan();
      if (p && p.days && p.days.length > 0) setPlan(p);
    } catch (err) {
      setError(err.message || 'Failed to generate plan');
    }
    setGenerating(false);
  };

  const typeClass = (t) => t.toLowerCase();

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Study Plan</h1>
          <p>AI-generated schedules with spaced repetition</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="view-toggle">
            <button className={`view-toggle-btn${viewMode === 'calendar' ? ' active' : ''}`} onClick={() => setViewMode('calendar')}>
              <Calendar size={14} /> Calendar
            </button>
            <button className={`view-toggle-btn${viewMode === 'grid' ? ' active' : ''}`} onClick={() => setViewMode('grid')}>
              <LayoutGrid size={14} /> Grid
            </button>
          </div>
          <button className="btn btn-primary" onClick={handleGenerate} disabled={generating || !exam}>
            {generating ? <Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={15} />}
            {generating ? 'Generating...' : 'Generate Plan'}
          </button>
        </div>
      </div>

      <div className="plan-generator">
        <h3>Generate AI Study Plan</h3>
        <div className="plan-form">
          <div>
            <label>Uploaded Material</label>
            <select value={exam} onChange={e => setExam(e.target.value)}>
              {uploads.length === 0 ? (
                <option value="">No files uploaded yet</option>
              ) : (
                uploads.map((u, i) => (
                  <option key={u.id || i} value={u.filename}>{u.filename}</option>
                ))
              )}
            </select>
          </div>
          <div>
            <label>Duration (days)</label>
            <input type="number" value={duration} onChange={e => setDuration(e.target.value)} />
          </div>
          <div>
            <label>Hours/day</label>
            <input type="number" value={hours} onChange={e => setHours(e.target.value)} />
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleGenerate} disabled={generating || !exam}>
          {generating ? <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} /> : <Sparkles size={14} />}
          {generating ? 'Creating...' : 'Create Plan'}
        </button>
        {error && <p style={{ color: '#ef4444', fontSize: 13, marginTop: 10 }}>{error}</p>}
        {uploads.length === 0 && <p style={{ color: '#8b8ba3', fontSize: 12, marginTop: 10 }}>Upload study materials first to generate a personalized plan.</p>}
      </div>

      {viewMode === 'calendar' ? (
        <StudyCalendar plan={plan} typeClass={typeClass} />
      ) : (
        <div className="plan-grid">
          <div className="plan-grid-header">
            <div>
              <h3>{plan.name}</h3>
              <span>{plan.completed_days || 0}/{plan.total_days || plan.days?.length || 0} days completed • {plan.hours_per_day || 4}h/day</span>
            </div>
            <span className="plan-active-badge">Active</span>
          </div>
          <div className="plan-days">
            {(plan.days || []).map((d, i) => (
              <div className={`plan-day-card${d.completed ? ' completed' : ''}`} key={i}>
                <div className="plan-day-card-header">
                  <span>{d.day}</span>
                  {d.completed ? (
                    <div className="plan-day-check done"><Check size={12} /></div>
                  ) : (
                    <div className="plan-day-check pending" />
                  )}
                </div>
                <div className={`plan-day-type ${typeClass(d.type)}`}>{d.type}</div>
                <div className="plan-day-topic">{d.topic}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}


/* ═══════════════════════════════════════════
   STUDY CALENDAR COMPONENT
   ═══════════════════════════════════════════ */
function StudyCalendar({ plan, typeClass }) {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState(null);

  // Map plan days to actual calendar dates starting from today
  const planStartDate = new Date(today);
  const planMap = {};

  (plan.days || []).forEach((d, i) => {
    const date = new Date(planStartDate);
    date.setDate(planStartDate.getDate() + i);
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
    planMap[key] = { ...d, dateObj: date, dayIndex: i };
  });

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const prevMonthDays = new Date(currentYear, currentMonth, 0).getDate();

  const prevMonth = () => {
    if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); }
    else setCurrentMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); }
    else setCurrentMonth(m => m + 1);
  };

  const goToday = () => {
    setCurrentMonth(today.getMonth());
    setCurrentYear(today.getFullYear());
  };

  // Build calendar grid cells
  const cells = [];

  // Previous month trailing days
  for (let i = firstDay - 1; i >= 0; i--) {
    const dayNum = prevMonthDays - i;
    cells.push({ dayNum, type: 'prev', key: `prev-${dayNum}` });
  }

  // Current month days
  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${currentYear}-${currentMonth}-${d}`;
    const planDay = planMap[key];
    const isToday = d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
    cells.push({ dayNum: d, type: 'current', key: `cur-${d}`, planDay, isToday, dateKey: key });
  }

  // Next month leading days (fill to 42 cells = 6 rows)
  const remaining = 42 - cells.length;
  for (let i = 1; i <= remaining; i++) {
    cells.push({ dayNum: i, type: 'next', key: `next-${i}` });
  }

  const typeColors = {
    learn: { bg: 'rgba(59, 130, 246, 0.15)', color: '#3b82f6', border: 'rgba(59, 130, 246, 0.3)' },
    revise: { bg: 'rgba(249, 115, 22, 0.15)', color: '#f97316', border: 'rgba(249, 115, 22, 0.3)' },
    test: { bg: 'rgba(168, 85, 247, 0.15)', color: '#a855f7', border: 'rgba(168, 85, 247, 0.3)' },
    rest: { bg: 'rgba(107, 114, 128, 0.10)', color: '#6b7280', border: 'rgba(107, 114, 128, 0.2)' },
  };

  return (
    <div className="cal-container">
      <div className="cal-header">
        <div className="cal-nav">
          <button className="cal-nav-btn" onClick={prevMonth}><ChevronLeft size={18} /></button>
          <h3 className="cal-month">{monthNames[currentMonth]} {currentYear}</h3>
          <button className="cal-nav-btn" onClick={nextMonth}><ChevronRight size={18} /></button>
        </div>
        <div className="cal-meta">
          <button className="cal-today-btn" onClick={goToday}>Today</button>
          <div className="cal-legend">
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#3b82f6' }} /> Learn</span>
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#f97316' }} /> Revise</span>
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#a855f7' }} /> Test</span>
            <span className="cal-legend-item"><span className="cal-legend-dot" style={{ background: '#6b7280' }} /> Rest</span>
          </div>
        </div>
      </div>

      <div className="cal-grid">
        {dayNames.map(d => <div key={d} className="cal-day-name">{d}</div>)}

        {cells.map(cell => {
          const st = cell.planDay ? typeColors[typeClass(cell.planDay.type)] || {} : {};
          const isSelected = selectedDay === cell.dateKey;
          return (
            <div
              key={cell.key}
              className={`cal-cell${cell.type !== 'current' ? ' cal-cell-muted' : ''}${cell.isToday ? ' cal-cell-today' : ''}${cell.planDay ? ' cal-cell-event' : ''}${isSelected ? ' cal-cell-selected' : ''}`}
              style={cell.planDay ? { background: st.bg, borderColor: st.border } : {}}
              onClick={() => cell.planDay && setSelectedDay(isSelected ? null : cell.dateKey)}
            >
              <span className="cal-cell-num">{cell.dayNum}</span>
              {cell.planDay && (
                <div className="cal-event" style={{ color: st.color }}>
                  <span className="cal-event-type">{cell.planDay.type}</span>
                  <span className="cal-event-topic">{cell.planDay.topic}</span>
                </div>
              )}
              {cell.isToday && <div className="cal-today-dot" />}
            </div>
          );
        })}
      </div>

      {/* Detail panel */}
      {selectedDay && planMap[selectedDay] && (
        <div className="cal-detail">
          <div className="cal-detail-header">
            <span className={`plan-day-type ${typeClass(planMap[selectedDay].type)}`}>{planMap[selectedDay].type}</span>
            <span className="cal-detail-day">{planMap[selectedDay].day}</span>
            <span className="cal-detail-date">
              {planMap[selectedDay].dateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </span>
          </div>
          <h4 className="cal-detail-topic">{planMap[selectedDay].topic}</h4>
          <p className="cal-detail-hours">{plan.hours_per_day || 4} hours scheduled</p>
        </div>
      )}
    </div>
  );
}
