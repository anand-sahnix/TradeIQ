import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { analyzeTrades, getAiReports } from '../controllers/ai.controller';
import 'express-async-errors';

const router = Router();

router.use(authenticate);

router.post('/analyze', analyzeTrades);
router.get('/reports', getAiReports);

export default router;
