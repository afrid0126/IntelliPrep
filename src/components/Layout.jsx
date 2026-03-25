import { NavLink, Outlet } from 'react-router-dom';
import { Search, Bell, LayoutDashboard, BookOpen, CalendarDays, Dumbbell, BarChart3, Upload, Brain, FileSearch, Users, CreditCard, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/topics', icon: BookOpen, label: 'Topics' },
  { to: '/study-plan', icon: CalendarDays, label: 'Study Plan' },
  { to: '/practice', icon: Dumbbell, label: 'Practice' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/upload', icon: Upload, label: 'Upload' },
];

const aiFeatures = [
  { to: '/mentor', icon: Brain, label: 'AI Mentor' },
  { to: '/pyq', icon: FileSearch, label: 'PYQ Intelligence' },
];

const moreItems = [
  { to: '/study-rooms', icon: Users, label: 'Study Rooms' },
  { to: '/flashcards', icon: CreditCard, label: 'Flashcards' },
];

export default function Layout() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="app-layout">
      {/* ─── SIDEBAR ─── */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">🧠</div>
          <div>
            <h2>NeuralPrep</h2>
            <span>AI Exam Engine</span>
          </div>
        </div>

        <div className="sidebar-section">
          <nav className="sidebar-nav">
            {navItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">AI Features</div>
          <nav className="sidebar-nav">
            {aiFeatures.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-title">More</div>
          <nav className="sidebar-nav">
            {moreItems.map(item => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <div className="main-content">
        <header className="top-bar">
          <div className="search-box">
            <Search size={16} />
            <input type="text" placeholder="Search topics, questions..." />
          </div>
          <div className="top-bar-actions">
            <div className="ai-status-badge">
              <span className="ai-status-dot"></span>
              AI Active
            </div>
            <button
              className="theme-toggle-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="notification-btn">
              <Bell size={18} />
            </button>
            <div className="avatar">K</div>
          </div>
        </header>
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

