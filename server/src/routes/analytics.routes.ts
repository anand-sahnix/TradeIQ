import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getDashboard, getPerformance, getStrategyPerformance } from '../controllers/analytics.controller';
import 'express-async-errors';

const router = Router();

router.use(authenticate);

router.get('/dashboard', getDashboard);
router.get('/performance', getPerformance);
router.get('/strategies', getStrategyPerformance);

export default router;
