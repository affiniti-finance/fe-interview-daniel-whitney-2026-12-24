import type { AccountTotals, Transaction, TransactionInput } from '../types';
import type { TransactionFilters } from './filters';

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

export function fetchTransactions(
  search: string,
  { status, type, category }: TransactionFilters,
  signal: AbortSignal,
): Promise<Transaction[]> {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  if (type) params.set('type', type);
  if (category) params.set('category', category);
  return getJson(`/api/transactions?${params}`, signal);
}

export function fetchAccountTotals(
  signal: AbortSignal,
): Promise<AccountTotals> {
  return getJson('/api/account/totals', signal);
}

/** Sends a change, throwing the server's message if it is rejected. */
async function send(
  method: 'POST' | 'PUT' | 'DELETE',
  url: string,
  input?: TransactionInput,
): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: input && JSON.stringify(input),
    });
  } catch {
    throw new Error('Could not reach the server. Please try again.');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? 'Something went wrong. Please try again.');
  }
  return res;
}

export async function createTransaction(
  input: TransactionInput,
): Promise<Transaction> {
  return (await send('POST', '/api/transactions', input)).json();
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<Transaction> {
  return (await send('PUT', `/api/transactions/${id}`, input)).json();
}

export async function deleteTransaction(id: string): Promise<void> {
  await send('DELETE', `/api/transactions/${id}`);
}
