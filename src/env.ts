import 'dotenv/config';

function required(name: string): string {
    const v = process.env[name];
    if(!v) throw new Error(`Missing env variable ${name}`);
    return v
}

export const env = {
    PORT: parseInt(process.env.PORT || '3000', 10),
    DATABASE_URL: required('DATABASE_URL'),
    JWT_SECRET: required('JWT_SECRET'),
    NODE_ENV: process.env.NODE_ENV || 'development',
}