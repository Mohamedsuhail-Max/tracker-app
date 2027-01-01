import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { CheckSquare, Target, LogOut, LayoutDashboard, History as HistoryIcon } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Habits from './pages/Habits';
import History from './pages/History';
import Goals from './pages/Goals';
import Login from './pages/Login';

const Navbar = ({ onLogout }) => {
  const location = useLocation();
  const navItems = [
    { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { path: '/habits', label: 'Habits', icon: <CheckSquare size={20} /> },
    { path: '/history', label: 'History', icon: <HistoryIcon size={20} /> },
    { path: '/goals', label: 'Goals', icon: <Target size={20} /> },
  ];

  return (
    <nav style={{ width: '250px', backgroundColor: 'var(--bg-secondary)', borderRight: '1px solid var(--border-color)', padding: '2rem 1rem', display: 'flex', flexDirection: 'column' }}>
      <h2 style={{ marginBottom: '2rem', paddingLeft: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Target size={24} color="var(--accent-primary)" /> Tracker
      </h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', flex: 1 }}>
        {navItems.map(item => (
          <Link key={item.path} to={item.path} style={{
            display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-md)',
            backgroundColor: location.pathname === item.path ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
            color: location.pathname === item.path ? 'var(--accent-primary)' : 'var(--text-secondary)'
          }}>
            {item.icon} {item.label}
          </Link>
        ))}
      </div>
      <button onClick={onLogout} className="btn" style={{ color: 'var(--danger)', backgroundColor: 'rgba(239, 68, 68, 0.1)', marginTop: 'auto' }}>
        <LogOut size={20} /> Logout
      </button>
    </nav>
  );
};

const PrivateRoute = ({ children, isAuthenticated }) => {
  return isAuthenticated ? children : <Navigate to="/login" />;
};

const isTokenValid = (token) => {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return !payload.exp || payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (isTokenValid(token)) {
      setIsAuthenticated(true);
    } else if (token) {
      localStorage.removeItem('token');
    }
    setLoading(false);

    const handleUnauthorized = () => setIsAuthenticated(false);
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setIsAuthenticated(false);
  };

  if (loading) return <div>Loading...</div>;

  return (
    <Router>
      <div className="app-container">
        {isAuthenticated && <Navbar onLogout={handleLogout} />}
        <main className="main-content">
          <Routes>
            <Route path="/login" element={!isAuthenticated ? <Login onLogin={() => setIsAuthenticated(true)} /> : <Navigate to="/" />} />
            <Route path="/" element={<PrivateRoute isAuthenticated={isAuthenticated}><Dashboard /></PrivateRoute>} />
            <Route path="/habits" element={<PrivateRoute isAuthenticated={isAuthenticated}><Habits /></PrivateRoute>} />
            <Route path="/history" element={<PrivateRoute isAuthenticated={isAuthenticated}><History /></PrivateRoute>} />
            <Route path="/goals" element={<PrivateRoute isAuthenticated={isAuthenticated}><Goals /></PrivateRoute>} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
