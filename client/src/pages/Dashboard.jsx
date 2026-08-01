import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Activity, CheckCircle, Target } from 'lucide-react';

export default function Dashboard() {
  const [habits, setHabits] = useState([]);
  const [goals, setGoals] = useState([]);

  useEffect(() => {
    Promise.all([api.getHabits(), api.getGoals()]).then(([h, g]) => {
      setHabits(h);
      setGoals(g);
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
    </div>
  );
}
