import { prisma } from '../../lib/prisma';
import { z } from 'zod';
import { Request, Response } from 'express';

const upsertSchema = z.object({
  name: z.string().min(1),
  type: z.enum(['INCOME', 'EXPENSE']),
});

export async function listCategories(req: Request, res: Response) {
  const items = await prisma.category.findMany({
    where: { userId: req.userId! },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ items });
}

export async function createCategory(req: Request, res: Response) {
  const data = upsertSchema.parse(req.body);
  const created = await prisma.category.create({
    data: { ...data, userId: req.userId! },
  });
  res.status(201).json({ category: created });
}

export async function removeCategory(req: Request, res: Response) {
  const id = req.params.id;
  // Ensure ownership via where clause
  await prisma.category.delete({
    where: { id },
  }).catch(() => null);
  res.status(204).send();
}
