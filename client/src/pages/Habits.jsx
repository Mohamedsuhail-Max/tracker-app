import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Plus, Check, X, Trash2, Flame } from 'lucide-react';

const CATEGORY_COLORS = [
  '#3b82f6', // Blue
  '#ec4899', // Pink
  '#f97316', // Orange
  '#a855f7', // Purple
  '#10b981', // Emerald
  '#06b6d4', // Cyan
  '#f43f5e'  // Rose
];

function CircularProgress({ percentage, color, size = 24 }) {
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  return (
    <svg 
      width={size} 
      height={size} 
      viewBox={`0 0 ${size} ${size}`} 
      style={{ flexShrink: 0, transform: 'rotate(-90deg)' }}
    >
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="rgba(255, 255, 255, 0.15)"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.4s ease' }}
      />
    </svg>
  );
}

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [selectedHabitId, setSelectedHabitId] = useState(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitUnit, setNewHabitUnit] = useState('');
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
    if (!newHabitName.trim()) return;
    try {
      await api.createHabit({
        name: newHabitName.trim(),
        unit: newHabitUnit || null
      });
      setNewHabitName('');
      setNewHabitUnit('');
      setError('');
      loadHabits();
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      if (selectedHabitId === id) setSelectedHabitId(null);
      await api.deleteHabit(id);
      loadHabits();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleCheckbox = async (habitId, dateStr, currentlyCompleted) => {
    try {
      await api.toggleHabitLog(habitId, dateStr, !currentlyCompleted, null);
      loadHabits();
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleMeasurable = async (habitId, dateStr, currentVal, unitName) => {
    const promptMsg = `Enter ${unitName || 'value'} for ${dateStr}:`;
    const input = window.prompt(promptMsg, currentVal > 0 ? currentVal : '');
    
    if (input === null) return; // User cancelled

    const num = parseFloat(input.trim());
    if (isNaN(num) || num <= 0) {
      try {
        await api.toggleHabitLog(habitId, dateStr, false, 0);
        loadHabits();
      } catch (e) {
        console.error(e);
      }
    } else {
      try {
        await api.toggleHabitLog(habitId, dateStr, true, num);
        loadHabits();
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Helper to get past 7 days ending with today
  const getPast7Days = () => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);

      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const dateStr = `${year}-${month}-${day}`;
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const isToday = i === 0;

      days.push({
        dateStr,
        dayName,
        dayNum: d.getDate(),
        isToday
      });
    }
    return days;
  };

  const past7Days = getPast7Days();

  const getLogForDate = (habit, dateStr) => {
    if (!habit.logs) return null;
    return habit.logs.find(l => {
      const logDateStr = new Date(l.date).toISOString().split('T')[0];
      return logDateStr === dateStr;
    }) || null;
  };

  const isCompletedOnDate = (habit, dateStr) => {
    const log = getLogForDate(habit, dateStr);
    if (!log) return false;
    return log.completed || (log.value !== null && log.value > 0);
  };

  const getHabitPercentage = (habit) => {
    if (!past7Days || past7Days.length === 0) return 0;
    let completedCount = 0;
    past7Days.forEach(day => {
      if (isCompletedOnDate(habit, day.dateStr)) {
        completedCount++;
      }
    });
    return Math.round((completedCount / past7Days.length) * 100);
  };

  // Calculate detailed habit streak and analytics from full completion history
  const calculateHabitStats = (habit) => {
    if (!habit || !habit.logs) {
      return { currentStreak: 0, longestStreak: 0, completionPercentage: 0 };
    }

    const completedSet = new Set();
    habit.logs.forEach(l => {
      if (l.completed || (l.value !== null && l.value > 0)) {
        const dateStr = new Date(l.date).toISOString().split('T')[0];
        completedSet.add(dateStr);
      }
    });

    const sortedDates = Array.from(completedSet).sort();

    // Longest streak
    let longestStreak = 0;
    let currentRun = 0;
    let prevDate = null;

    for (const dateStr of sortedDates) {
      const currDate = new Date(dateStr + 'T00:00:00.000Z');
      if (prevDate) {
        const diffDays = Math.round((currDate - prevDate) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          currentRun += 1;
        } else {
          currentRun = 1;
        }
      } else {
        currentRun = 1;
      }
      if (currentRun > longestStreak) {
        longestStreak = currentRun;
      }
      prevDate = currDate;
    }

    // Current streak
    let currentStreak = 0;
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let startStr = null;
    if (completedSet.has(todayStr)) {
      startStr = todayStr;
    } else if (completedSet.has(yesterdayStr)) {
      startStr = yesterdayStr;
    }

    if (startStr) {
      let curr = new Date(startStr + 'T00:00:00.000Z');
      while (true) {
        const cStr = curr.toISOString().split('T')[0];
        if (completedSet.has(cStr)) {
          currentStreak += 1;
          curr.setUTCDate(curr.getUTCDate() - 1);
        } else {
          break;
        }
      }
    }

    // Completion percentage across tracked period
    const createdAt = habit.createdAt ? new Date(habit.createdAt) : now;
    const daysDiff = Math.max(1, Math.ceil((now - createdAt) / (1000 * 60 * 60 * 24)) + 1);
    const totalDays = Math.max(daysDiff, habit.logs.length, 1);
    const completionPercentage = Math.min(100, Math.round((completedSet.size / totalDays) * 100));

    return {
      currentStreak,
      longestStreak,
      completionPercentage,
      totalCompleted: completedSet.size
    };
  };

  const selectedHabit = habits.find(h => h.id === selectedHabitId);

  return (
    <div>
      <h1 style={{ marginBottom: '2rem' }}>Habits</h1>

      {error && (
        <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}

      {/* Selected Habit Performance Card */}
      {selectedHabit && (() => {
        const selectedIdx = habits.findIndex(h => h.id === selectedHabit.id);
        const habitColor = CATEGORY_COLORS[selectedIdx >= 0 ? selectedIdx % CATEGORY_COLORS.length : 0];
        const stats = calculateHabitStats(selectedHabit);

        return (
          <div 
            className="card" 
            style={{ 
              marginBottom: '2rem', 
              borderLeft: `6px solid ${habitColor}`,
              backgroundColor: 'var(--bg-secondary)',
              boxShadow: 'var(--shadow-md)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Flame size={26} style={{ color: habitColor }} />
                <div>
                  <h3 style={{ color: habitColor, fontSize: '1.25rem', margin: 0 }}>{selectedHabit.name}</h3>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    {selectedHabit.unit ? `Measurable (${selectedHabit.unit})` : 'Checkbox Habit'}
                  </span>
                </div>
              </div>
              <button 
                onClick={() => setSelectedHabitId(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '1.2rem' }}
                title="Close Streak Stats"
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
              <div style={{ backgroundColor: 'var(--bg-tertiary)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                <div style={{ color: 'var(--warning)', fontSize: '1.5rem', fontWeight: '700' }}>
                  🔥 {stats.currentStreak} {stats.currentStreak === 1 ? 'day' : 'days'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Current Streak</div>
              </div>

              <div style={{ backgroundColor: 'var(--bg-tertiary)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                <div style={{ color: habitColor, fontSize: '1.5rem', fontWeight: '700' }}>
                  🏆 {stats.longestStreak} {stats.longestStreak === 1 ? 'day' : 'days'}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Longest Streak</div>
              </div>

              <div style={{ backgroundColor: 'var(--bg-tertiary)', padding: '1rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
                <div style={{ color: 'var(--success)', fontSize: '1.5rem', fontWeight: '700' }}>
                  📊 {stats.completionPercentage}%
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>Completion Rate</div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Add Habit Form */}
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
        <input 
          type="text" 
          value={newHabitName} 
          onChange={e => setNewHabitName(e.target.value)} 
          placeholder="Add a new habit..."
          style={{ flex: 2, minWidth: '200px' }}
        />

        <select
          value={newHabitUnit}
          onChange={e => setNewHabitUnit(e.target.value)}
          style={{ flex: 1, minWidth: '150px' }}
        >
          <option value="">Checkbox (✓ / ✗)</option>
          <option value="miles">Distance (miles)</option>
          <option value="km">Distance (km)</option>
          <option value="pages">Pages (pages)</option>
          <option value="min">Minutes (min)</option>
          <option value="hours">Hours (hours)</option>
          <option value="count">Number (count)</option>
        </select>

        <button type="submit" className="btn btn-primary"><Plus size={20} /> Add Habit</button>
      </form>

      {/* Weekly Grid */}
      {habits.length > 0 ? (
        <div className="card" style={{ overflowX: 'auto', padding: '1.25rem' }}>
          <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 0.5rem' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '0.75rem 1rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>Habit</th>
                {past7Days.map(day => (
                  <th 
                    key={day.dateStr}
                    style={{
                      textAlign: 'center',
                      padding: '0.75rem 0.5rem',
                      color: day.isToday ? 'var(--accent-primary)' : 'var(--text-secondary)',
                      fontSize: '0.875rem',
                      fontWeight: day.isToday ? '700' : '500',
                      backgroundColor: day.isToday ? 'rgba(99, 102, 241, 0.08)' : 'transparent',
                      borderRadius: 'var(--radius-md)',
                      minWidth: '55px'
                    }}
                  >
                    <div>{day.dayName}</div>
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{day.dayNum}</div>
                    {day.isToday && (
                      <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px', color: 'var(--accent-primary)' }}>
                        Today
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {habits.map((habit, idx) => {
                const categoryColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                const pct = getHabitPercentage(habit);
                const isMeasurable = Boolean(habit.unit);
                const isSelected = selectedHabitId === habit.id;

                return (
                  <tr 
                    key={habit.id} 
                    style={{ 
                      backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'var(--bg-tertiary)', 
                      borderRadius: 'var(--radius-md)',
                      outline: isSelected ? `2px solid ${categoryColor}` : 'none',
                      transition: 'all 0.2s ease'
                    }}
                  >
                    {/* Left Side: Circular Progress + Habit Name (Clickable to select) */}
                    <td 
                      onClick={() => setSelectedHabitId(isSelected ? null : habit.id)}
                      style={{ 
                        padding: '1rem', 
                        borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
                        cursor: 'pointer'
                      }}
                      title="Click to view streak stats"
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          <CircularProgress percentage={pct} color={categoryColor} size={24} />
                          <div>
                            <span style={{ fontWeight: '600', fontSize: '1rem', color: categoryColor, display: 'block' }}>
                              {habit.name}
                            </span>
                            {isMeasurable && (
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                Target: {habit.unit}
                              </span>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(habit.id);
                          }} 
                          title="Delete Habit"
                          style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', padding: '4px' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>

                    {/* Right Side: Last 7 Days Grid Cells */}
                    {past7Days.map(day => {
                      const log = getLogForDate(habit, day.dateStr);

                      if (isMeasurable) {
                        const val = log && log.value !== null && log.value !== undefined ? log.value : 0;
                        const hasVal = val > 0;

                        return (
                          <td 
                            key={day.dateStr} 
                            style={{
                              textAlign: 'center',
                              padding: '0.5rem',
                              backgroundColor: day.isToday ? 'rgba(99, 102, 241, 0.05)' : 'transparent',
                              ...(day.isToday && { borderLeft: '1px dashed rgba(99, 102, 241, 0.3)', borderRight: '1px dashed rgba(99, 102, 241, 0.3)' })
                            }}
                          >
                            <button
                              onClick={() => handleToggleMeasurable(habit.id, day.dateStr, val, habit.unit)}
                              title={`${habit.name} on ${day.dayName}: ${val} ${habit.unit}`}
                              style={{
                                width: '48px',
                                height: '38px',
                                borderRadius: 'var(--radius-sm)',
                                border: 'none',
                                backgroundColor: 'transparent',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s ease',
                                margin: '0 auto'
                              }}
                            >
                              <span style={{ 
                                fontWeight: '700', 
                                fontSize: '0.875rem', 
                                color: hasVal ? categoryColor : 'var(--text-tertiary)' 
                              }}>
                                {val}
                              </span>
                              <span style={{ 
                                fontSize: '0.65rem', 
                                color: hasVal ? categoryColor : 'var(--text-tertiary)', 
                                opacity: hasVal ? 0.9 : 0.6 
                              }}>
                                {habit.unit}
                              </span>
                            </button>
                          </td>
                        );
                      } else {
                        const completed = log ? log.completed : false;

                        return (
                          <td 
                            key={day.dateStr} 
                            style={{
                              textAlign: 'center',
                              padding: '0.5rem',
                              backgroundColor: day.isToday ? 'rgba(99, 102, 241, 0.05)' : 'transparent',
                              ...(day.isToday && { borderLeft: '1px dashed rgba(99, 102, 241, 0.3)', borderRight: '1px dashed rgba(99, 102, 241, 0.3)' })
                            }}
                          >
                            <button
                              onClick={() => handleToggleCheckbox(habit.id, day.dateStr, completed)}
                              title={`${habit.name} on ${day.dayName} (${day.dateStr}): ${completed ? 'Completed' : 'Missed'}`}
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                border: completed ? 'none' : '1px solid rgba(255, 255, 255, 0.08)',
                                backgroundColor: completed ? categoryColor : 'rgba(255, 255, 255, 0.03)',
                                color: completed ? '#ffffff' : 'rgba(255, 255, 255, 0.25)',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                transition: 'all 0.2s ease',
                                margin: '0 auto'
                              }}
                            >
                              {completed ? <Check size={20} strokeWidth={2.5} /> : <X size={18} strokeWidth={2.5} />}
                            </button>
                          </td>
                        );
                      }
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          No habits yet. Add one above to start tracking!
        </div>
      )}
    </div>
  );
}
