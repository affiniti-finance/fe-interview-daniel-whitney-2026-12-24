import type { AddressInfo } from 'node:net';
import { vi } from 'vitest';
import type { TransactionInput } from '../../src/types';

export const validInput: TransactionInput = {
  description: 'TEST COFFEE',
  amountCents: -450,
  status: 'posted',
  type: 'purchase',
  merchantCategory: 'dining',
  createdAt: '2026-07-01T12:00:00.000Z',
};

/** Starts the real app on a free port, with a fresh copy of the seed data. */
export async function startTestServer() {
  vi.resetModules();
  const { app } = await import('../app');
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address() as AddressInfo;

  return {
    async request(method: string, path: string, body?: unknown) {
      const res = await fetch(`http://localhost:${port}${path}`, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      return { status: res.status, body: text ? JSON.parse(text) : null };
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export type TestServer = Awaited<ReturnType<typeof startTestServer>>;
