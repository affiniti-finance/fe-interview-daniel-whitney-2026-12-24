import type {
  MerchantCategory,
  TransactionStatus,
  TransactionType,
} from '../types';

export const STATUSES: TransactionStatus[] = ['pending', 'posted', 'declined'];

export const TYPES: TransactionType[] = [
  'purchase',
  'refund',
  'transfer',
  'fee',
  'interest',
];

export const CATEGORIES: MerchantCategory[] = [
  'groceries',
  'travel',
  'dining',
  'payroll',
  'utilities',
  'entertainment',
  'shopping',
  'health',
  'transfer',
  'income',
  'fees',
];
