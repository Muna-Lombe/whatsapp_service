export const MOCK_PRODUCTS = [
  { sku: 'KAT-001', name: 'Premium Maize Flour', category: 'groceries', price: 3.5, currency: 'USD', unit: '2 kg', stock: 48, description: 'Stone-ground maize flour for everyday meals.' },
  { sku: 'KAT-002', name: 'Groundnut Butter', category: 'groceries', price: 4.25, currency: 'USD', unit: '500 g', stock: 35, description: 'Creamy roasted groundnut butter.' },
  { sku: 'KAT-003', name: 'Zambian Honey', category: 'groceries', price: 6.0, currency: 'USD', unit: '350 g', stock: 22, description: 'Raw wildflower honey from local beekeepers.' },
  { sku: 'KAT-004', name: 'African Coffee Blend', category: 'groceries', price: 8.5, currency: 'USD', unit: '250 g', stock: 30, description: 'Medium-roast whole beans with cocoa notes.' },
  { sku: 'KAT-005', name: 'Chitenge Tote Bag', category: 'fashion', price: 12.0, currency: 'USD', unit: 'each', stock: 16, description: 'Reusable tote in a bright chitenge print.' },
  { sku: 'KAT-006', name: 'Handwoven Market Basket', category: 'home', price: 18.0, currency: 'USD', unit: 'each', stock: 12, description: 'Durable natural-fibre basket for home or market.' },
  { sku: 'KAT-007', name: 'Shea Body Butter', category: 'wellness', price: 7.0, currency: 'USD', unit: '200 ml', stock: 40, description: 'Rich, unscented shea butter for daily moisture.' },
  { sku: 'KAT-008', name: 'Lemongrass Soap Bar', category: 'wellness', price: 3.0, currency: 'USD', unit: '100 g', stock: 55, description: 'Handmade botanical soap with a fresh citrus scent.' },
  { sku: 'KAT-009', name: 'Solar Lantern', category: 'home', price: 24.0, currency: 'USD', unit: 'each', stock: 18, description: 'USB-rechargeable lantern with three brightness levels.' },
  { sku: 'KAT-010', name: 'Insulated Water Bottle', category: 'home', price: 15.0, currency: 'USD', unit: '750 ml', stock: 26, description: 'Keeps drinks cold for 24 hours or hot for 12.' },
  { sku: 'KAT-011', name: 'Beaded Bracelet', category: 'fashion', price: 5.5, currency: 'USD', unit: 'each', stock: 44, description: 'Handcrafted glass-bead bracelet in Katundu colours.' },
  { sku: 'KAT-012', name: 'Dried Mango Slices', category: 'groceries', price: 4.75, currency: 'USD', unit: '150 g', stock: 32, description: 'Naturally sweet, preservative-free mango slices.' }
];

export const formatMoney = (amount, currency = 'USD') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

export const productLine = (product) =>
  `${product.sku} — ${product.name}\n${formatMoney(product.price, product.currency)} / ${product.unit}\n${product.description}`;

export const catalogMessage = (products, title = 'Katundu catalog') =>
  `${title}\n\n${products.map(productLine).join('\n\n')}\n\nReply: ADD <SKU> [quantity]`;
