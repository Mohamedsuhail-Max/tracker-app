const prisma = require('../utils/prisma');

const getHabits = async (req, res) => {
  try {
    const habits = await prisma.habit.findMany({
      where: { userId: req.user.userId },
      include: { logs: true }
    });
    res.json(habits);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createHabit = async (req, res) => {
  try {
    const { name, description, unit } = req.body;
    if (!name) return res.status(400).json({ error: 'Habit name is required' });

    const habit = await prisma.habit.create({
      data: {
        name,
        description,
        unit: unit || null,
        userId: req.user.userId
      }
    });
    res.status(201).json(habit);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateHabit = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, unit } = req.body;

    const existing = await prisma.habit.findFirst({
      where: { id, userId: req.user.userId }
    });
    if (!existing) return res.status(404).json({ error: 'Habit not found or unauthorized' });

    const data = {};
    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) return res.status(400).json({ error: 'Habit name is required' });
      data.name = trimmedName;
    }
    if (description !== undefined) data.description = description;
    if (unit !== undefined) data.unit = unit || null;

    const updated = await prisma.habit.update({
      where: { id },
      data,
      include: { logs: true }
    });

    res.json({ message: 'Habit updated successfully', habit: updated });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteHabit = async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.habit.findFirst({
      where: { id, userId: req.user.userId }
    });
    if (!existing) return res.status(404).json({ error: 'Habit not found or unauthorized' });

    await prisma.habitLog.deleteMany({ where: { habitId: id } });
    await prisma.habit.delete({ where: { id } });

    res.json({ message: 'Habit deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Logs Controller
const getLogs = async (req, res) => {
  try {
    const { id } = req.params; // habitId
    const logs = await prisma.habitLog.findMany({
      where: { habitId: id, habit: { userId: req.user.userId } },
      orderBy: { date: 'desc' }
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const toggleLog = async (req, res) => {
  try {
    const { id } = req.params; // habitId
    const { date, completed, value } = req.body;
    
    if (!date) return res.status(400).json({ error: 'Date is required' });

    const parsedDate = new Date(date);

    const habit = await prisma.habit.findFirst({ where: { id, userId: req.user.userId } });
    if (!habit) return res.status(404).json({ error: 'Habit not found or unauthorized' });

    const numValue = value !== undefined && value !== null ? parseFloat(value) : null;
    const isCompleted = completed !== undefined 
      ? completed 
      : (numValue !== null && numValue > 0);

    const log = await prisma.habitLog.upsert({
      where: {
        habitId_date: {
          habitId: id,
          date: parsedDate
        }
      },
      update: { 
        completed: isCompleted,
        value: numValue
      },
      create: {
        habitId: id,
        date: parsedDate,
        completed: isCompleted,
        value: numValue
      }
    });

    res.json(log);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const saveLogsBatch = async (req, res) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Entries array is required' });
    }

    const habitIds = [...new Set(entries.map(e => e.habitId).filter(Boolean))];
    if (habitIds.length === 0) {
      return res.status(400).json({ error: 'Each entry must include a habitId' });
    }

    const ownedHabits = await prisma.habit.findMany({
      where: { id: { in: habitIds }, userId: req.user.userId },
      select: { id: true }
    });
    const ownedSet = new Set(ownedHabits.map(h => h.id));

    for (const entry of entries) {
      if (!entry.habitId || !ownedSet.has(entry.habitId)) {
        return res.status(404).json({ error: 'One or more habits not found or unauthorized' });
      }
      if (!entry.date || Number.isNaN(new Date(entry.date).getTime())) {
        return res.status(400).json({ error: 'Each entry must include a valid date' });
      }
    }

    const operations = entries.map(entry => {
      const parsedDate = new Date(entry.date);
      const numValue = entry.value !== undefined && entry.value !== null ? parseFloat(entry.value) : null;
      const isCompleted = entry.completed !== undefined
        ? Boolean(entry.completed)
        : (numValue !== null && numValue > 0);

      return prisma.habitLog.upsert({
        where: {
          habitId_date: {
            habitId: entry.habitId,
            date: parsedDate
          }
        },
        update: {
          completed: isCompleted,
          value: numValue
        },
        create: {
          habitId: entry.habitId,
          date: parsedDate,
          completed: isCompleted,
          value: numValue
        }
      });
    });

    const saved = await prisma.$transaction(operations);
    res.json({ savedCount: saved.length, logs: saved });
  } catch (error) {
    console.error('Batch save error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const getHistory = async (req, res) => {
  try {
    const { habitId, date } = req.query;
    const where = {
      habit: { userId: req.user.userId },
      ...(habitId && { habitId })
    };

    if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T23:59:59.999Z`);
      if (!Number.isNaN(start.getTime())) {
        where.date = { gte: start, lte: end };
      }
    }

    const [logs, habits] = await Promise.all([
      prisma.habitLog.findMany({
        where,
        include: {
          habit: { select: { id: true, name: true, unit: true } }
        },
        orderBy: [{ date: 'desc' }, { habit: { name: 'asc' } }]
      }),
      prisma.habit.findMany({
        where: { userId: req.user.userId },
        select: { id: true, name: true, unit: true },
        orderBy: { name: 'asc' }
      })
    ]);

    res.json({ logs, habits });
  } catch (error) {
    console.error('History fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getHabits, createHabit, updateHabit, deleteHabit, getLogs, toggleLog, saveLogsBatch, getHistory };
