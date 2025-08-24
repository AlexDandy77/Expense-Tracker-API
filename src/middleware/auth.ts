import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';

export function auth(required: true) {
    return (req: Request, res: Response, next: NextFunction) => {
        const header = req.headers.authorization;
        if (!header) {
            if (required) return res.status(401).json({ error: 'Unauthorized' });
            return next();
        }
        const [scheme, token] = header.split(' ');
        if (scheme !== 'Bearer' || !token) {
            if (required) return res.status(401).json({ error: 'Unauthorized' });
            return next();
        }
        try {
            const payload = verifyToken(token);
            req.userId = payload.sub;
            next();
        } catch {
        if (required) return res.status(401).json({ error: 'Invalid token' });
            next();
        }
  };
}