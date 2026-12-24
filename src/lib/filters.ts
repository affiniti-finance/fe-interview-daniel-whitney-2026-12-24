import type {
  MerchantCategory,
  TransactionStatus,
  TransactionType,
} from '../types';

/** `null` means "no restriction" for that field. */
export interface TransactionFilters {
  status: TransactionStatus | null;
  type: TransactionType | null;
  category: MerchantCategory | null;
}

export const NO_FILTERS: TransactionFilters = {
  status: null,
  type: null,
  category: null,
};
