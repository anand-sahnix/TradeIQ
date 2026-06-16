import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { validate, registerSchema, loginSchema } from '../lib/validators';
import {
  register, login, refreshToken, logout,
  getProfile, updateProfile,
} from '../controllers/auth.controller';
import 'express-async-errors';

const router = Router();

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.post('/logout', logout);
router.get('/me', authenticate, getProfile);
router.put('/me', authenticate, updateProfile);

export default router;
