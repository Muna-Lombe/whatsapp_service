import assert from 'node:assert/strict';
import test from 'node:test';
import worker, { customerReply } from '../src/worker.js';

class MemoryKV {
  constructor() { this.data = new Map(); }
  async get(key, type) { const value = this.data.get(key); return value && type === 'json' ? JSON.parse(value) : value || null; }
  async put(key, value) { this.data.set(key, value); }
  async delete(key) { this.data.delete(key); }
}

test('catalog commands add a product and checkout an order', async () => {
  const { Store } = await import('../src/store.js');
  const store = new Store(new MemoryKV());
  await store.seedProducts();
  assert.match(await customerReply(store, '260000000000', 'catalog'), /Premium Maize Flour/);
  assert.match(await customerReply(store, '260000000000', 'add kat-001 2'), /added to your cart/i);
  assert.match(await customerReply(store, '260000000000', 'cart'), /\$7\.00/);
  const reply = await customerReply(store, '260000000000', 'checkout');
  assert.match(reply, /Order KAT-[A-Z0-9]+ is received/);
  assert.equal((await store.orders()).length, 1);
});

test('cart cannot exceed available inventory', async () => {
  const { Store } = await import('../src/store.js');
  const store = new Store(new MemoryKV());
  await store.seedProducts();
  await assert.rejects(() => store.addToCart('260000000000', 'KAT-001', 49), /Only 48/);
});

test('operator API seeds and lists the catalog only with the admin key', async () => {
  const env = { KATUNDU_STORE: new MemoryKV(), ADMIN_API_KEY: 'test-admin-key' };
  const unauthorized = await worker.fetch(new Request('https://katundu.example/api/products'), env);
  assert.equal(unauthorized.status, 401);
  const seed = await worker.fetch(new Request('https://katundu.example/api/admin/seed', { method: 'POST', headers: { authorization: 'Bearer test-admin-key' } }), env);
  assert.equal(seed.status, 200);
  const products = await worker.fetch(new Request('https://katundu.example/api/products', { headers: { authorization: 'Bearer test-admin-key' } }), env);
  assert.equal((await products.json()).products.length, 12);
});
