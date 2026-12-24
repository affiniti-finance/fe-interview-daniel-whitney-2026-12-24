import { formatCents } from '../lib/money';
import type { AccountTotals } from '../types';

interface AccountSummaryProps {
  /** `null` until the totals have loaded. */
  totals: AccountTotals | null;
}

export function AccountSummary({ totals }: AccountSummaryProps) {
  return (
    <section className="account-summary" aria-label="Account summary">
      <div className="summary-card">
        <span className="summary-label">Current balance</span>
        <span className="summary-value">
          {totals ? formatCents(totals.balanceCents) : '—'}
        </span>
      </div>
      <div className="summary-card">
        <span className="summary-label">Pending authorizations</span>
        <span className="summary-value">
          {totals ? formatCents(totals.pendingAuthCents) : '—'}
        </span>
      </div>
    </section>
  );
}
