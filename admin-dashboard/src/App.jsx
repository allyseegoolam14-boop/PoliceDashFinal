import React, { useState, useEffect } from 'react';
import './App.css';
import Dashboard from './components/Dashboard';
import IncidentsList from './components/IncidentsList';
import ComplaintsManagement from './components/ComplaintsManagement';
import UsersManagement from './components/UsersManagement';
import Statistics from './components/Statistics';
import Reports from './components/Reports';
import LiveMonitoringPage from './components/LiveMonitoringPage';
import DashcamRecording from './components/DashcamRecording';
import BodycamRecordingsPage from './components/BodycamRecordingsPage';
import { authApi } from './services/api';

const NAV_ITEMS = [
  {
    key: 'dashboard', label: 'Dashboard',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>),
  },
  {
    key: 'incidents', label: 'Incidents',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.87V19a1 1 0 01-1.447.894L15 17.5M3 8a2 2 0 012-2h10a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8z"/></svg>),
  },
  {
    key: 'complaints', label: 'Complaints',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>),
  },
  {
    key: 'users', label: 'Officers',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/></svg>),
  },
  {
    key: 'statistics', label: 'Statistics',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>),
  },
  {
    key: 'reports', label: 'Reports',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"/></svg>),
  },
  {
    key: 'live-monitoring', label: 'Live Monitoring',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.87v10.26a1 1 0 01-1.447.894l-4.553-2.237M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>),
  },
  {
    key: 'dashcam-recording', label: 'Dashcam Recordings',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>),
  },
  {
    key: 'bodycam', label: 'Bodycam',
    icon: (<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>),
  },
];

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loginEmail, setLoginEmail] = useState('admin@policedash.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('darkMode') === 'true');
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('darkMode', darkMode);
  }, [darkMode]);

  useEffect(() => {
    const authToken = localStorage.getItem('authToken');
    const userData = localStorage.getItem('user');
    if (authToken && userData) {
      try { setUser(JSON.parse(userData)); } catch (e) { console.error(e); }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleAuthExpired = () => {
      setUser(null);
      setLoginError('Your session expired. Please sign in again.');
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    return () => window.removeEventListener('auth:expired', handleAuthExpired);
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const response = await authApi.login(loginEmail, loginPassword);
      const data = response.data;
      if (!data || !data.token) {
        setLoginError('Invalid login response from server');
        return;
      }
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
    } catch (error) {
      setLoginError(error?.response?.data?.error || `Connection error: ${error.message}`);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  if (loading) {
    return (
      <div className="app-loading">
        <div className="app-loading-spinner" />
        <p>Loading platform…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="login-page">
        <div className="login-brand">
          <img src="/mpf-logo.png" alt="Mauritius Police Force" className="login-logo" />
          <h1 className="login-title">Mauritius Police Service</h1>
          <p className="login-subtitle">Accountability &amp; Transparency Platform</p>
        </div>
        <div className="login-card">
          <h2 className="login-card-heading">Officer Login</h2>
          <form onSubmit={handleLogin} className="login-form">
            <div className="login-field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>
            <div className="login-field">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            {loginError && <div className="login-error">{loginError}</div>}
            <button type="submit" className="login-btn" disabled={loginLoading}>
              {loginLoading ? 'Authenticating…' : 'Sign In'}
            </button>
          </form>
          <div className="login-demo">
            <span className="login-demo-label">Demo</span>
            admin@policedash.com / any password
          </div>
        </div>
        <p className="login-footer">© 2026 Mauritius Police Service</p>
      </div>
    );
  }

  return (
    <div className="app-shell">

      {toast && (
        <div className={`app-toast app-toast--${toast.type}`}>
          {toast.message}
        </div>
      )}

      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-header-brand">
            <img src="/mpf-logo.png" alt="MPF" className="app-header-logo" />
            <div>
              <div className="app-header-title">Mauritius Police Service</div>
              <div className="app-header-sub">Accountability &amp; Transparency Platform</div>
            </div>
          </div>
          <div className="app-header-actions">
            <button
              className="dark-toggle"
              onClick={() => setDarkMode((d) => !d)}
              title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle dark mode"
            >
              {darkMode ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><path strokeLinecap="round" strokeLinejoin="round" d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>
              )}
            </button>
            <div className="app-user-info">
              <div className="app-user-avatar">{user.name?.charAt(0).toUpperCase()}</div>
              <div>
                <div className="app-user-name">{user.name}</div>
                <div className="app-user-role">{user.role === 'admin' ? 'Senior Officer' : 'Police Constable'}</div>
              </div>
            </div>
            <button className="btn-logout" onClick={handleLogout}>Sign Out</button>
          </div>
        </div>
      </header>

      <div className="app-body">
        <nav className="app-sidebar">
          <div className="sidebar-section-label">Navigation</div>
          <ul className="sidebar-nav">
            {NAV_ITEMS.map(({ key, label, icon }) => (
              <li key={key}>
                <button
                  className={`sidebar-btn${currentPage === key ? ' active' : ''}`}
                  onClick={() => setCurrentPage(key)}
                >
                  <span className="sidebar-icon">{icon}</span>
                  {label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <main className="app-main">
          <ComplaintsManagement key="complaints" showToast={showToast} hidden={currentPage !== 'complaints'} />
          {currentPage === 'dashboard' && <Dashboard />}
          {currentPage === 'incidents' && <IncidentsList />}
          {currentPage === 'users' && <UsersManagement />}
          {currentPage === 'statistics' && <Statistics />}
          {currentPage === 'reports' && <Reports />}
          {currentPage === 'live-monitoring' && <LiveMonitoringPage />}
          {currentPage === 'dashcam-recording' && <DashcamRecording />}
          {currentPage === 'bodycam' && <BodycamRecordingsPage />}

        </main>
      </div>

      <footer className="app-footer">
        \u00A9 2026 Mauritius Police Service \u00A0\u2022\u00A0 Accountability & Transparency Platform
      </footer>
    </div>
  );
}

export default App;
