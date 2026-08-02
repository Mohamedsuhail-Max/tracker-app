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
    const error = await response.json();
    throw new Error(error.error || 'API request failed');
  }
  return response.json();
};

export const api = {
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (email, password) => request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }),
  
  getHabits: () => request('/habits'),
  createHabit: (habit) => request('/habits', { method: 'POST', body: JSON.stringify(habit) }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),
  toggleHabitLog: (habitId, date, completed, value) => request(`/habits/${habitId}/logs`, { method: 'POST', body: JSON.stringify({ date, completed, value }) }),
  
  getGoals: () => request('/goals'),
  createGoal: (goal) => request('/goals', { method: 'POST', body: JSON.stringify(goal) }),
  toggleGoal: (goalId, isCompleted) => request(`/goals/${goalId}`, { method: 'PUT', body: JSON.stringify({ isCompleted }) }),
  
  getWeeklyAnalytics: () => request('/analytics/weekly'),
  getMonthlyAnalytics: () => request('/analytics/monthly'),
};
