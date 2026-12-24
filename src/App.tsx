import { useCallback, useRef, useState } from 'react';
import { AccountSummary } from './components/AccountSummary';
import { FilterDropdowns } from './components/FilterDropdowns';
import { SearchBar } from './components/SearchBar';
import { TransactionDetail } from './components/TransactionDetail';
import { TransactionForm } from './components/TransactionForm';
import { TransactionList } from './components/TransactionList';
import { useAccountTotals } from './hooks/useAccountTotals';
import { useTransactions } from './hooks/useTransactions';
import {
  createTransaction,
  deleteTransaction,
  updateTransaction,
} from './lib/api';
import type { Transaction, TransactionInput } from './types';

/** What the side panel is showing. */
type Panel =
  /** `saved` is set right after a save, so the panel shows the new values. */
  | { mode: 'view'; id: string; saved?: Transaction }
  | { mode: 'edit'; transaction: Transaction }
  | { mode: 'create' };

export default function App() {
  // Bumped after every change so the list and totals reload from the server.
  const [dataVersion, setDataVersion] = useState(0);
  const totals = useAccountTotals(dataVersion);
  const {
    results,
    isLoading,
    hasError,
    query,
    onSearch,
    filters,
    setFilters,
  } = useTransactions(dataVersion);

  const [panel, setPanel] = useState<Panel | null>(null);
  const isDirty = useRef(false);
  const onDirtyChange = useCallback((dirty: boolean) => {
    isDirty.current = dirty;
  }, []);

  /** Switch panels, checking first if that would lose unsaved changes. */
  const openPanel = (next: Panel | null) => {
    if (isDirty.current && !window.confirm('Discard your unsaved changes?')) {
      return;
    }
    setPanel(next);
  };

  /** After a request, move on only if the user hasn't opened something else. */
  const finishPanel = (next: Panel | null) => {
    setPanel((current) => (current === panel ? next : current));
    setDataVersion((version) => version + 1);
  };

  const handleSave = async (input: TransactionInput) => {
    const saved =
      panel?.mode === 'edit'
        ? await updateTransaction(panel.transaction.id, input)
        : await createTransaction(input);
    finishPanel({ mode: 'view', id: saved.id, saved });
  };

  const handleDelete = async (id: string) => {
    await deleteTransaction(id);
    finishPanel(null);
  };

  const viewed =
    panel?.mode === 'view'
      ? (panel.saved ?? results.find((t) => t.id === panel.id))
      : undefined;
  const isHidden =
    viewed !== undefined &&
    !isLoading &&
    !hasError &&
    !results.some((t) => t.id === viewed.id);

  let selectedId: string | null = null;
  if (panel?.mode === 'view') selectedId = panel.id;
  if (panel?.mode === 'edit') selectedId = panel.transaction.id;

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>Account Transactions</h1>
          <p className="account-meta">Account acct_8842 · USD</p>
        </div>
        <button
          type="button"
          className="button button--primary"
          onClick={() => openPanel({ mode: 'create' })}
          disabled={panel?.mode === 'create'}
        >
          Add transaction
        </button>
      </header>

      <AccountSummary totals={totals} />

      <div className="toolbar">
        <SearchBar value={query} onChange={onSearch} />
        <FilterDropdowns filters={filters} onChange={setFilters} />
        <span className="result-count" role="status">
          {isLoading ? 'Loading…' : `${results.length} shown`}
        </span>
      </div>

      <div className="content">
        <TransactionList
          transactions={results}
          isLoading={isLoading}
          hasError={hasError}
          selectedId={selectedId}
          onSelect={({ id }) => {
            if (id !== selectedId) openPanel({ mode: 'view', id });
          }}
        />
        {viewed && (
          <TransactionDetail
            key={viewed.id}
            transaction={viewed}
            note={isHidden ? 'Hidden by your search or filters.' : undefined}
            onClose={() => openPanel(null)}
            onEdit={() => openPanel({ mode: 'edit', transaction: viewed })}
            onDelete={() => handleDelete(viewed.id)}
          />
        )}
        {(panel?.mode === 'edit' || panel?.mode === 'create') && (
          <TransactionForm
            key={selectedId ?? 'new'}
            transaction={panel.mode === 'edit' ? panel.transaction : null}
            onSave={handleSave}
            onCancel={() =>
              setPanel(
                panel.mode === 'edit'
                  ? {
                      mode: 'view',
                      id: panel.transaction.id,
                      saved: panel.transaction,
                    }
                  : null,
              )
            }
            onClose={() => openPanel(null)}
            onDirtyChange={onDirtyChange}
          />
        )}
      </div>
    </div>
  );
}
