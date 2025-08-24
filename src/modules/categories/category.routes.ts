import { Router } from 'express';
import { auth } from '../../middleware/auth';
import { createCategory, listCategories, removeCategory } from './category.controller';

export const categoryRouter = Router();

categoryRouter.use(auth(true));
categoryRouter.get('/', listCategories);
categoryRouter.post('/', createCategory);
categoryRouter.delete('/:id', removeCategory);
