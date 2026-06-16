import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import prisma from '../lib/prisma';
import { NotFoundError } from '../lib/errors';
import 'express-async-errors';

const router = Router();
router.use(authenticate);

// GET all goals
router.get('/', async (req: any, res) => {
  const goals = await prisma.goal.findMany({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: goals });
});

// POST create goal
router.post('/', async (req: any, res) => {
  const { type, title, description, targetValue, period, startDate, endDate } = req.body;
  const goal = await prisma.goal.create({
    data: {
      userId: req.user.userId,
      type,
      title,
      description,
      targetValue,
      period,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    },
  });
  res.status(201).json({ success: true, data: goal });
});

// PUT update goal
router.put('/:id', async (req: any, res) => {
  const existing = await prisma.goal.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
  if (!existing) throw new NotFoundError('Goal');
  const goal = await prisma.goal.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, data: goal });
});

// DELETE goal
router.delete('/:id', async (req: any, res) => {
  const existing = await prisma.goal.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
  if (!existing) throw new NotFoundError('Goal');
  await prisma.goal.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Goal deleted' });
});

export default router;
