import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { toLocalDateString, formatDisplayDate } from '../utils/date';
import { Calendar, CheckCircle2, XCircle, Check, X, RotateCcw, TrendingUp } from 'lucide-react';

function formatHistoryDate(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return formatDisplayDate(new Date(y, (m || 1) - 1, d || 1));
}

export default function History() {
  const [logs, setLogs] = useState([]);
  const [habits, setHabits] = useState([]);
  const [filterHabitId, setFilterHabitId] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const todayStr = toLocalDateString();

  const loadHistory = useCallback(async () => {
    try {
      setError('');
      const data = await api.getHabitHistory({
        habitId: filterHabitId || undefined,
        date: filterDate || undefined,
      });
      setLogs(data.logs || []);
      setHabits(data.habits || []);
    } catch (e) {
      console.error(e);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filterHabitId, filterDate]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const isCompletedEntry = (log) =>
    Boolean(log.completed) || (log.value !== null && log.value !== undefined && log.value > 0);

  const handleToggleEntry = async (log, dateStr) => {
    try {
      setError('');
      if (log.habit?.unit) {
        const currentVal = log.value !== null && log.value !== undefined ? log.value : 0;
        const input = window.prompt(
          `Update ${log.habit.unit} for ${log.habit.name} on ${dateStr}:`,
          currentVal > 0 ? currentVal : ''
        );
        if (input === null) return;
        const num = parseFloat(input.trim());
        if (Number.isNaN(num) || num <= 0) {
          await api.toggleHabitLog(log.habitId, dateStr, false, 0);
        } else {
          await api.toggleHabitLog(log.habitId, dateStr, true, num);
        }
      } else {
        await api.toggleHabitLog(log.habitId, dateStr, !isCompletedEntry(log), null);
      }
      await loadHistory();
    } catch (e) {
      console.error(e);
      setError(e.message);
    }
  };

  // Collect all dates to display (logged dates + explicitly filtered date if set)
  const dateSet = new Set(
    logs.map((log) => new Date(log.date).toISOString().split('T')[0])
  );
  if (filterDate && /^\d{4}-\d{2}-\d{2}$/.test(filterDate)) {
    dateSet.add(filterDate);
  }
  const allDates = Array.from(dateSet).sort((a, b) => (a < b ? 1 : -1));

  // Habits that should appear in each day card (all user habits, or the selected habit filter)
  const activeHabits = filterHabitId
    ? habits.filter((h) => h.id === filterHabitId)
    : habits;

  // Build log lookup keyed by `${dateStr}::${habitId}`
  const logLookup = {};
  logs.forEach((log) => {
    const dateStr = new Date(log.date).toISOString().split('T')[0];
    logLookup[`${dateStr}::${log.habitId}`] = log;
  });

  // Ensure every habit appears on every displayed day (showing unlogged habits as Missed / Not logged)
  const groupedByDate = {};
  const allMergedEntries = [];

  allDates.forEach((dateStr) => {
    const dayEntries = activeHabits.map((habit) => {
      const existing = logLookup[`${dateStr}::${habit.id}`];
      if (existing) return existing;
      return {
        id: `${habit.id}::${dateStr}`,
        habitId: habit.id,
        habit,
        date: `${dateStr}T00:00:00.000Z`,
        completed: false,
        value: null,
        isUnlogged: true,
      };
    });

    const filteredDayEntries = dayEntries.filter((log) => {
      if (filterStatus === 'completed') return isCompletedEntry(log);
      if (filterStatus === 'missed') return !isCompletedEntry(log);
      return true;
    });

    if (filteredDayEntries.length > 0) {
      groupedByDate[dateStr] = filteredDayEntries;
      allMergedEntries.push(...filteredDayEntries);
    }
  });

  const sortedDates = Object.keys(groupedByDate).sort((a, b) => (a < b ? 1 : -1));
  const completedCount = allMergedEntries.filter(isCompletedEntry).length;
  const totalEntries = allMergedEntries.length;
  const completionRate = totalEntries > 0 ? Math.round((completedCount / totalEntries) * 100) : 0;
  const hasFilters = Boolean(filterHabitId || filterDate || filterStatus !== 'all');

  const clearFilters = () => {
    setFilterHabitId('');
    setFilterDate('');
    setFilterStatus('all');
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ margin: 0 }}>History</h1>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Review and update your saved daily habit logs
          </span>
        </div>
      </div>

      {error && (
        <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', marginBottom: '1rem', fontSize: '0.875rem' }}>
          ⚠ {error}
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(99, 102, 241, 0.1)', borderRadius: 'var(--radius-md)', color: 'var(--accent-primary)' }}>
            <Calendar size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Days Logged</p>
            <h3 style={{ margin: 0 }}>{sortedDates.length}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(16, 185, 129, 0.1)', borderRadius: 'var(--radius-md)', color: 'var(--success)' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Completed Entries</p>
            <h3 style={{ margin: 0 }}>{completedCount} / {totalEntries}</h3>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.25rem' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'rgba(245, 158, 11, 0.1)', borderRadius: 'var(--radius-md)', color: 'var(--warning)' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>Completion Rate</p>
            <h3 style={{ margin: 0 }}>{completionRate}%</h3>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
        <select
          value={filterHabitId}
          onChange={(e) => setFilterHabitId(e.target.value)}
          style={{ flex: 2, minWidth: '180px', padding: '0.55rem 0.75rem', fontSize: '0.9rem' }}
        >
          <option value="">All Habits</option>
          {habits.map((h) => (
            <option key={h.id} value={h.id}>{h.name}</option>
          ))}
        </select>

        <input
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          style={{ flex: 1, minWidth: '160px', padding: '0.55rem 0.75rem', fontSize: '0.9rem' }}
        />

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          style={{ flex: 1, minWidth: '140px', padding: '0.55rem 0.75rem', fontSize: '0.9rem' }}
        >
          <option value="all">All Statuses</option>
          <option value="completed">Completed</option>
          <option value="missed">Missed</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="btn btn-secondary"
            style={{ padding: '0.55rem 0.9rem', fontSize: '0.85rem' }}
          >
            <RotateCcw size={15} /> Clear
          </button>
        )}
      </div>

      {/* History Timeline Grouped by Date */}
      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
          Loading history...
        </div>
      ) : sortedDates.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {sortedDates.map((dateStr) => {
            const entries = groupedByDate[dateStr];
            const dayCompleted = entries.filter(isCompletedEntry).length;
            const dayPct = Math.round((dayCompleted / entries.length) * 100);
            const isToday = dateStr === todayStr;

            return (
              <div key={dateStr} className="card" style={{ padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid var(--border-color)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{formatHistoryDate(dateStr)}</h3>
                    {isToday && (
                      <span style={{ fontSize: '0.65rem', fontWeight: '700', letterSpacing: '0.5px', textTransform: 'uppercase', padding: '0.2rem 0.5rem', borderRadius: 'var(--radius-full)', backgroundColor: 'rgba(99, 102, 241, 0.15)', color: 'var(--accent-primary)' }}>
                        Today
                      </span>
                    )}
                  </div>
                  <span style={{
                    fontSize: '0.8rem',
                    fontWeight: '600',
                    padding: '0.25rem 0.7rem',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: dayPct === 100 ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-tertiary)',
                    color: dayPct === 100 ? 'var(--success)' : 'var(--text-secondary)',
                  }}>
                    {dayCompleted} / {entries.length} completed ({dayPct}%)
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                  {entries.map((log) => {
                    const completed = isCompletedEntry(log);
                    const isMeasurable = Boolean(log.habit?.unit);

                    return (
                      <div
                        key={log.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '1rem',
                          padding: '0.7rem 0.9rem',
                          borderRadius: 'var(--radius-md)',
                          backgroundColor: 'var(--bg-tertiary)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                          {completed ? (
                            <CheckCircle2 size={20} style={{ color: 'var(--success)', flexShrink: 0 }} />
                          ) : (
                            <XCircle size={20} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
                          )}
                          <div>
                            <div style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                              {log.habit?.name || 'Deleted habit'}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: completed ? 'var(--success)' : 'var(--text-tertiary)' }}>
                              {isMeasurable
                                ? `${log.value ?? 0} ${log.habit.unit}${log.isUnlogged ? ' (not logged)' : ''}`
                                : (completed ? 'Completed' : (log.isUnlogged ? 'Not logged yet' : 'Missed'))}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleToggleEntry(log, dateStr)}
                          className="btn btn-secondary"
                          style={{ padding: '0.35rem 0.7rem', fontSize: '0.78rem' }}
                          title="Click to update this saved entry"
                        >
                          {completed ? <X size={13} /> : <Check size={13} />}
                          {isMeasurable ? 'Edit Value' : (completed ? 'Mark Missed' : 'Mark Done')}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-secondary)' }}>
          <p style={{ marginBottom: '1rem' }}>
            {hasFilters ? 'No history entries match your filters.' : 'No saved habit history yet.'}
          </p>
          {hasFilters ? (
            <button type="button" onClick={clearFilters} className="btn btn-secondary">
              Clear Filters
            </button>
          ) : (
            <Link to="/habits" className="btn btn-primary">
              Go to Habits
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
