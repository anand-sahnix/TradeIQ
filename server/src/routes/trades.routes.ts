import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { validate, createTradeSchema, tradeFilterSchema } from '../lib/validators';
import {
  getTrades, getTrade, createTrade, updateTrade,
  deleteTrade, bulkDeleteTrades,
} from '../controllers/trades.controller';
import 'express-async-errors';

const router = Router();

router.use(authenticate);

router.get('/', getTrades);
router.post('/', validate(createTradeSchema), createTrade);
router.get('/:id', getTrade);
router.put('/:id', updateTrade);
router.delete('/:id', deleteTrade);
router.delete('/', bulkDeleteTrades);

export default router;
