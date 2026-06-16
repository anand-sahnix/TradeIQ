import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import prisma from '../lib/prisma';
import { NotFoundError } from '../lib/errors';
import 'express-async-errors';

const router = Router();
router.use(authenticate);

// GET all strategies
router.get('/', async (req: any, res) => {
  const strategies = await prisma.strategy.findMany({
    where: { userId: req.user.userId },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: strategies });
});

// POST create strategy
router.post('/', async (req: any, res) => {
  const { name, description, setupConditions, timeframes = [], markets = [] } = req.body;
  const strategy = await prisma.strategy.create({
    data: { userId: req.user.userId, name, description, setupConditions, timeframes, markets },
  });
  res.status(201).json({ success: true, data: strategy });
});

// PUT update strategy
router.put('/:id', async (req: any, res) => {
  const existing = await prisma.strategy.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
  if (!existing) throw new NotFoundError('Strategy');
  const strategy = await prisma.strategy.update({ where: { id: req.params.id }, data: req.body });
  res.json({ success: true, data: strategy });
});

// DELETE strategy
router.delete('/:id', async (req: any, res) => {
  const existing = await prisma.strategy.findFirst({ where: { id: req.params.id, userId: req.user.userId } });
  if (!existing) throw new NotFoundError('Strategy');
  await prisma.strategy.delete({ where: { id: req.params.id } });
  res.json({ success: true, message: 'Strategy deleted' });
});

export default router;
