import type { Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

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