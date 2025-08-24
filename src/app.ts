import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { errorHandler } from './middleware/error';
import { authRouter } from './modules/auth/auth.routes';
import { categoryRouter } from './modules/categories/category.routes';
import { transactionRouter } from './modules/transactions/transaction.routes';

export function createApp() {
    const app = express();

    app.use(helmet());
    app.use(cors({ origin: true, credentials: true }));
    app.use(express.json({ limit: '1mb' }));
    app.use(rateLimit({ windowMs: 60_000, max: 120 }));

    app.get('/health', (_req, res) => res.json({ ok: true }));

    app.use('/api/auth', authRouter);
    app.use('/api/categories', categoryRouter);
    app.use('/api/transactions', transactionRouter);

    app.use(errorHandler);
    return app;
}