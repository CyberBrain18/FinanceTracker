import { Router } from 'express';
import {
	createTransaction,
	getTransactionsByFilter,
    getTransactionsSummary,
    getTransactionById,
    UpdateTransaction,
    deleteTransaction,
} from '../controllers/transactions.controller.js';

const router = Router();
router.post('/', createTransaction);
router.get('/', getTransactionsByFilter);
router.get('/summary', getTransactionsSummary);
router.get('/:id', getTransactionById);
router.put('/:id', UpdateTransaction);
router.delete('/:id', deleteTransaction);

export default router;