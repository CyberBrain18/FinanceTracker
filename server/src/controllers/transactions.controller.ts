import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../errors/app-error.js';

interface TransactionParams {
  id: string;
}

interface UpdateTransactionRequest {
  title?: string;
  amount?: number;
  category?: string;
  date?: string;
}

const objectIdRegex = /^[a-f\d]{24}$/i;

const assertValidTransactionId = (id: string): void => {
  if (!objectIdRegex.test(id)) {
    throw new AppError(400, 'Invalid transaction ID format');
  }
};

interface CreateTransactionRequest {
  title: string;
  amount: number;
  category: string;
  date: string; // ISO string
}

export const createTransaction = async(
    req: Request<{}, {}, CreateTransactionRequest>,
    res: Response
): Promise<void> => {
    const {title, amount, category, date} = req.body;
    if (!title || amount === undefined || !category) {
        res.status(400).json({error: "title, amount and category are required"});
        return;
    }
    try {
        const transaction = await prisma.transaction.create({
            data: {
                title,
                amount, 
                category, 
                date: date?new Date(date): new Date(),
            },
        });
        res.status(201).json(transaction);
    }catch(error) {
        res.status(500).json({error: "Failed to create transaction"});
    }
};

export const getTransactions = async (_req: Request, res: Response): Promise<void> => {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { date: 'desc' },
    });
    res.status(200).json(transactions);
  } catch {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

interface GetTransactionsQuery {
  category?: string;
  from?: string;
  to?: string;
}

export const getTransactionsByFilter = async (
  req: Request<{}, {}, {}, GetTransactionsQuery>,
  res: Response
): Promise<void>=> {
  const {category, from, to} = req.query;

  const where: {
    category?: string;
    date?: {gte?: Date, lte?: Date};
  } = {};
  if (typeof category === 'string' && category.trim().length>0) {
    where.category = category.trim();
  }

  const dateFilter: {gte?: Date; lte?: Date} = {};

  if (typeof from === 'string' && from.length > 0) {
    const fromDate = new Date(from);
    if (Number.isNaN(fromDate.getTime())) {
      res.status(400).json({error: "Invalid 'from' date"});
      return;
    }
    dateFilter.gte = fromDate;
  }
  if (typeof to === 'string' && to.length > 0) {
    const toDate = new Date(to);
    if (Number.isNaN(toDate.getTime())) {
      res.status(400).json({error: "Invalid to date"});
      return;
    }
    dateFilter.lte = toDate;
  }
  if (dateFilter.gte && dateFilter.lte && dateFilter.gte > dateFilter.lte) {
    res.status(400).json({ error: 'from must be before or equal to to' });
    return;
  }

  if (dateFilter.gte || dateFilter.lte) {
    where.date = dateFilter;
  }

  try {
    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    res.status(200).json(transactions);
  } catch {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

export const getTransactionById = async (
  req: Request<TransactionParams>,
  res: Response
): Promise<void> => {
  const { id } = req.params;
  assertValidTransactionId(id);

  const transaction = await prisma.transaction.findUnique({ where: { id } });
  
  if (!transaction) {
    throw new AppError(404, 'Transacation not found');
  }

  res.status(200).json(transaction);
};

export const UpdateTransaction = async (
  req: Request<TransactionParams, {}, UpdateTransactionRequest>,
  res: Response
): Promise<void> => {
  const {id} = req.params;
  assertValidTransactionId(id);

  const { title, amount, category, date} = req.body;

  if (
    title === undefined && 
    amount === undefined &&
    category === undefined &&
    date === undefined
  ) {
    throw new AppError(400, 'At least one field (title, amount, category or date) must be provided for update');
  }
  if (amount !== undefined && (typeof amount !== 'number' || Number.isNaN(amount))) {
    throw new AppError(400, 'Amount must be a valid number');
  }
  if (date !== undefined && (typeof date !== 'string' || new Date(date).toString() === 'Invalid Date')) {
    throw new AppError(400, 'Date must be a valid date string');
  }
  const existing = await prisma.transaction.findUnique({where: {id}});
  if (!existing) {
    throw new AppError(404, 'Transaction not found');
  }
  const parsedDate = 
  date !== undefined ? (()=>{
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) {
      throw new AppError(400, "Invalid Date");
    }
    return d;
  })(): undefined;
  const updated = await prisma.transaction.update({
    where: {id},
    data: {
      ...(title !== undefined ? {title: title.trimEnd()} : {}),
      ...(amount !== undefined ? {amount}: {}),
      ...(category !== undefined ? {category: category.trimEnd()}: {}),
      ...(parsedDate !== undefined ? {date: parsedDate}: {}),
    },
  });
  res.status(200).json(updated);
};

export const deleteTransaction = async (
  req: Request<TransactionParams>,
  res: Response
): Promise<void> => {
  const {id} = req.params;
  assertValidTransactionId(id);
  const existing = await prisma.transaction.findUnique({where: {id}});
  if (!existing) {
    throw new AppError(404, 'Transaction not found');
  }
  await prisma.transaction.delete({where: {id}});
  res.status(204).send();
};

export const getTransactionsSummary = async (
  req: Request<{}, {}, {}, GetTransactionsQuery>,
  res: Response
): Promise<void> => {
  const { category, from, to } = req.query;

  const where: {
    category?: string;
    date?: { gte?: Date; lte?: Date };
  } = {};

  if (typeof category === 'string' && category.trim().length > 0) {
    where.category = category.trim();
  }

  const dateFilter: { gte?: Date; lte?: Date } = {};

  if (typeof from === 'string' && from.length > 0) {
    const fromDate = new Date(from);
    if (Number.isNaN(fromDate.getTime())) {
      throw new AppError(400, "Invalid 'from' date");
    }
    dateFilter.gte = fromDate;
  }

  if (typeof to === 'string' && to.length > 0) {
    const toDate = new Date(to);
    if (Number.isNaN(toDate.getTime())) {
      throw new AppError(400, "Invalid 'to' date");
    }
    dateFilter.lte = toDate;
  }

  if (dateFilter.gte && dateFilter.lte && dateFilter.gte > dateFilter.lte) {
    throw new AppError(400, 'from must be before or equal to to');
  }

  if (dateFilter.gte || dateFilter.lte) {
    where.date = dateFilter;
  }

  const rows = await prisma.transaction.findMany({
    where,
    select: { amount: true, category: true, date: true },
  });

  const totalAmount = rows.reduce((sum, row) => sum + row.amount, 0);

  const byCategory = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.category] = (acc[row.category] ?? 0) + row.amount;
    return acc;
  }, {});

  const byMonth = rows.reduce<Record<string, number>>((acc, row) => {
    const monthKey =
      row.date.getUTCFullYear() + '-' + String(row.date.getUTCMonth() + 1).padStart(2, '0');
    acc[monthKey] = (acc[monthKey] ?? 0) + row.amount;
    return acc;
  }, {});

  res.status(200).json({
    totalTransactions: rows.length,
    totalAmount,
    byCategory,
    byMonth,
  });
};






