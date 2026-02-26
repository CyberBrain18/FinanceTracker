import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import transactionRouter from './routes/transactions.routes.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/transactions', transactionRouter);

const port = Number(process.env.PORT) || 4000;

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
});