import { useState, useEffect } from 'react';
import { api } from '../services/api';
import { toLocalDateString, formatDisplayDate } from '../utils/date';
import { Plus, Check, X, Trash2, Flame, Save, RotateCcw, Pencil } from 'lucide-react';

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

const DEFAULT_START_DATE = '2027-01-01';

export default function Habits() {
  const [habits, setHabits] = useState([]);
  const [selectedHabitId, setSelectedHabitId] = useState(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitUnit, setNewHabitUnit] = useState('');
  const [startDate, setStartDate] = useState(
    () => localStorage.getItem('habitGridStartDate') || DEFAULT_START_DATE
  );
  const [pendingChanges, setPendingChanges] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [isUpdatingHabit, setIsUpdatingHabit] = useState(false);
  const [error, setError] = useState('');

  const pendingCount = Object.keys(pendingChanges).length;

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (Object.keys(pendingChanges).length > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [pendingChanges]);

  useEffect(() => {
    localStorage.setItem('habitGridStartDate', startDate);
  }, [startDate]);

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

  const handleDelete = async (habit) => {
    const confirmed = window.confirm(`Remove "${habit.name}" and its logs?`);
    if (!confirmed) return;

    try {
      await api.deleteHabit(habit.id);
      if (selectedHabitId === habit.id) setSelectedHabitId(null);
      if (editingHabitId === habit.id) setEditingHabitId(null);
      setPendingChanges(prev => {
        const next = { ...prev };
        Object.keys(next).forEach(key => {
          if (key.startsWith(`${habit.id}::`)) delete next[key];
        });
        return next;
      });
      setError('');
      loadHabits();
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  const handleStartEdit = (habit) => {
    setEditingHabitId(habit.id);
    setEditName(habit.name);
    setEditUnit(habit.unit || '');
    setError('');
  };

  const handleCancelEdit = () => {
    setEditingHabitId(null);
    setEditName('');
    setEditUnit('');
  };

  const handleSaveEdit = async (habitId) => {
    if (!editName.trim() || isUpdatingHabit) return;

    setIsUpdatingHabit(true);
    setError('');
    try {
      const normalizedUnit = editUnit || null;
      await api.updateHabit(habitId, { name: editName.trim(), unit: normalizedUnit });
      const prevHabit = habits.find(h => h.id === habitId);
      if (prevHabit && (prevHabit.unit || null) !== normalizedUnit) {
        setPendingChanges(prev => {
          const next = { ...prev };
          Object.keys(next).forEach(key => {
            if (key.startsWith(`${habitId}::`)) delete next[key];
          });
          return next;
        });
      }
      setEditingHabitId(null);
      await loadHabits();
      setSaveMessage(`Updated "${editName.trim()}"`);
    } catch (e) {
      console.error(e);
      setError(e.message);
    } finally {
      setIsUpdatingHabit(false);
    }
  };

  const getSavedLogForDate = (habit, dateStr) => {
    if (!habit || !habit.logs) return null;
    return habit.logs.find(l => {
      const logDateStr = new Date(l.date).toISOString().split('T')[0];
      return logDateStr === dateStr;
    }) || null;
  };

  const stageChange = (habitId, dateStr, completed, value) => {
    const key = `${habitId}::${dateStr}`;
    const habit = habits.find(h => h.id === habitId);
    const saved = getSavedLogForDate(habit, dateStr);
    const savedCompleted = saved ? Boolean(saved.completed) : false;
    const savedValue = saved && saved.value !== null && saved.value !== undefined ? saved.value : null;
    const normalizedValue = value !== undefined && value !== null ? value : null;

    setSaveMessage('');
    setError('');
    setPendingChanges(prev => {
      const next = { ...prev };
      const matchesSaved = habit?.unit
        ? (savedValue || 0) === (normalizedValue || 0)
        : savedCompleted === Boolean(completed);

      if (matchesSaved) {
        delete next[key];
      } else {
        next[key] = { habitId, date: dateStr, completed: Boolean(completed), value: normalizedValue };
      }
      return next;
    });
  };

  const handleToggleCheckbox = (habitId, dateStr, currentlyCompleted) => {
    stageChange(habitId, dateStr, !currentlyCompleted, null);
  };

  const handleToggleMeasurable = (habitId, dateStr, currentVal, unitName) => {
    const promptMsg = `Enter ${unitName || 'value'} for ${dateStr}:`;
    const input = window.prompt(promptMsg, currentVal > 0 ? currentVal : '');
    
    if (input === null) return; // User cancelled

    const num = parseFloat(input.trim());
    if (isNaN(num) || num <= 0) {
      stageChange(habitId, dateStr, false, 0);
    } else {
      stageChange(habitId, dateStr, true, num);
    }
  };

  const handleSaveAll = async () => {
    const entries = Object.values(pendingChanges);
    if (entries.length === 0 || isSaving) return;

    setIsSaving(true);
    setError('');
    try {
      await api.saveHabitLogsBatch(entries);
      setPendingChanges({});
      await loadHabits();
      const timeStr = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
      setSaveMessage(`Saved ${entries.length} ${entries.length === 1 ? 'change' : 'changes'} at ${timeStr}`);
    } catch (e) {
      console.error(e);
      setError(e.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscardChanges = () => {
    setPendingChanges({});
    setSaveMessage('');
    setError('');
  };

  // Helper to get 7 days starting from the selected start date
  const getWeekDays = () => {
    const days = [];
    const todayStr = toLocalDateString(new Date());
    const [y, m, dayNumStart] = startDate.split('-').map(Number);
    const baseDate = new Date(y, (m || 1) - 1, dayNumStart || 1);

    for (let i = 0; i < 7; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);

      const dateStr = toLocalDateString(d);
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const monthName = d.toLocaleDateString('en-US', { month: 'short' });
      const isToday = dateStr === todayStr;

      days.push({
        dateStr,
        dayName,
        monthName,
        dayNum: d.getDate(),
        isToday
      });
    }
    return days;
  };

  const weekDays = getWeekDays();

  const getLogForDate = (habit, dateStr) => {
    const pending = pendingChanges[`${habit.id}::${dateStr}`];
    if (pending) return pending;
    return getSavedLogForDate(habit, dateStr);
  };

  const isCompletedOnDate = (habit, dateStr) => {
    const log = getLogForDate(habit, dateStr);
    if (!log) return false;
    return log.completed || (log.value !== null && log.value > 0);
  };

  const getHabitPercentage = (habit) => {
    if (!weekDays || weekDays.length === 0) return 0;
    let completedCount = 0;
    weekDays.forEach(day => {
      if (isCompletedOnDate(habit, day.dateStr)) {
        completedCount++;
      }
    });
    return Math.round((completedCount / weekDays.length) * 100);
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
    const todayStr = toLocalDateString(now);
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = toLocalDateString(yesterday);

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
    const startOfCreated = new Date(createdAt.getFullYear(), createdAt.getMonth(), createdAt.getDate());
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const daysDiff = Math.max(1, Math.round((startOfToday - startOfCreated) / (1000 * 60 * 60 * 24)) + 1);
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0 }}>Habits</h1>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{formatDisplayDate()}</span>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
          <span>Start date:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              if (e.target.value) setStartDate(e.target.value);
            }}
            style={{ width: 'auto', padding: '0.4rem 0.65rem' }}
          />
        </label>
      </div>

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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button
                  onClick={() => handleStartEdit(selectedHabit)}
                  className="btn btn-secondary"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                  title="Edit Habit"
                >
                  <Pencil size={14} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(selectedHabit)}
                  className="btn btn-danger"
                  style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                  title="Remove Habit"
                >
                  <Trash2 size={14} /> Remove
                </button>
                <button 
                  onClick={() => setSelectedHabitId(null)}
                  style={{ background: 'none', border: 'none', color: 'var(--text-tertiary)', cursor: 'pointer', fontSize: '1.2rem' }}
                  title="Close Streak Stats"
                >
                  ✕
                </button>
              </div>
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
                {weekDays.map(day => (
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
                    <div style={{ fontSize: '0.75rem', opacity: 0.8 }}>{day.monthName} {day.dayNum}</div>
                    {day.isToday && (
                      <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px', color: 'var(--accent-primary)' }}>
                        Today
                      </div>
                    )}
                  </th>
                ))}
                <th style={{ textAlign: 'center', padding: '0.75rem 0.5rem', color: 'var(--text-secondary)', fontSize: '0.875rem', minWidth: '170px' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {habits.map((habit, idx) => {
                const categoryColor = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                const pct = getHabitPercentage(habit);
                const isMeasurable = Boolean(habit.unit);
                const isSelected = selectedHabitId === habit.id;
                const isEditing = editingHabitId === habit.id;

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
                    {/* Left Side: Circular Progress + Habit Name (Clickable to select, inline form when editing) */}
                    <td 
                      onClick={() => {
                        if (!isEditing) setSelectedHabitId(isSelected ? null : habit.id);
                      }}
                      style={{ 
                        padding: '1rem', 
                        borderRadius: 'var(--radius-md) 0 0 var(--radius-md)',
                        cursor: isEditing ? 'default' : 'pointer',
                        minWidth: isEditing ? '240px' : 'auto'
                      }}
                      title={isEditing ? undefined : 'Click to view streak stats'}
                    >
                      {isEditing ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                          <input
                            type="text"
                            value={editName}
                            onChange={e => setEditName(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') handleSaveEdit(habit.id);
                              if (e.key === 'Escape') handleCancelEdit();
                            }}
                            placeholder="Habit name"
                            autoFocus
                            style={{ padding: '0.45rem 0.65rem', fontSize: '0.9rem' }}
                          />
                          <select
                            value={editUnit}
                            onChange={e => setEditUnit(e.target.value)}
                            style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem' }}
                          >
                            <option value="">Checkbox (✓ / ✗)</option>
                            <option value="miles">Distance (miles)</option>
                            <option value="km">Distance (km)</option>
                            <option value="pages">Pages (pages)</option>
                            <option value="min">Minutes (min)</option>
                            <option value="hours">Hours (hours)</option>
                            <option value="count">Number (count)</option>
                          </select>
                        </div>
                      ) : (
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
                      )}
                    </td>

                    {/* Right Side: 7-Day Grid Cells */}
                    {weekDays.map(day => {
                      const log = getLogForDate(habit, day.dateStr);
                      const isDirty = Boolean(pendingChanges[`${habit.id}::${day.dateStr}`]);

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
                              title={`${habit.name} on ${day.dayName}: ${val} ${habit.unit}${isDirty ? ' (unsaved)' : ''}`}
                              style={{
                                width: '48px',
                                height: '38px',
                                borderRadius: 'var(--radius-sm)',
                                border: isDirty ? '1px solid var(--warning)' : 'none',
                                backgroundColor: isDirty ? 'rgba(245, 158, 11, 0.12)' : 'transparent',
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
                              title={`${habit.name} on ${day.dayName} (${day.dateStr}): ${completed ? 'Completed' : 'Missed'}${isDirty ? ' (unsaved)' : ''}`}
                              style={{
                                width: '38px',
                                height: '38px',
                                borderRadius: '50%',
                                border: isDirty ? '2px solid var(--warning)' : (completed ? 'none' : '1px solid rgba(255, 255, 255, 0.08)'),
                                backgroundColor: completed ? categoryColor : 'rgba(255, 255, 255, 0.03)',
                                color: completed ? '#ffffff' : 'rgba(255, 255, 255, 0.25)',
                                boxShadow: isDirty ? '0 0 0 2px rgba(245, 158, 11, 0.25)' : 'none',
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
                    {/* Rightmost Action Column: Edit & Remove Buttons */}
                    <td
                      style={{
                        textAlign: 'center',
                        padding: '0.5rem 0.75rem',
                        borderRadius: '0 var(--radius-md) var(--radius-md) 0'
                      }}
                    >
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(habit.id)}
                              className="btn btn-primary"
                              disabled={!editName.trim() || isUpdatingHabit}
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                              title="Save changes"
                            >
                              <Save size={14} /> {isUpdatingHabit ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              className="btn btn-secondary"
                              disabled={isUpdatingHabit}
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                              title="Cancel editing"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleStartEdit(habit)}
                              className="btn btn-secondary"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                              title={`Edit ${habit.name}`}
                            >
                              <Pencil size={14} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(habit)}
                              className="btn btn-danger"
                              style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                              title={`Remove ${habit.name}`}
                            >
                              <Trash2 size={14} /> Remove
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Save Daily Habits Bar */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              marginTop: '1rem',
              paddingTop: '1rem',
              borderTop: '1px solid var(--border-color)'
            }}
          >
            <div style={{ fontSize: '0.875rem' }}>
              {pendingCount > 0 ? (
                <span style={{ color: 'var(--warning)', fontWeight: '500' }}>
                  ● {pendingCount} unsaved {pendingCount === 1 ? 'change' : 'changes'}
                </span>
              ) : saveMessage ? (
                <span style={{ color: 'var(--success)', fontWeight: '500' }}>
                  ✓ {saveMessage}
                </span>
              ) : (
                <span style={{ color: 'var(--text-tertiary)' }}>
                  All daily habits saved — click any cell to edit
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              {pendingCount > 0 && (
                <button
                  type="button"
                  onClick={handleDiscardChanges}
                  className="btn btn-secondary"
                  disabled={isSaving}
                  style={{ padding: '0.6rem 1rem', fontSize: '0.9rem' }}
                >
                  <RotateCcw size={16} /> Discard
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveAll}
                className="btn btn-primary"
                disabled={pendingCount === 0 || isSaving}
                style={{
                  padding: '0.6rem 1.25rem',
                  fontSize: '0.9rem',
                  opacity: pendingCount === 0 || isSaving ? 0.5 : 1,
                  cursor: pendingCount === 0 || isSaving ? 'not-allowed' : 'pointer'
                }}
              >
                <Save size={16} /> {isSaving ? 'Saving...' : 'Save Habits'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '4rem', color: 'var(--text-secondary)' }}>
          No habits yet. Add one above to start tracking!
        </div>
      )}
    </div>
  );
}
