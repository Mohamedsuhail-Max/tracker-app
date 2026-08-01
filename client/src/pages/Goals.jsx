import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Plus, Target } from 'lucide-react';

export default function Goals() {
  const [goals, setGoals] = useState([]);
  const [newGoalTitle, setNewGoalTitle] = useState('');

  useEffect(() => {
    loadGoals();
  }, []);

  const loadGoals = async () => {
    try {
      const data = await api.getGoals();
      setGoals(data);
    } catch (e) { console.error(e); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newGoalTitle) return;
    try {
      await api.createGoal({ title: newGoalTitle });
      setNewGoalTitle('');
      loadGoals();
    } catch (e) { console.error(e); }
  };

  const toggleComplete = async (goal) => {
    try {
      await api.toggleGoal(goal.id, !goal.isCompleted);
      loadGoals();
    } catch (e) { console.error(e); }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '2rem' }}>My Goals</h1>
      
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <input 
          type="text" 
          value={newGoalTitle} 
          onChange={e => setNewGoalTitle(e.target.value)} 
          placeholder="Set a new long-term goal"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary"><Plus size={20} /> Add Goal</button>
      </form>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {goals.map(goal => (
          <div key={goal.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', opacity: goal.isCompleted ? 0.6 : 1 }}>
             <button 
                onClick={() => toggleComplete(goal)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  color: goal.isCompleted ? 'var(--success)' : 'var(--text-tertiary)'
                }}
              >
                <Target size={28} />
              </button>
              <div style={{ flex: 1 }}>
                <h3 style={{ textDecoration: goal.isCompleted ? 'line-through' : 'none' }}>{goal.title}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Started on {new Date(goal.createdAt).toLocaleDateString()}</p>
              </div>
          </div>
        ))}
        {goals.length === 0 && (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
            No goals set yet. Set a new target above!
          </div>
        )}
      </div>
    </div>
  );
}
