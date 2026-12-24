-- ==========================================
-- BAZAAR HUB - OPTIONAL DEMO DATA
-- Run with: npm run db:seed
-- Safe to run more than once. Remove with the cleanup
-- statements at the bottom of this file if you no longer want it.
-- ==========================================

-- Sub categories
INSERT INTO categories (name, slug, parent_id)
SELECT 'Women Clothing', 'women-clothing', id FROM categories WHERE slug = 'women'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO categories (name, slug, parent_id)
SELECT 'Men Clothing', 'men-clothing', id FROM categories WHERE slug = 'men'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO categories (name, slug, parent_id)
SELECT 'Kids Shoes', 'kids-shoes', id FROM categories WHERE slug = 'kids'
ON CONFLICT (slug) DO NOTHING;

-- Products
INSERT INTO products (category_id, name, slug, description, price, compare_at_price, status, is_featured)
SELECT id, 'Embroidered Lawn Kurta', 'demo-embroidered-lawn-kurta', 'Soft summer lawn with hand embroidery.', 3499, 4299, 'active', TRUE
FROM categories WHERE slug = 'women-clothing'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, description, price, status, is_featured)
SELECT id, 'Cotton Shalwar Kameez', 'demo-cotton-shalwar-kameez', 'Everyday cotton suit.', 2799, 'active', FALSE
FROM categories WHERE slug = 'men-clothing'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, description, price, status, is_featured)
SELECT id, 'Classic Polo Shirt', 'demo-classic-polo-shirt', 'Breathable piqué polo.', 1899, 'active', TRUE
FROM categories WHERE slug = 'men-clothing'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, description, price, status, is_featured)
SELECT id, 'Kids Canvas Sneakers', 'demo-kids-canvas-sneakers', 'Light and comfortable sneakers.', 2299, 'active', FALSE
FROM categories WHERE slug = 'kids-shoes'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO products (category_id, name, slug, description, price, status, is_featured)
SELECT id, 'Winter Wool Shawl', 'demo-winter-wool-shawl', 'Warm pure wool shawl.', 4999, 'draft', FALSE
FROM categories WHERE slug = 'women'
ON CONFLICT (slug) DO NOTHING;

-- Variants
INSERT INTO product_variants (product_id, sku, size, color, stock_quantity)
SELECT p.id, v.sku, v.size, v.color, v.stock
FROM (VALUES
    ('demo-embroidered-lawn-kurta', 'DEMO-KURTA-S-WHT', 'S', 'White', 14),
    ('demo-embroidered-lawn-kurta', 'DEMO-KURTA-M-WHT', 'M', 'White', 3),
    ('demo-embroidered-lawn-kurta', 'DEMO-KURTA-L-BLU', 'L', 'Blue', 0),
    ('demo-cotton-shalwar-kameez', 'DEMO-SK-M-GRY', 'M', 'Grey', 22),
    ('demo-cotton-shalwar-kameez', 'DEMO-SK-L-GRY', 'L', 'Grey', 18),
    ('demo-classic-polo-shirt', 'DEMO-POLO-M-NVY', 'M', 'Navy', 40),
    ('demo-classic-polo-shirt', 'DEMO-POLO-L-NVY', 'L', 'Navy', 5),
    ('demo-kids-canvas-sneakers', 'DEMO-SNK-30-RED', '30', 'Red', 9),
    ('demo-kids-canvas-sneakers', 'DEMO-SNK-32-RED', '32', 'Red', 2),
    ('demo-winter-wool-shawl', 'DEMO-SHAWL-ONE-BRN', 'One size', 'Brown', 30)
) AS v(slug, sku, size, color, stock)
INNER JOIN products p ON p.slug = v.slug
ON CONFLICT (sku) DO NOTHING;

-- Customers (demo accounts, not real Clerk users)
INSERT INTO users (clerk_user_id, full_name, email, role) VALUES
    ('demo_customer_1', 'Ayesha Khan', 'ayesha.demo@example.com', 'customer'),
    ('demo_customer_2', 'Bilal Ahmed', 'bilal.demo@example.com', 'customer'),
    ('demo_customer_3', 'Sana Malik', 'sana.demo@example.com', 'customer'),
    ('demo_customer_4', 'Hamza Raza', 'hamza.demo@example.com', 'customer')
ON CONFLICT (clerk_user_id) DO NOTHING;

-- Orders (totals are calculated from the items below)
INSERT INTO orders
    (order_number, customer_id, status, payment_method, payment_status,
     subtotal, shipping_fee, discount_amount, total,
     shipping_name, shipping_phone, shipping_address, shipping_city, created_at)
SELECT o.order_number, u.id, o.status, o.payment_method, o.payment_status,
       0, o.shipping_fee, 0, 0,
       o.shipping_name, o.shipping_phone, o.shipping_address, o.shipping_city,
       NOW() - o.age
FROM (VALUES
    ('DEMO-1001', 'ayesha.demo@example.com', 'delivered',  'cod',    'paid',    200, 'Ayesha Khan', '0300-1111111', 'House 12, Street 4, F-8',   'Islamabad', INTERVAL '12 days'),
    ('DEMO-1002', 'bilal.demo@example.com',  'shipped',    'online', 'paid',    200, 'Bilal Ahmed', '0301-2222222', 'Flat 5, Gulshan Block 7',    'Karachi',   INTERVAL '4 days'),
    ('DEMO-1003', 'sana.demo@example.com',   'processing', 'cod',    'unpaid',  250, 'Sana Malik',  '0302-3333333', 'Model Town, Block C',        'Lahore',    INTERVAL '2 days'),
    ('DEMO-1004', 'hamza.demo@example.com',  'pending',    'cod',    'unpaid',  250, 'Hamza Raza',  '0303-4444444', 'Satellite Town, Street 9',   'Rawalpindi', INTERVAL '5 hours'),
    ('DEMO-1005', 'ayesha.demo@example.com', 'cancelled',  'online', 'refunded',200, 'Ayesha Khan', '0300-1111111', 'House 12, Street 4, F-8',   'Islamabad', INTERVAL '8 days'),
    ('DEMO-1006', 'bilal.demo@example.com',  'confirmed',  'cod',    'unpaid',  200, 'Bilal Ahmed', '0301-2222222', 'Flat 5, Gulshan Block 7',    'Karachi',   INTERVAL '1 hour')
) AS o(order_number, email, status, payment_method, payment_status, shipping_fee,
       shipping_name, shipping_phone, shipping_address, shipping_city, age)
INNER JOIN users u ON u.email = o.email
ON CONFLICT (order_number) DO NOTHING;

-- Order items
INSERT INTO order_items
    (order_id, product_id, variant_id, product_name, sku, size, color, unit_price, quantity, line_total)
SELECT o.id, p.id, v.id, p.name, v.sku, v.size, v.color, p.price, q.qty, p.price * q.qty
FROM (VALUES
    ('DEMO-1001', 'DEMO-KURTA-S-WHT', 2),
    ('DEMO-1001', 'DEMO-POLO-M-NVY', 1),
    ('DEMO-1002', 'DEMO-SK-M-GRY', 1),
    ('DEMO-1002', 'DEMO-POLO-L-NVY', 2),
    ('DEMO-1003', 'DEMO-SNK-30-RED', 1),
    ('DEMO-1004', 'DEMO-KURTA-M-WHT', 1),
    ('DEMO-1005', 'DEMO-SHAWL-ONE-BRN', 1),
    ('DEMO-1006', 'DEMO-SK-L-GRY', 2)
) AS q(order_number, sku, qty)
INNER JOIN orders o ON o.order_number = q.order_number
INNER JOIN product_variants v ON v.sku = q.sku
INNER JOIN products p ON p.id = v.product_id
WHERE NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = o.id);

UPDATE orders o
SET subtotal = s.amount,
    total = s.amount + o.shipping_fee - o.discount_amount
FROM (
    SELECT order_id, SUM(line_total) AS amount
    FROM order_items
    GROUP BY order_id
) s
WHERE s.order_id = o.id AND o.order_number LIKE 'DEMO-%';

-- ------------------------------------------
-- CLEANUP (run manually in the Neon SQL editor to remove the demo data)
-- DELETE FROM orders WHERE order_number LIKE 'DEMO-%';
-- DELETE FROM users WHERE clerk_user_id LIKE 'demo_customer_%';
-- DELETE FROM products WHERE slug LIKE 'demo-%';
-- DELETE FROM categories WHERE slug IN ('women-clothing', 'men-clothing', 'kids-shoes');
-- ------------------------------------------
