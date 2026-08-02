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

    const habit = await prisma.habit.updateMany({
      where: { id, userId: req.user.userId },
      data: { name, description, unit }
    });
    if (habit.count === 0) return res.status(404).json({ error: 'Habit not found or unauthorized' });

    res.json({ message: 'Habit updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteHabit = async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.habitLog.deleteMany({ where: { habitId: id }});
    
    const habit = await prisma.habit.deleteMany({
      where: { id, userId: req.user.userId }
    });
    if (habit.count === 0) return res.status(404).json({ error: 'Habit not found or unauthorized' });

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

module.exports = { getHabits, createHabit, updateHabit, deleteHabit, getLogs, toggleLog };
