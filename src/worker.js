import { catalogMessage, formatMoney } from './catalog.js';
import { Store } from './store.js';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });
const text = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });

async function validSignature(request, env, body) {
  if (!env.META_APP_SECRET) return true;
  const signature = request.headers.get('x-hub-signature-256');
  if (!signature?.startsWith('sha256=')) return false;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.META_APP_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  const calculated = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
  return constantTimeEqual(signature.slice(7), calculated);
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return mismatch === 0;
}

async function sendWhatsAppText(env, to, body) {
  if (!env.META_ACCESS_TOKEN || !env.META_PHONE_NUMBER_ID) throw new Error('WhatsApp credentials are not configured.');
  const version = env.META_GRAPH_API_VERSION || 'v21.0';
  const response = await fetch(`https://graph.facebook.com/${version}/${env.META_PHONE_NUMBER_ID}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${env.META_ACCESS_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ messaging_product: 'whatsapp', recipient_type: 'individual', to, type: 'text', text: { preview_url: false, body } })
  });
  if (!response.ok) throw new Error(`WhatsApp API error: ${response.status} ${await response.text()}`);
}

function cartMessage(cart) {
  if (!cart.items.length) return 'Your Katundu cart is empty. Reply CATALOG to browse products.';
  const total = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return `Your Katundu cart\n\n${cart.items.map((item) => `${item.quantity} × ${item.name} (${item.sku}) — ${formatMoney(item.price * item.quantity, item.currency)}`).join('\n')}\n\nTotal: ${formatMoney(total, cart.items[0].currency)}\n\nReply CHECKOUT to place your order.`;
}

async function customerReply(store, customer, message) {
  const input = message.trim();
  const [command = '', ...args] = input.split(/\s+/);
  const action = command.toLowerCase();
  if (['hi', 'hello', 'menu', 'help', 'start'].includes(action)) return 'Welcome to Katundu 🛍️\n\nReply CATALOG to browse products.\nADD <SKU> [quantity] adds an item.\nCART shows your basket.\nCHECKOUT places your order.';
  if (action === 'catalog') return catalogMessage(await store.products());
  if (action === 'category') {
    const category = args.join(' ').toLowerCase();
    const products = (await store.products()).filter((product) => product.category === category);
    return products.length ? catalogMessage(products, `Katundu: ${category}`) : 'That category is not available. Try groceries, fashion, home, or wellness.';
  }
  if (action === 'add') {
    const [sku, quantityString = '1'] = args;
    if (!sku) return 'Please use ADD <SKU> [quantity], for example: ADD KAT-001 2';
    const cart = await store.addToCart(customer, sku, Number(quantityString));
    return `${sku.toUpperCase()} added to your cart.\n\n${cartMessage(cart)}`;
  }
  if (action === 'remove') {
    if (!args[0]) return 'Please use REMOVE <SKU>, for example: REMOVE KAT-001';
    return await store.removeFromCart(customer, args[0]) ? `${args[0].toUpperCase()} was removed from your cart.` : 'That product is not in your cart.';
  }
  if (action === 'cart') return cartMessage(await store.cart(customer));
  if (action === 'checkout') {
    const order = await store.checkout(customer);
    return `Thank you for shopping with Katundu!\n\nOrder ${order.id} is received.\nTotal: ${formatMoney(order.total, order.currency)}\nStatus: pending confirmation\n\nOur team will contact you to arrange payment and delivery.`;
  }
  return 'I did not understand that. Reply HELP to see Katundu shopping commands.';
}

function isAdmin(request, env) {
  return Boolean(env.ADMIN_API_KEY) && request.headers.get('authorization') === `Bearer ${env.ADMIN_API_KEY}`;
}

async function handleApi(request, env, url, store) {
  if (!isAdmin(request, env)) return json({ error: 'Unauthorized' }, 401);
  if (request.method === 'GET' && url.pathname === '/api/products') return json({ products: await store.products() });
  if (request.method === 'POST' && url.pathname === '/api/admin/seed') return json({ products: await store.seedProducts(), seeded: true });
  if (request.method === 'GET' && url.pathname === '/api/orders') return json({ orders: await store.orders() });
  const match = url.pathname.match(/^\/api\/orders\/(KAT-[A-Z0-9]+)$/);
  if (request.method === 'PATCH' && match) {
    const { status } = await request.json();
    if (!['pending', 'confirmed', 'paid', 'fulfilled', 'cancelled'].includes(status)) return json({ error: 'Invalid order status' }, 400);
    const order = await store.updateOrder(match[1], status);
    return order ? json({ order }) : json({ error: 'Order not found' }, 404);
  }
  return json({ error: 'Not found' }, 404);
}

async function handleWebhook(request, env, ctx) {
  if (request.method === 'GET') {
    const mode = new URL(request.url).searchParams.get('hub.mode');
    const token = new URL(request.url).searchParams.get('hub.verify_token');
    const challenge = new URL(request.url).searchParams.get('hub.challenge');
    return mode === 'subscribe' && token === env.META_VERIFY_TOKEN ? text(challenge || '') : text('Forbidden', 403);
  }
  if (request.method !== 'POST') return text('Method not allowed', 405);
  const rawBody = await request.text();
  if (!await validSignature(request, env, rawBody)) return text('Invalid signature', 401);
  const payload = JSON.parse(rawBody);
  if (payload.object !== 'whatsapp_business_account') return text('Not found', 404);
  const store = new Store(env.KATUNDU_STORE);
  const work = [];
  for (const entry of payload.entry || []) for (const change of entry.changes || []) for (const message of change.value?.messages || []) {
    if (message.type !== 'text' || await store.isProcessed(message.id)) continue;
    await store.markProcessed(message.id);
    work.push(customerReply(store, message.from, message.text.body).then((reply) => sendWhatsAppText(env, message.from, reply)).catch((error) => console.error('Webhook message processing failed', error)));
  }
  ctx?.waitUntil?.(Promise.all(work));
  if (!ctx) await Promise.all(work);
  return text('EVENT_RECEIVED');
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/health') return json({ service: 'katundu-whatsapp-store', status: 'ok' });
    if (url.pathname === '/webhook') return handleWebhook(request, env, ctx);
    if (url.pathname.startsWith('/api/')) return handleApi(request, env, url, new Store(env.KATUNDU_STORE));
    return json({ error: 'Not found' }, 404);
  }
};

export { customerReply, validSignature };
