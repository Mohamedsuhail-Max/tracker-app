import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Plus, Check } from 'lucide-react';

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [newHabitName, setNewHabitName] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadHabits();
  }, []);

  const loadHabits = async () => {
    try {
      const data = await api.getHabits();
      setHabits(data);
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newHabitName) return;
    try {
      await api.createHabit({ name: newHabitName });
      setNewHabitName('');
      setError('');
      loadHabits();
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const handleToggle = async (habitId, logs) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const isCompleted = logs?.some(l => l.date.startsWith(todayStr) && l.completed);
    
    try {
      await api.toggleHabitLog(habitId, todayStr, !isCompleted);
      loadHabits();
    } catch (e) { console.error(e); }
  };

  return (
    <div>
      <h1 style={{ marginBottom: '2rem' }}>My Habits</h1>
      
      {error && (
        <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}
      
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
        <input 
          type="text" 
          value={newHabitName} 
          onChange={e => setNewHabitName(e.target.value)} 
          placeholder="What do you want to track?"
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary"><Plus size={20} /> Add Habit</button>
      </form>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {habits.map(habit => {
          const todayStr = new Date().toISOString().split('T')[0];
          const isCompleted = habit.logs?.some(l => l.date.startsWith(todayStr) && l.completed);
          
          return (
            <div key={habit.id} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ marginBottom: '0.25rem' }}>{habit.name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Added on {new Date(habit.createdAt).toLocaleDateString()}</p>
              </div>
              <button 
                className="btn"
                onClick={() => handleToggle(habit.id, habit.logs)}
                style={{
                  backgroundColor: isCompleted ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-tertiary)',
                  color: isCompleted ? 'var(--success)' : 'var(--text-secondary)',
                  borderRadius: '50%',
                  width: '48px',
                  height: '48px',
                  padding: 0
                }}
              >
                {isCompleted ? <Check size={24} /> : <div style={{ width: '20px', height: '20px', border: '2px solid currentColor', borderRadius: '50%' }}></div>}
              </button>
            </div>
          );
        })}
        
        {habits.length === 0 && (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
            No habits yet. Add one above!
          </div>
        )}
      </div>
    </div>
  );
}
