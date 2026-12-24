import { useEffect, useMemo, useState } from 'react';
import { fetchTransactions } from '../lib/api';
import { debounce } from '../lib/debounce';
import { NO_FILTERS, type TransactionFilters } from '../lib/filters';
import type { Transaction } from '../types';

export interface UseTransactions {
  /** The rows the server returned for the current search and filters. */
  results: Transaction[];
  /** True while a request is in flight; `results` still holds the old rows. */
  isLoading: boolean;
  /** True if the latest request failed. */
  hasError: boolean;
  /** Current value of the search box. */
  query: string;
  /** Update the search query. */
  onSearch: (value: string) => void;
  /** Selected status and type filters. */
  filters: TransactionFilters;
  /** Replace the status and type filters. */
  setFilters: (filters: TransactionFilters) => void;
}

/**
 * Owns the search and filter inputs, and loads the matching rows.
 *
 * All matching happens on the server. Searching is debounced so we don't send
 * a request on every keystroke. Reloads whenever `dataVersion` changes.
 */
export function useTransactions(dataVersion: number): UseTransactions {
  const [results, setResults] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [query, setQuery] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState(NO_FILTERS);

  useEffect(() => {
    // Aborting the previous request stops a slow, outdated response from
    // overwriting a newer one.
    const controller = new AbortController();
    setIsLoading(true);
    setHasError(false);
    fetchTransactions(searchTerm, filters, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setResults(data);
        setIsLoading(false);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error(error);
        setResults([]);
        setHasError(true);
        setIsLoading(false);
      });
    return () => controller.abort();
  }, [searchTerm, filters, dataVersion]);

  const debouncedSearch = useMemo(() => debounce(setSearchTerm, 250), []);

  const onSearch = (value: string) => {
    setQuery(value);
    debouncedSearch(value);
  };

  return {
    results,
    isLoading,
    hasError,
    query,
    onSearch,
    filters,
    setFilters,
  };
}
