import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Activity, CheckCircle, Target, Flame } from 'lucide-react';

export default function Dashboard() {
  const [habits, setHabits] = useState([]);
  const [goals, setGoals] = useState([]);
  const [weeklyAnalytics, setWeeklyAnalytics] = useState(null);
  const [monthlyAnalytics, setMonthlyAnalytics] = useState(null);

  useEffect(() => {
    Promise.all([
      api.getHabits(),
      api.getGoals(),
      api.getWeeklyAnalytics(),
      api.getMonthlyAnalytics()
    ]).then(([h, g, w, m]) => {
      setHabits(h);
      setGoals(g);
      setWeeklyAnalytics(w);
      setMonthlyAnalytics(m);
    }).catch(console.error);
  }, []);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayHabits = habits.filter(h => h.logs?.some(l => l.date.startsWith(todayStr) && l.completed));

  return (
    <div>
      <h1 style={{ marginBottom: '2rem' }}>Dashboard</h1>
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '3rem' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: 'var(--radius-lg)', color: 'var(--accent-primary)' }}>
            <Activity size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Total Habits</p>
            <h3>{habits.length}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-lg)', color: 'var(--success)' }}>
            <CheckCircle size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Completed Today</p>
            <h3>{todayHabits.length} / {habits.length}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ padding: '1rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: 'var(--radius-lg)', color: 'var(--warning)' }}>
            <Target size={32} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Active Goals</p>
            <h3>{goals.filter(g => !g.isCompleted).length}</h3>
          </div>
        </div>
      </div>

      {/* Progress Cards Section */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        {/* Weekly Progress Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem' }}>Weekly Progress</h3>
            <span style={{ color: 'var(--accent-primary)', fontWeight: '600', fontSize: '1.25rem' }}>
              {weeklyAnalytics ? `${weeklyAnalytics.completionPercentage}%` : '0%'}
            </span>
          </div>
          
          <div style={{ height: '10px', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-full)', overflow: 'hidden', marginBottom: '1.25rem' }}>
            <div style={{
              height: '100%',
              width: `${weeklyAnalytics ? Math.min(100, Math.max(0, weeklyAnalytics.completionPercentage)) : 0}%`,
              background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
              borderRadius: 'var(--radius-full)',
              transition: 'width 0.5s ease'
            }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Flame size={18} style={{ color: 'var(--warning)' }} />
              Weekly Streak
            </span>
            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
              {weeklyAnalytics ? `${weeklyAnalytics.currentStreak} days` : '0 days'}
            </span>
          </div>
        </div>

        {/* Monthly Progress Card */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem' }}>Monthly Progress</h3>
            <span style={{ color: 'var(--success)', fontWeight: '600', fontSize: '1.25rem' }}>
              {monthlyAnalytics ? `${monthlyAnalytics.completionPercentage}%` : '0%'}
            </span>
          </div>
          
          <div style={{ height: '10px', backgroundColor: 'var(--bg-tertiary)', borderRadius: 'var(--radius-full)', overflow: 'hidden', marginBottom: '1.25rem' }}>
            <div style={{
              height: '100%',
              width: `${monthlyAnalytics ? Math.min(100, Math.max(0, monthlyAnalytics.completionPercentage)) : 0}%`,
              background: 'linear-gradient(90deg, var(--success), #059669)',
              borderRadius: 'var(--radius-full)',
              transition: 'width 0.5s ease'
            }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Flame size={18} style={{ color: 'var(--warning)' }} />
              Monthly Streak
            </span>
            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
              {monthlyAnalytics ? `${monthlyAnalytics.currentStreak} days` : '0 days'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
