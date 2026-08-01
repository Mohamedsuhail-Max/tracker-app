const prisma = require('../utils/prisma');

const getGoals = async (req, res) => {
  try {
    const goals = await prisma.goal.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' }
    });
    res.json(goals);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const createGoal = async (req, res) => {
  try {
    const { title, targetDate } = req.body;
    if (!title) return res.status(400).json({ error: 'Goal title is required' });

    const goal = await prisma.goal.create({
      data: {
        title,
        targetDate: targetDate ? new Date(targetDate) : null,
        userId: req.user.userId
      }
    });
    res.status(201).json(goal);
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateGoal = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, targetDate, isCompleted } = req.body;

    const goal = await prisma.goal.updateMany({
      where: { id, userId: req.user.userId },
      data: { 
        title, 
        targetDate: targetDate ? new Date(targetDate) : null,
        isCompleted
      }
    });
    if (goal.count === 0) return res.status(404).json({ error: 'Goal not found or unauthorized' });

    res.json({ message: 'Goal updated successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

const deleteGoal = async (req, res) => {
  try {
    const { id } = req.params;
    const goal = await prisma.goal.deleteMany({
      where: { id, userId: req.user.userId }
    });
    if (goal.count === 0) return res.status(404).json({ error: 'Goal not found or unauthorized' });

    res.json({ message: 'Goal deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { getGoals, createGoal, updateGoal, deleteGoal };
