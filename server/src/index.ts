import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { prisma } from './lib/prisma.js';
import { errorHandler } from './middleware/error.middleware.js';
import transactionRouter from './routes/transactions.routes.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', async (_req, res, next) => {
  try {
    await prisma.$runCommandRaw({ ping: 1 });
    res.status(200).json({ status: 'ok', database: 'up' });
  } catch (error) {
    next(error);
  }
});
app.use('/transactions', transactionRouter);

app.use(errorHandler);

const port = Number(process.env.PORT) || 4000;

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});