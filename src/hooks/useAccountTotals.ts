import { useEffect, useState } from 'react';
import { fetchAccountTotals } from '../lib/api';
import type { AccountTotals } from '../types';

/**
 * Account-wide totals from the server, or `null` if they aren't available.
 * Reloads whenever `dataVersion` changes.
 */
export function useAccountTotals(dataVersion: number): AccountTotals | null {
  const [totals, setTotals] = useState<AccountTotals | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchAccountTotals(controller.signal)
      .then(setTotals)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        // Show nothing rather than totals that may now be wrong.
        setTotals(null);
      });
    return () => controller.abort();
  }, [dataVersion]);

  return totals;
}
