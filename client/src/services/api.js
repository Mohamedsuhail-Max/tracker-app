const API_URL = 'http://localhost:5000/api';

const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401 && !endpoint.startsWith('/auth/')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    throw new Error(error.error || 'API request failed');
  }
  return response.json();
};

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  
  getHabits: () => request('/habits'),
  createHabit: (habit) => request('/habits', { method: 'POST', body: JSON.stringify(habit) }),
  updateHabit: (id, habit) => request(`/habits/${id}`, { method: 'PUT', body: JSON.stringify(habit) }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),
  toggleHabitLog: (habitId, date, completed, value) => request(`/habits/${habitId}/logs`, { method: 'POST', body: JSON.stringify({ date, completed, value }) }),
  saveHabitLogsBatch: (entries) => request('/habits/logs/batch', { method: 'POST', body: JSON.stringify({ entries }) }),
  getHabitHistory: ({ habitId, date } = {}) => {
    const params = new URLSearchParams();
    if (habitId) params.set('habitId', habitId);
    if (date) params.set('date', date);
    const qs = params.toString();
    return request(`/habits/history${qs ? `?${qs}` : ''}`);
  },
  
  getGoals: () => request('/goals'),
  createGoal: (goal) => request('/goals', { method: 'POST', body: JSON.stringify(goal) }),
  toggleGoal: (goalId, isCompleted) => request(`/goals/${goalId}`, { method: 'PUT', body: JSON.stringify({ isCompleted }) }),
  
  getWeeklyAnalytics: (date) => request(`/analytics/weekly${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getMonthlyAnalytics: (date) => request(`/analytics/monthly${date ? `?date=${encodeURIComponent(date)}` : ''}`),
};
