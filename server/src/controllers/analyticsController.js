const prisma = require('../utils/prisma');

const parseDateParam = (dateParam) => {
  if (typeof dateParam === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const parsed = new Date(`${dateParam}T00:00:00.000Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(dateParam)) {
      return dateParam;
    }
  }
  return new Date().toISOString().split('T')[0];
};

const calculateAnalytics = async (userId, periodDays, referenceDateStr) => {
  const habits = await prisma.habit.findMany({
    where: { userId }
  });
  const totalHabits = habits.length;

  const allLogs = await prisma.habitLog.findMany({
    where: {
      habit: { userId },
      completed: true
    },
    select: { date: true, habitId: true }
  });

  const todayStr = parseDateParam(referenceDateStr);
  const endOfToday = new Date(`${todayStr}T23:59:59.999Z`);
  const cutoffDate = new Date(`${todayStr}T00:00:00.000Z`);
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - (periodDays - 1));

  const completedLogsInPeriod = allLogs.filter(log => {
    const logDate = new Date(log.date);
    return logDate >= cutoffDate && logDate <= endOfToday;
  });

  const completedHabits = completedLogsInPeriod.length;
  const expectedCompletions = totalHabits * periodDays;
  const completionPercentage = expectedCompletions > 0
    ? Number(((completedHabits / expectedCompletions) * 100).toFixed(2))
    : 0;

  // Streak calculations
  const uniqueDatesSet = new Set();
  allLogs.forEach(log => {
    const dateStr = new Date(log.date).toISOString().split('T')[0];
    uniqueDatesSet.add(dateStr);
  });

  const sortedDates = Array.from(uniqueDatesSet).sort();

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

  let currentStreak = 0;
  if (sortedDates.length > 0) {
    const yesterday = new Date(`${todayStr}T00:00:00.000Z`);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    let checkDateStr = null;
    if (uniqueDatesSet.has(todayStr)) {
      checkDateStr = todayStr;
    } else if (uniqueDatesSet.has(yesterdayStr)) {
      checkDateStr = yesterdayStr;
    }

    if (checkDateStr) {
      let curr = new Date(checkDateStr + 'T00:00:00.000Z');
      while (true) {
        const cStr = curr.toISOString().split('T')[0];
        if (uniqueDatesSet.has(cStr)) {
          currentStreak += 1;
          curr.setUTCDate(curr.getUTCDate() - 1);
        } else {
          break;
        }
      }
    }
  }

  return {
    totalHabits,
    completedHabits,
    completionPercentage,
    currentStreak,
    longestStreak
  };
};

const getWeeklyAnalytics = async (req, res) => {
  try {
    const analytics = await calculateAnalytics(req.user.userId, 7, req.query.date);
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching weekly analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getMonthlyAnalytics = async (req, res) => {
  try {
    const analytics = await calculateAnalytics(req.user.userId, 30, req.query.date);
    res.json(analytics);
  } catch (error) {
    console.error('Error fetching monthly analytics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getWeeklyAnalytics,
  getMonthlyAnalytics
};
