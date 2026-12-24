import type { TransactionFilters } from '../src/lib/filters';
import type { AccountTotals, Transaction } from '../src/types';

/** Keeps the transactions that match the search and every active filter. */
export function filterTransactions(
  transactions: Transaction[],
  search: string,
  { status, type, category }: TransactionFilters,
): Transaction[] {
  const term = search.trim().toLowerCase();
  return transactions.filter(
    (t) =>
      t.description.toLowerCase().includes(term) &&
      (status === null || t.status === status) &&
      (type === null || t.type === type) &&
      (category === null || t.merchantCategory === category),
  );
}

/** Totals for the whole account, independent of any search or filter. */
export function getAccountTotals(transactions: Transaction[]): AccountTotals {
  let balanceCents = 0;
  let pendingAuthCents = 0;
  for (const { status, amountCents } of transactions) {
    if (status === 'posted') balanceCents += amountCents;
    if (status === 'pending' && amountCents < 0) pendingAuthCents -= amountCents;
  }
  return { balanceCents, pendingAuthCents };
}
