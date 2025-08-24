import { Router } from 'express';
import { auth } from '../../middleware/auth';
import {
  listTransactions, getTransaction, createTransaction,
  updateTransaction, deleteTransaction, summary
} from './transaction.controller';

export const transactionRouter = Router();

transactionRouter.use(auth(true));
transactionRouter.get('/', listTransactions);
transactionRouter.get('/summary', summary);
transactionRouter.get('/:id', getTransaction);
transactionRouter.post('/', createTransaction);
transactionRouter.patch('/:id', updateTransaction);
transactionRouter.delete('/:id', deleteTransaction);
