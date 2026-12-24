import 'react-router';
import { createRequestHandler } from '@react-router/express';
import express from 'express';
import { CATEGORIES, STATUSES, TYPES } from '../src/lib/options';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from './store';
import { filterTransactions, getAccountTotals } from './transactions';
import { parseTransactionInput } from './validation';

// Simulates a slow network. Skipped in tests to keep them fast.
const DELAY_MS = process.env.NODE_ENV === 'test' ? 0 : 500;

export const app = express();

app.use(express.json());

app.get('/api/transactions', async (req, res) => {
  const { search = '', status, type, category } = req.query;
  const statusFilter = STATUSES.find((s) => s === status) ?? null;
  const typeFilter = TYPES.find((t) => t === type) ?? null;
  const categoryFilter = CATEGORIES.find((c) => c === category) ?? null;

  // Reject unknown values rather than silently returning unfiltered rows.
  if (
    typeof search !== 'string' ||
    (status !== undefined && statusFilter === null) ||
    (type !== undefined && typeFilter === null) ||
    (category !== undefined && categoryFilter === null)
  ) {
    res
      .status(400)
      .json({ error: 'Invalid search, status, type, or category' });
    return;
  }

  await new Promise(resolve => setTimeout(resolve, DELAY_MS));

  res.json(
    filterTransactions(listTransactions(), search, {
      status: statusFilter,
      type: typeFilter,
      category: categoryFilter,
    }),
  );
});

app.post('/api/transactions', (req, res) => {
  const parsed = parseTransactionInput(req.body);
  if ('error' in parsed) {
    res.status(400).json(parsed);
    return;
  }
  res.status(201).json(createTransaction(parsed.input));
});

app.put('/api/transactions/:id', (req, res) => {
  const parsed = parseTransactionInput(req.body);
  if ('error' in parsed) {
    res.status(400).json(parsed);
    return;
  }
  const updated = updateTransaction(req.params.id, parsed.input);
  if (!updated) {
    res.status(404).json({ error: 'This transaction no longer exists.' });
    return;
  }
  res.json(updated);
});

app.delete('/api/transactions/:id', (req, res) => {
  if (!deleteTransaction(req.params.id)) {
    res.status(404).json({ error: 'This transaction no longer exists.' });
    return;
  }
  res.status(204).end();
});

app.get('/api/account/totals', (_req, res) => {
  res.json(getAccountTotals(listTransactions()));
});

app.use(
  createRequestHandler({
    build: () => import('virtual:react-router/server-build'),
  }),
);
