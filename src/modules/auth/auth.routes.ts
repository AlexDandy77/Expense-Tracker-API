import { Router } from 'express';
import { register, login, me } from './auth.controller';
import { auth } from '../../middleware/auth';

export const authRouter = Router();

authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.get('/me', auth(true), me);