import { TransactionRow } from './TransactionRow';
import type { Transaction } from '../types';

interface TransactionListProps {
  transactions: Transaction[];
  isLoading: boolean;
  hasError: boolean;
  selectedId: string | null;
  onSelect: (transaction: Transaction) => void;
}

export function TransactionList({
  transactions,
  isLoading,
  hasError,
  selectedId,
  onSelect,
}: TransactionListProps) {
  if (transactions.length === 0) {
    let message = 'No transactions match your search or filters.';
    if (isLoading) message = 'Loading transactions…';
    if (hasError) message = 'Could not load transactions. Please try again.';
    return <p className="empty-state">{message}</p>;
  }

  return (
    <table className="txn-table" aria-busy={isLoading}>
      <thead>
        <tr>
          <th>Description</th>
          <th>Status</th>
          <th>Date</th>
          <th className="txn-amount">Amount</th>
        </tr>
      </thead>
      <tbody>
        {transactions.map((transaction) => (
          <TransactionRow
            key={transaction.id}
            transaction={transaction}
            isSelected={transaction.id === selectedId}
            onSelect={onSelect}
          />
        ))}
      </tbody>
    </table>
  );
}
