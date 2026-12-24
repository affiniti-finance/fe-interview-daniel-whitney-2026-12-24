import { seedTransactions } from '../src/data/seed';
import type { Transaction, TransactionInput } from '../src/types';

/**
 * In-memory transactions, starting from the seed rows. Changes last until the
 * server restarts.
 */
let transactions: Transaction[] = [...seedTransactions];

// Only ever counts up, so a deleted transaction's ID is never reused.
let nextId =
  Math.max(...seedTransactions.map((t) => Number(t.id.replace('txn_', '')))) + 1;

/** Every transaction, newest first. */
export function listTransactions(): Transaction[] {
  return [...transactions].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

export function createTransaction(input: TransactionInput): Transaction {
  const created = { ...input, id: `txn_${nextId++}`, currency: 'USD' };
  transactions.push(created);
  return created;
}

/** Returns the updated transaction, or `null` if the ID doesn't exist. */
export function updateTransaction(
  id: string,
  input: TransactionInput,
): Transaction | null {
  const existing = transactions.find((t) => t.id === id);
  if (!existing) return null;
  const updated = { ...existing, ...input };
  transactions = transactions.map((t) => (t.id === id ? updated : t));
  return updated;
}

/** Returns whether a transaction was deleted. */
export function deleteTransaction(id: string): boolean {
  const countBefore = transactions.length;
  transactions = transactions.filter((t) => t.id !== id);
  return transactions.length < countBefore;
}
