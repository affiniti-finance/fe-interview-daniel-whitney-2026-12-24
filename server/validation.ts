import { CATEGORIES, STATUSES, TYPES } from '../src/lib/options';
import type { TransactionInput } from '../src/types';

const MAX_DESCRIPTION_LENGTH = 100;
const MAX_AMOUNT_CENTS = 100_000_000_000; // $1 billion

/** Checks a request body, returning clean input or a message for the user. */
export function parseTransactionInput(
  body: unknown,
): { input: TransactionInput } | { error: string } {
  const fields = (body ?? {}) as Record<string, unknown>;

  const description =
    typeof fields.description === 'string' ? fields.description.trim() : '';
  if (!description) return { error: 'Enter a description.' };
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return {
      error: `Keep the description under ${MAX_DESCRIPTION_LENGTH} characters.`,
    };
  }

  const { amountCents } = fields;
  if (typeof amountCents !== 'number' || !Number.isInteger(amountCents)) {
    return { error: 'Enter a valid amount.' };
  }
  if (amountCents === 0) return { error: "Amount can't be zero." };
  if (Math.abs(amountCents) > MAX_AMOUNT_CENTS) {
    return { error: 'Amount is too large.' };
  }

  const status = STATUSES.find((s) => s === fields.status);
  if (!status) return { error: 'Choose a valid status.' };
  const type = TYPES.find((t) => t === fields.type);
  if (!type) return { error: 'Choose a valid type.' };
  const merchantCategory = CATEGORIES.find((c) => c === fields.merchantCategory);
  if (!merchantCategory) return { error: 'Choose a valid category.' };

  const time =
    typeof fields.createdAt === 'string' ? Date.parse(fields.createdAt) : NaN;
  if (Number.isNaN(time)) return { error: 'Enter a valid date.' };

  return {
    input: {
      description,
      amountCents,
      status,
      type,
      merchantCategory,
      createdAt: new Date(time).toISOString(),
    },
  };
}
