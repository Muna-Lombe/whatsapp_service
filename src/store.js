import { MOCK_PRODUCTS } from './catalog.js';

const PRODUCT_INDEX_KEY = 'catalog:index';
const productKey = (sku) => `catalog:product:${sku}`;
const cartKey = (customer) => `cart:${customer}`;
const orderKey = (id) => `order:${id}`;
const orderIndexKey = 'orders:index';
const processedKey = (id) => `webhook:processed:${id}`;

export class Store {
  constructor(kv) {
    this.kv = kv;
  }

  async seedProducts() {
    for (const product of MOCK_PRODUCTS) await this.kv.put(productKey(product.sku), JSON.stringify(product));
    await this.kv.put(PRODUCT_INDEX_KEY, JSON.stringify(MOCK_PRODUCTS.map(({ sku }) => sku)));
    return MOCK_PRODUCTS;
  }

  async products() {
    const skus = await this.kv.get(PRODUCT_INDEX_KEY, 'json') || [];
    return (await Promise.all(skus.map((sku) => this.kv.get(productKey(sku), 'json')))).filter(Boolean);
  }

  async product(sku) {
    return this.kv.get(productKey(sku.toUpperCase()), 'json');
  }

  async cart(customer) {
    return await this.kv.get(cartKey(customer), 'json') || { customer, items: [], updatedAt: new Date().toISOString() };
  }

  async addToCart(customer, sku, quantity) {
    const product = await this.product(sku);
    if (!product) throw new Error(`Product ${sku.toUpperCase()} was not found.`);
    if (!Number.isInteger(quantity) || quantity < 1) throw new Error('Quantity must be a whole number greater than zero.');
    const cart = await this.cart(customer);
    const existing = cart.items.find((item) => item.sku === product.sku);
    const nextQuantity = (existing?.quantity || 0) + quantity;
    if (nextQuantity > product.stock) throw new Error(`Only ${product.stock} ${product.unit} of ${product.name} are available.`);
    if (existing) existing.quantity = nextQuantity;
    else cart.items.push({ sku: product.sku, name: product.name, price: product.price, currency: product.currency, quantity });
    cart.updatedAt = new Date().toISOString();
    await this.kv.put(cartKey(customer), JSON.stringify(cart));
    return cart;
  }

  async removeFromCart(customer, sku) {
    const cart = await this.cart(customer);
    const before = cart.items.length;
    cart.items = cart.items.filter((item) => item.sku !== sku.toUpperCase());
    cart.updatedAt = new Date().toISOString();
    await this.kv.put(cartKey(customer), JSON.stringify(cart));
    return before !== cart.items.length;
  }

  async checkout(customer) {
    const cart = await this.cart(customer);
    if (!cart.items.length) throw new Error('Your cart is empty. Reply CATALOG to start shopping.');
    const id = `KAT-${crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase()}`;
    const total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order = { id, customer, items: cart.items, total, currency: cart.items[0].currency, status: 'pending', createdAt: new Date().toISOString() };
    await this.kv.put(orderKey(id), JSON.stringify(order));
    const ids = await this.kv.get(orderIndexKey, 'json') || [];
    await this.kv.put(orderIndexKey, JSON.stringify([id, ...ids].slice(0, 500)));
    await this.kv.delete(cartKey(customer));
    return order;
  }

  async orders() {
    const ids = await this.kv.get(orderIndexKey, 'json') || [];
    return (await Promise.all(ids.map((id) => this.kv.get(orderKey(id), 'json')))).filter(Boolean);
  }

  async updateOrder(id, status) {
    const order = await this.kv.get(orderKey(id), 'json');
    if (!order) return null;
    order.status = status;
    order.updatedAt = new Date().toISOString();
    await this.kv.put(orderKey(id), JSON.stringify(order));
    return order;
  }

  async isProcessed(id) { return Boolean(await this.kv.get(processedKey(id))); }
  async markProcessed(id) { await this.kv.put(processedKey(id), '1', { expirationTtl: 86400 * 7 }); }
}
