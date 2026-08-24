# Katundu WhatsApp Store

Katundu is a Cloudflare Worker-powered WhatsApp storefront. Customers can browse
the catalog, add items to a persistent cart, and place an order entirely in a
WhatsApp conversation. Products, carts, orders, and processed webhook IDs are
stored in Cloudflare KV.

## Architecture

- **Cloudflare Worker** handles Meta webhook verification and incoming WhatsApp messages.
- **Cloudflare KV** (`KATUNDU_STORE`) persists the catalog, carts, orders, and webhook idempotency records.
- **Meta WhatsApp Cloud API** delivers outbound customer messages.
- **Operator API** exposes catalog and order management behind an API key.

No database credentials or Meta secrets are committed. Configure secrets with
Wrangler before deploying.

## Setup

1. Install dependencies with `npm install`.
2. Create a KV namespace and put its ID in `wrangler.toml`:

   ```bash
   npx wrangler kv namespace create KATUNDU_STORE
   ```

3. Set the required Worker secrets:

   ```bash
   npx wrangler secret put META_VERIFY_TOKEN
   npx wrangler secret put META_APP_SECRET
   npx wrangler secret put META_ACCESS_TOKEN
   npx wrangler secret put META_PHONE_NUMBER_ID
   npx wrangler secret put ADMIN_API_KEY
   ```

4. Seed the catalog using an authenticated request after deployment:

   ```bash
   curl -X POST "https://<worker-domain>/api/admin/seed" \
     -H "Authorization: Bearer <ADMIN_API_KEY>"
   ```

5. In Meta's WhatsApp configuration, use `https://<worker-domain>/webhook` as
   the callback URL and use `META_VERIFY_TOKEN` as the verify token. Subscribe
   to the `messages` webhook field.

## Customer commands

| Message | Result |
| --- | --- |
| `hi`, `menu`, or `help` | Shows the Katundu shopping menu. |
| `catalog` | Shows the complete seeded catalog. |
| `category groceries` | Filters the catalog by category. |
| `add KAT-001 2` | Adds two units of a product to the cart. |
| `cart` | Shows the current cart and its total. |
| `remove KAT-001` | Removes a product from the cart. |
| `checkout` | Creates an order and sends a reference number. |

## Operator API

All `/api/*` routes require `Authorization: Bearer <ADMIN_API_KEY>`.

- `GET /api/products` — list catalog items.
- `POST /api/admin/seed` — idempotently write the built-in mock catalog.
- `GET /api/orders` — list recent orders.
- `PATCH /api/orders/:id` — update an order with `{ "status": "confirmed" }`.

## Local development and deployment

```bash
npm install
npm run dev
npm test
npm run deploy
```

For local Worker development, create a `.dev.vars` file with the same secret
names listed above. Do not commit that file.
