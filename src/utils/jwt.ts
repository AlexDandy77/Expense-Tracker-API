import jwt from 'jsonwebtoken';
import { env } from '../env';

export type JwtPayload = { sub: string };

export function signAccessToken(userId: string): string {
    return jwt.sign({ sub: userId } as JwtPayload, env.JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayload {
    return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}