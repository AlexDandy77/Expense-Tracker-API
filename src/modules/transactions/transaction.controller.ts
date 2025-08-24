import { prisma } from '../../lib/prisma';
import { z } from 'zod';
import { Request, Response } from 'express';

const createSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amountCents: z.number().int().positive(),
  currency: z.string().length(3).optional().default('USD'),
  occurredAt: z.coerce.date(),
  categoryId: z.string().optional(),
  description: z.string().optional(),
});

const updateSchema = createSchema.partial();

export async function listTransactions(req: Request, res: Response) {
  const qSchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    type: z.enum(['INCOME', 'EXPENSE']).optional(),
    categoryId: z.string().optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    sort: z.enum(['occurredAt:asc','occurredAt:desc','amountCents:asc','amountCents:desc']).default('occurredAt:desc'),
  });
  const qp = qSchema.parse(req.query);
  const [sortField, sortDir] = qp.sort.split(':') as ['occurredAt'|'amountCents','asc'|'desc'];

  const where = {
    userId: req.userId!,
    type: qp.type,
    categoryId: qp.categoryId,
    ...(qp.from || qp.to ? { occurredAt: { gte: qp.from, lte: qp.to } } : {}),
  };

  const total = await prisma.transaction.count({ where });
  const items = await prisma.transaction.findMany({
    where,
    orderBy: { [sortField]: sortDir },
    skip: (qp.page - 1) * qp.pageSize,
    take: qp.pageSize,
  });
  res.json({ total, page: qp.page, pageSize: qp.pageSize, items });
}

export async function getTransaction(req: Request, res: Response) {
  const tx = await prisma.transaction.findFirst({
    where: { id: req.params.id, userId: req.userId! },
  });
  if (!tx) return res.status(404).json({ error: 'Not found' });
  res.json({ transaction: tx });
}

export async function createTransaction(req: Request, res: Response) {
  const data = createSchema.parse(req.body);
  // optional ownership guard for category
  if (data.categoryId) {
    const cat = await prisma.category.findFirst({ where: { id: data.categoryId, userId: req.userId! } });
    if (!cat) return res.status(400).json({ error: 'Invalid categoryId' });
    if (cat.type !== data.type) return res.status(400).json({ error: 'Category type mismatch' });
  }
  const created = await prisma.transaction.create({
    data: { ...data, userId: req.userId! },
  });
  res.status(201).json({ transaction: created });
}

export async function updateTransaction(req: Request, res: Response) {
  const data = updateSchema.parse(req.body);
  if (data.categoryId) {
    const cat = await prisma.category.findFirst({ where: { id: data.categoryId, userId: req.userId! } });
    if (!cat) return res.status(400).json({ error: 'Invalid categoryId' });
    if (data.type && cat.type !== data.type) return res.status(400).json({ error: 'Category type mismatch' });
  }
  const updated = await prisma.transaction.update({
    where: { id: req.params.id },
    data,
  }).catch(() => null);
  if (!updated) return res.status(404).json({ error: 'Not found' });
  res.json({ transaction: updated });
}

export async function deleteTransaction(req: Request, res: Response) {
  const deleted = await prisma.transaction.delete({
    where: { id: req.params.id },
  }).catch(() => null);
  if (!deleted) return res.status(404).json({ error: 'Not found' });
  res.status(204).send();
}

export async function summary(req: Request, res: Response) {
  const qSchema = z.object({
    from: z.coerce.date(),
    to: z.coerce.date(),
    groupBy: z.enum(['type','category']).default('category'),
  });
  const qp = qSchema.parse(req.query);

  const where = {
    userId: req.userId!,
    occurredAt: { gte: qp.from, lte: qp.to },
  };

  if (qp.groupBy === 'type') {
    const data = await prisma.transaction.groupBy({
      by: ['type'],
      _sum: { amountCents: true },
      where,
    });
    return res.json({ data });
  }

  // groupBy category
  const data = await prisma.transaction.groupBy({
    by: ['categoryId', 'type'],
    _sum: { amountCents: true },
    where,
  });
  // Enrich category names
  const catIds = [...new Set(data.map(d => d.categoryId).filter(Boolean) as string[])];
  const cats = await prisma.category.findMany({ where: { id: { in: catIds } } });
  const map = new Map(cats.map(c => [c.id, c.name]));
  const shaped = data.map(d => ({
    categoryId: d.categoryId,
    categoryName: d.categoryId ? map.get(d.categoryId) : null,
    type: d.type,
    amountCents: d._sum.amountCents ?? 0,
  }));
  res.json({ data: shaped });
}
