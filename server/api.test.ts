import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { Transaction } from '../src/types';
import {
  startTestServer,
  validInput,
  type TestServer,
} from './test/testServer';

let server: TestServer;
beforeEach(async () => {
  server = await startTestServer();
});
afterEach(() => server.close());

const list = async (query = ''): Promise<Transaction[]> =>
  (await server.request('GET', `/api/transactions${query}`)).body;
const totals = async () =>
  (await server.request('GET', '/api/account/totals')).body;

const invalidInputs: [name: string, changes: object, error: string][] = [
  ['a blank description', { description: '  ' }, 'Enter a description.'],
  [
    'a description over 100 characters',
    { description: 'x'.repeat(101) },
    'Keep the description under 100 characters.',
  ],
  ['a text amount', { amountCents: '-450' }, 'Enter a valid amount.'],
  ['fractional cents', { amountCents: 1.5 }, 'Enter a valid amount.'],
  ['a zero amount', { amountCents: 0 }, "Amount can't be zero."],
  ['a huge amount', { amountCents: 1e12 }, 'Amount is too large.'],
  ['an unknown status', { status: 'x' }, 'Choose a valid status.'],
  ['an unknown type', { type: 'x' }, 'Choose a valid type.'],
  ['an unknown category', { merchantCategory: 'x' }, 'Choose a valid category.'],
  ['an invalid date', { createdAt: 'x' }, 'Enter a valid date.'],
];

describe('GET /api/transactions', () => {
  it('returns every transaction, newest first', async () => {
    const { status, body } = await server.request('GET', '/api/transactions');
    expect(status).toBe(200);
    expect(body).toHaveLength(25);
    const times = body.map((t: Transaction) => Date.parse(t.createdAt));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it.each([
    ['?status=pending', ['txn_1022', 'txn_1021', 'txn_1020']],
    ['?type=refund', ['txn_1005']],
    ['?category=health', ['txn_1018']],
    ['?search=netflix', ['txn_1007']],
    ['?search=%20NetFlix%20', ['txn_1007']],
    ['?search=blue&status=posted&type=purchase&category=dining', ['txn_1002']],
    ['?search=netflix&status=pending', []],
  ])('filters by %s', async (query, ids) => {
    expect((await list(query)).map((t) => t.id)).toEqual(ids);
  });

  it.each(['?status=x', '?type=x', '?category=x', '?search=a&search=b'])(
    'rejects %s',
    async (query) => {
      const res = await server.request('GET', `/api/transactions${query}`);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/^Invalid/);
    },
  );
});

describe('GET /api/account/totals', () => {
  it('nets posted transactions and sums pending charges', async () => {
    expect(await totals()).toEqual({
      balanceCents: 64239,
      pendingAuthCents: 7484,
    });
  });

  it('ignores declined transactions and pending credits', async () => {
    const before = await totals();
    await server.request('POST', '/api/transactions', {
      ...validInput,
      status: 'declined',
    });
    await server.request('POST', '/api/transactions', {
      ...validInput,
      status: 'pending',
      amountCents: 5000,
    });
    expect(await totals()).toEqual(before);
  });
});

describe('POST /api/transactions', () => {
  it('creates a transaction with a new ID in USD', async () => {
    const { status, body } = await server.request(
      'POST',
      '/api/transactions',
      { ...validInput, description: '  TEST COFFEE ' },
    );
    expect(status).toBe(201);
    expect(body).toEqual({ ...validInput, id: 'txn_1026', currency: 'USD' });
    expect(await list()).toContainEqual(body);
    expect((await totals()).balanceCents).toBe(64239 - 450);
  });

  it("ignores an ID and currency sent by the client", async () => {
    const { body } = await server.request('POST', '/api/transactions', {
      ...validInput,
      id: 'txn_1001',
      currency: 'EUR',
    });
    expect(body).toMatchObject({ id: 'txn_1026', currency: 'USD' });
  });

  it.each(invalidInputs)('rejects %s', async (_name, changes, error) => {
    const res = await server.request('POST', '/api/transactions', {
      ...validInput,
      ...changes,
    });
    expect(res).toEqual({ status: 400, body: { error } });
    expect(await list()).toHaveLength(25);
  });

  it('rejects a missing body', async () => {
    const res = await server.request('POST', '/api/transactions');
    expect(res.status).toBe(400);
  });
});

describe('PUT /api/transactions/:id', () => {
  it('updates the transaction and the totals', async () => {
    const res = await server.request(
      'PUT',
      '/api/transactions/txn_1020',
      validInput,
    );
    const expected = { ...validInput, id: 'txn_1020', currency: 'USD' };
    expect(res).toEqual({ status: 200, body: expected });

    const all = await list();
    expect(all).toHaveLength(25);
    expect(all).toContainEqual(expected);
    // Was a pending charge of 2310, now a posted charge of 450.
    expect(await totals()).toEqual({
      balanceCents: 64239 - 450,
      pendingAuthCents: 7484 - 2310,
    });
  });

  it.each(invalidInputs)('rejects %s', async (_name, changes, error) => {
    const before = await list();
    const res = await server.request('PUT', '/api/transactions/txn_1020', {
      ...validInput,
      ...changes,
    });
    expect(res).toEqual({ status: 400, body: { error } });
    expect(await list()).toEqual(before);
  });

  it('returns 404 for an unknown ID', async () => {
    const res = await server.request('PUT', '/api/transactions/x', validInput);
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/transactions/:id', () => {
  it('deletes the transaction and updates the totals', async () => {
    const res = await server.request('DELETE', '/api/transactions/txn_1002');
    expect(res).toEqual({ status: 204, body: null });
    expect((await list()).map((t) => t.id)).not.toContain('txn_1002');
    expect((await totals()).balanceCents).toBe(64239 + 650);
  });

  it('returns 404 for an unknown or already deleted ID', async () => {
    await server.request('DELETE', '/api/transactions/txn_1002');
    for (const id of ['txn_1002', 'x']) {
      const res = await server.request('DELETE', `/api/transactions/${id}`);
      expect(res.status).toBe(404);
    }
    expect(await list()).toHaveLength(24);
  });

  it('never reuses a deleted ID', async () => {
    await server.request('POST', '/api/transactions', validInput);
    await server.request('DELETE', '/api/transactions/txn_1026');
    const { body } = await server.request(
      'POST',
      '/api/transactions',
      validInput,
    );
    expect(body.id).toBe('txn_1027');
  });
});
