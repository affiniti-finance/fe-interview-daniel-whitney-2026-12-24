import { useState } from 'react';
import { formatDateTime } from '../lib/dates';
import { formatCents } from '../lib/money';
import type { Transaction } from '../types';
import { DetailPanel } from './DetailPanel';

interface TransactionDetailProps {
  transaction: Transaction;
  /** Shown above the buttons, e.g. when the row is hidden by a filter. */
  note?: string;
  onClose: () => void;
  onEdit: () => void;
  /** Rejects with a user-facing message if the delete fails. */
  onDelete: () => Promise<void>;
}

export function TransactionDetail({
  transaction,
  note,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    setIsDeleting(true);
    setError('');
    try {
      await onDelete();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete.');
      setIsDeleting(false);
      setIsConfirming(false);
    }
  };

  return (
    <DetailPanel title="Transaction detail" onClose={onClose}>
      <dl className="txn-detail-grid">
        <dt>Description</dt>
        <dd>{transaction.description}</dd>

        <dt>Amount</dt>
        <dd>{formatCents(transaction.amountCents, transaction.currency)}</dd>

        <dt>Status</dt>
        <dd>{transaction.status}</dd>

        <dt>Type</dt>
        <dd>{transaction.type}</dd>

        <dt>Category</dt>
        <dd>{transaction.merchantCategory}</dd>

        <dt>Date</dt>
        <dd>{formatDateTime(transaction.createdAt)}</dd>

        <dt>Currency</dt>
        <dd>{transaction.currency}</dd>

        <dt>ID</dt>
        <dd className="txn-detail-id">{transaction.id}</dd>
      </dl>

      {error ? (
        <p className="panel-message panel-message--error" role="alert">
          {error}
        </p>
      ) : (
        <p className="panel-message">
          {isConfirming ? 'Delete this transaction?' : note}
        </p>
      )}

      <div className="panel-actions">
        {isConfirming ? (
          <>
            <button
              type="button"
              className="button button--danger"
              disabled={isDeleting}
              onClick={handleDelete}
            >
              {isDeleting ? 'Deleting…' : 'Yes, delete'}
            </button>
            <button
              type="button"
              className="button"
              autoFocus
              disabled={isDeleting}
              onClick={() => setIsConfirming(false)}
            >
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="button" className="button" onClick={onEdit}>
              Edit
            </button>
            <button
              type="button"
              className="button button--danger-text"
              onClick={() => {
                setError('');
                setIsConfirming(true);
              }}
            >
              Delete
            </button>
          </>
        )}
      </div>
    </DetailPanel>
  );
}
