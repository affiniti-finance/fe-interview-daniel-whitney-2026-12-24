import fc from 'fast-check';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { CATEGORIES, STATUSES, TYPES } from '../src/lib/options';
import type { Transaction, TransactionInput } from '../src/types';
import { startTestServer, type TestServer } from './test/testServer';

/**
 * Runs random sequences of creates, updates, and deletes against the real API
 * and a plain Map. After every step, a randomly filtered list and the totals
 * must match what the Map says they should be.
 */

const input: fc.Arbitrary<TransactionInput> = fc.record({
  description: fc.constantFrom('BLUE BOTTLE', 'Blue Apron', 'UBER 50%', 'é&?'),
  amountCents: fc
    .integer({ min: -100_000, max: 100_000 })
    .filter((cents) => cents !== 0),
  status: fc.constantFrom(...STATUSES),
  type: fc.constantFrom(...TYPES),
  merchantCategory: fc.constantFrom(...CATEGORIES),
  createdAt: fc
    .integer({ min: Date.UTC(2026, 4), max: Date.UTC(2026, 6) })
    .map((time) => new Date(time).toISOString()),
});

const change = fc.oneof(
  fc.record({ kind: fc.constant('create' as const), input }),
  // `pick` chooses which existing transaction to act on.
  fc.record({ kind: fc.constant('update' as const), pick: fc.nat(), input }),
  fc.record({ kind: fc.constant('delete' as const), pick: fc.nat() }),
);

const optional = <T>(values: T[]) =>
  fc.option(fc.constantFrom(...values), { nil: undefined });
const query = fc.record({
  search: optional(['blue', 'UBER', '%', 'é&', ' bottle ']),
  status: optional(STATUSES),
  type: optional(TYPES),
  category: optional(CATEGORIES),
});

let server: TestServer;
beforeAll(async () => {
  server = await startTestServer();
});
afterAll(() => server.close());

const byId = (a: Transaction, b: Transaction) => a.id.localeCompare(b.id);

it('stays consistent through any sequence of changes', async () => {
  await fc.assert(
    fc.asyncProperty(
      fc.array(fc.tuple(change, query), { minLength: 1, maxLength: 12 }),
      async (steps) => {
        const start = await server.request('GET', '/api/transactions');
        const model = new Map<string, Transaction>(
          start.body.map((t: Transaction) => [t.id, t]),
        );

        for (const [step, filters] of steps) {
          if (step.kind === 'create') {
            const res = await server.request(
              'POST',
              '/api/transactions',
              step.input,
            );
            expect(res.status).toBe(201);
            expect(model.has(res.body.id)).toBe(false);
            model.set(res.body.id, {
              ...step.input,
              id: res.body.id,
              currency: 'USD',
            });
          } else if (model.size > 0) {
            const id = [...model.keys()][step.pick % model.size];
            const path = `/api/transactions/${id}`;
            if (step.kind === 'update') {
              const res = await server.request('PUT', path, step.input);
              expect(res.status).toBe(200);
              model.set(id, { ...step.input, id, currency: 'USD' });
            } else {
              expect((await server.request('DELETE', path)).status).toBe(204);
              model.delete(id);
            }
          }

          const expected: Transaction[] = [];
          let balanceCents = 0;
          let pendingAuthCents = 0;
          for (const t of model.values()) {
            if (t.status === 'posted') balanceCents += t.amountCents;
            if (t.status === 'pending') {
              pendingAuthCents += Math.max(0, -t.amountCents);
            }
            const term = filters.search?.trim().toLowerCase();
            if (term && !t.description.toLowerCase().includes(term)) continue;
            if (filters.status && t.status !== filters.status) continue;
            if (filters.type && t.type !== filters.type) continue;
            if (filters.category && t.merchantCategory !== filters.category) {
              continue;
            }
            expected.push(t);
          }

          const params = new URLSearchParams();
          for (const [name, value] of Object.entries(filters)) {
            if (value) params.set(name, value);
          }
          const { body: rows } = await server.request(
            'GET',
            `/api/transactions?${params}`,
          );
          expect([...rows].sort(byId)).toEqual(expected.sort(byId));
          const times = rows.map((t: Transaction) => Date.parse(t.createdAt));
          expect(times).toEqual([...times].sort((a, b) => b - a));

          const totals = await server.request('GET', '/api/account/totals');
          expect(totals.body).toEqual({ balanceCents, pendingAuthCents });
        }
      },
    ),
    { numRuns: 100 },
  );
}, 30_000);
