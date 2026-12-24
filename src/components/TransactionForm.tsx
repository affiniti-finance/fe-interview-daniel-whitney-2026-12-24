import { useEffect, useId, useState, type FormEvent } from 'react';
import { toDateTimeInput } from '../lib/dates';
import { parseCents } from '../lib/money';
import { CATEGORIES, STATUSES, TYPES } from '../lib/options';
import type { Transaction, TransactionInput } from '../types';
import { DetailPanel } from './DetailPanel';

interface TransactionFormProps {
  /** The transaction to edit, or `null` to create one. */
  transaction: Transaction | null;
  /** Rejects with a user-facing message if the save fails. */
  onSave: (input: TransactionInput) => Promise<void>;
  onCancel: () => void;
  onClose: () => void;
  /** Reports whether closing now would lose changes. */
  onDirtyChange: (isDirty: boolean) => void;
}

/** What is currently typed. Amount and date stay as text until saved. */
function getInitialDraft(transaction: Transaction | null) {
  return {
    description: transaction?.description ?? '',
    amount: transaction ? (transaction.amountCents / 100).toFixed(2) : '',
    status: transaction?.status ?? 'pending',
    type: transaction?.type ?? 'purchase',
    merchantCategory: transaction?.merchantCategory ?? 'shopping',
    createdAt: toDateTimeInput(
      transaction?.createdAt ?? new Date().toISOString(),
    ),
  };
}

type Draft = ReturnType<typeof getInitialDraft>;

export function TransactionForm({
  transaction,
  onSave,
  onCancel,
  onClose,
  onDirtyChange,
}: TransactionFormProps) {
  const id = useId();
  const [initial] = useState(() => getInitialDraft(transaction));
  const [draft, setDraft] = useState<Draft>(initial);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const isDirty = (Object.keys(initial) as (keyof Draft)[]).some(
    (key) => draft[key] !== initial[key],
  );
  useEffect(() => {
    onDirtyChange(isDirty && !isSaving);
    return () => onDirtyChange(false);
  }, [isDirty, isSaving, onDirtyChange]);

  const update = (changes: Partial<Draft>) => setDraft({ ...draft, ...changes });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const amountCents = parseCents(draft.amount);
    if (!draft.description.trim()) return setError('Enter a description.');
    if (!amountCents) return setError('Enter an amount, like -12.34.');
    if (!draft.createdAt) return setError('Enter a valid date.');

    setIsSaving(true);
    setError('');
    try {
      await onSave({
        description: draft.description,
        amountCents,
        status: draft.status,
        type: draft.type,
        merchantCategory: draft.merchantCategory,
        // The input drops seconds, so keep the original unless it was changed.
        createdAt:
          transaction && draft.createdAt === initial.createdAt
            ? transaction.createdAt
            : new Date(draft.createdAt).toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.');
      setIsSaving(false);
    }
  };

  return (
    <DetailPanel
      title={transaction ? 'Edit transaction' : 'New transaction'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate>
        <fieldset className="panel-fieldset" disabled={isSaving}>
          <dl className="txn-detail-grid">
            <dt>
              <label htmlFor={`${id}-description`}>Description</label>
            </dt>
            <dd>
              <input
                id={`${id}-description`}
                className="field"
                autoFocus
                maxLength={100}
                value={draft.description}
                onChange={(e) => update({ description: e.target.value })}
              />
            </dd>

            <dt>
              <label htmlFor={`${id}-amount`}>Amount</label>
            </dt>
            <dd>
              <input
                id={`${id}-amount`}
                className="field"
                placeholder="-12.34"
                aria-describedby={`${id}-message`}
                value={draft.amount}
                onChange={(e) => update({ amount: e.target.value })}
              />
            </dd>

            <dt>
              <label htmlFor={`${id}-status`}>Status</label>
            </dt>
            <dd>
              <Select
                id={`${id}-status`}
                options={STATUSES}
                value={draft.status}
                onChange={(status) => update({ status })}
              />
            </dd>

            <dt>
              <label htmlFor={`${id}-type`}>Type</label>
            </dt>
            <dd>
              <Select
                id={`${id}-type`}
                options={TYPES}
                value={draft.type}
                onChange={(type) => update({ type })}
              />
            </dd>

            <dt>
              <label htmlFor={`${id}-category`}>Category</label>
            </dt>
            <dd>
              <Select
                id={`${id}-category`}
                options={CATEGORIES}
                value={draft.merchantCategory}
                onChange={(merchantCategory) => update({ merchantCategory })}
              />
            </dd>

            <dt>
              <label htmlFor={`${id}-date`}>Date</label>
            </dt>
            <dd>
              <input
                id={`${id}-date`}
                type="datetime-local"
                className="field"
                value={draft.createdAt}
                onChange={(e) => update({ createdAt: e.target.value })}
              />
            </dd>

            <dt>Currency</dt>
            <dd>{transaction?.currency ?? 'USD'}</dd>

            {transaction && (
              <>
                <dt>ID</dt>
                <dd className="txn-detail-id">{transaction.id}</dd>
              </>
            )}
          </dl>

          <p
            id={`${id}-message`}
            className={
              error ? 'panel-message panel-message--error' : 'panel-message'
            }
            role={error ? 'alert' : undefined}
          >
            {error || 'Negative = charge, positive = credit.'}
          </p>

          <div className="panel-actions">
            <button type="submit" className="button button--primary">
              {isSaving ? 'Saving…' : 'Save'}
            </button>
            <button type="button" className="button" onClick={onCancel}>
              Cancel
            </button>
          </div>
        </fieldset>
      </form>
    </DetailPanel>
  );
}

interface SelectProps<T extends string> {
  id: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
}

function Select<T extends string>({
  id,
  options,
  value,
  onChange,
}: SelectProps<T>) {
  return (
    <select
      id={id}
      className="field field--select"
      value={value}
      onChange={(event) =>
        onChange(options.find((o) => o === event.target.value) ?? value)
      }
    >
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}
