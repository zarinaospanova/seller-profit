-- Seller Profit — SQL queries that answer business questions
-- Demo data: TechHome (fictional marketplace seller), Dec 2025 – Nov 2026, KZT

-- Q1. Which products actually make or lose money after every fee and the cost of goods?
WITH fees AS (
    SELECT sku, SUM(amount) AS net_before_cogs,
           SUM(CASE WHEN ft.fee_group = 'Revenue' THEN amount ELSE 0 END) AS revenue
    FROM transactions t JOIN fee_types ft USING (fee_type_id)
    WHERE sku IS NOT NULL GROUP BY sku
), sold AS (
    SELECT o.sku, COUNT(*) AS units
    FROM orders o LEFT JOIN returns r ON r.order_id = o.order_id
    WHERE o.status = 'delivered' OR (o.status = 'returned' AND r.restockable = 0)
    GROUP BY o.sku
)
SELECT p.sku, p.name, f.revenue,
       f.net_before_cogs - COALESCE(s.units, 0) * p.cost_price AS net_profit,
       ROUND(100.0 * (f.net_before_cogs - COALESCE(s.units, 0) * p.cost_price) / NULLIF(f.revenue, 0), 1) AS net_margin_pct
FROM products p JOIN fees f USING (sku) LEFT JOIN sold s USING (sku)
ORDER BY net_profit ASC;

-- Q2. What share of revenue does each fulfillment scheme take (FBO / FBS / realFBS / FBW / DBS / Kaspi)?
SELECT m.name AS marketplace, fs.code AS scheme, COUNT(DISTINCT t.order_id) AS orders,
       ROUND(-100.0 * SUM(CASE WHEN ft.payer_side = 'marketplace' AND ft.fee_group <> 'Revenue' THEN t.amount ELSE 0 END)
             / SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END), 1) AS marketplace_fees_pct,
       ROUND(-100.0 * SUM(CASE WHEN ft.payer_side = 'seller' THEN t.amount ELSE 0 END)
             / SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END), 1) AS own_costs_pct,
       ROUND(-100.0 * SUM(CASE WHEN ft.fee_group <> 'Revenue' THEN t.amount ELSE 0 END)
             / SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END), 1) AS total_costs_pct
FROM transactions t
JOIN fee_types ft USING (fee_type_id)
JOIN fulfillment_schemes fs ON fs.scheme_id = t.scheme_id
JOIN marketplaces m ON m.marketplace_id = fs.marketplace_id
GROUP BY fs.scheme_id
ORDER BY total_costs_pct DESC;

-- Q3. How did the effective commission rate change after the 2026 tariff increases?
SELECT substr(t.txn_date, 1, 7) AS month, m.name AS marketplace, fs.code AS scheme,
       ROUND(-100.0 * SUM(CASE WHEN ft.fee_group = 'Commission' THEN t.amount END)
             / SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount END), 1) AS effective_commission_pct
FROM transactions t JOIN fee_types ft USING (fee_type_id)
JOIN fulfillment_schemes fs ON fs.scheme_id = t.scheme_id
JOIN marketplaces m ON m.marketplace_id = fs.marketplace_id
WHERE t.order_id IS NOT NULL
GROUP BY month, fs.scheme_id
ORDER BY fs.scheme_id, month;

-- Q4. Where does the money go on each marketplace (cost groups as % of revenue)?
SELECT m.name AS marketplace, ft.fee_group,
       -SUM(t.amount) AS total_kzt,
       ROUND(-100.0 * SUM(t.amount) /
             (SELECT SUM(t2.amount) FROM transactions t2 JOIN fee_types f2 USING (fee_type_id)
              WHERE f2.fee_group = 'Revenue' AND t2.marketplace_id = t.marketplace_id), 1) AS pct_of_revenue
FROM transactions t JOIN fee_types ft USING (fee_type_id) JOIN marketplaces m USING (marketplace_id)
WHERE ft.fee_group NOT IN ('Revenue', 'Bonuses')
GROUP BY m.name, ft.fee_group
ORDER BY m.name, total_kzt DESC;

-- Q5. Which categories have the highest return rate, and why?
SELECT c.name AS category, COUNT(o.order_id) AS orders,
       SUM(o.status = 'returned') AS returned,
       ROUND(100.0 * SUM(o.status = 'returned') / COUNT(o.order_id), 1) AS return_rate_pct,
       (SELECT r.reason FROM returns r JOIN orders o2 USING (order_id) JOIN products p2 USING (sku)
        WHERE p2.category_id = c.category_id GROUP BY r.reason ORDER BY COUNT(*) DESC LIMIT 1) AS top_reason
FROM orders o JOIN products p USING (sku) JOIN categories c USING (category_id)
WHERE o.status <> 'cancelled'
GROUP BY c.category_id
ORDER BY return_rate_pct DESC;

-- Q6. Is advertising paying off? Ad cost of sales (ACoS / DRR) by marketplace and month
SELECT substr(t.txn_date, 1, 7) AS month, m.name AS marketplace,
       SUM(CASE WHEN ft.fee_group = 'Advertising' THEN -t.amount ELSE 0 END) AS ad_spend,
       SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END) AS revenue,
       ROUND(100.0 * SUM(CASE WHEN ft.fee_group = 'Advertising' THEN -t.amount ELSE 0 END) /
             NULLIF(SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END), 0), 1) AS acos_pct
FROM transactions t JOIN fee_types ft USING (fee_type_id) JOIN marketplaces m USING (marketplace_id)
GROUP BY month, m.name
ORDER BY month, m.name;

-- Q7. For bulky products (> 50 L), which scheme gives the best profit per order?
WITH per_order AS (
    SELECT o.order_id, o.sku, o.scheme_id,
           SUM(t.amount) - CASE WHEN o.status = 'delivered' THEN p.cost_price ELSE 0 END AS profit
    FROM orders o JOIN transactions t USING (order_id) JOIN products p USING (sku)
    WHERE o.status <> 'cancelled' AND p.volume_l > 50
    GROUP BY o.order_id
)
SELECT p.name, m.name AS marketplace, fs.code AS scheme, COUNT(*) AS orders, ROUND(AVG(profit)) AS avg_profit_per_order
FROM per_order po JOIN products p USING (sku)
JOIN fulfillment_schemes fs ON fs.scheme_id = po.scheme_id
JOIN marketplaces m ON m.marketplace_id = fs.marketplace_id
GROUP BY po.sku, po.scheme_id
HAVING COUNT(*) >= 3
ORDER BY p.name, avg_profit_per_order DESC;

-- Q8. Which fines cost us the most, and on which marketplace?
SELECT m.name AS marketplace, t.note AS reason, COUNT(*) AS fines, -SUM(t.amount) AS total_kzt
FROM transactions t JOIN fee_types ft USING (fee_type_id) JOIN marketplaces m USING (marketplace_id)
WHERE ft.code = 'FINE'
GROUP BY m.name, t.note
ORDER BY total_kzt DESC;

-- Q9. Which marketplace is the most profitable overall?
WITH mp AS (
    SELECT t.marketplace_id, SUM(t.amount) AS net_before_cogs,
           SUM(CASE WHEN ft.fee_group = 'Revenue' THEN t.amount ELSE 0 END) AS revenue
    FROM transactions t JOIN fee_types ft USING (fee_type_id) GROUP BY t.marketplace_id
), cogs AS (
    SELECT o.marketplace_id, SUM(p.cost_price) AS cogs, COUNT(*) AS units
    FROM orders o JOIN products p USING (sku) LEFT JOIN returns r USING (order_id)
    WHERE o.status = 'delivered' OR (o.status = 'returned' AND r.restockable = 0)
    GROUP BY o.marketplace_id
)
SELECT m.name AS marketplace, mp.revenue, mp.net_before_cogs - c.cogs AS net_profit,
       ROUND(100.0 * (mp.net_before_cogs - c.cogs) / mp.revenue, 1) AS net_margin_pct,
       ROUND(1.0 * (mp.net_before_cogs - c.cogs) / c.units) AS profit_per_order
FROM mp JOIN cogs c USING (marketplace_id) JOIN marketplaces m USING (marketplace_id)
ORDER BY net_profit DESC;

-- Q10. Who in the team has open tasks, in which role, and how many are overdue?
SELECT u.full_name AS assignee, m.role, COUNT(*) AS open_tasks,
       SUM(CASE WHEN t.due_date < DATE('now') THEN 1 ELSE 0 END) AS overdue,
       MIN(t.due_date) AS nearest_due
FROM tasks t
JOIN users u ON u.user_id = t.assigned_to
JOIN store_members m ON m.user_id = t.assigned_to AND m.store_id = t.store_id
WHERE t.status <> 'done'
GROUP BY u.full_name, m.role
ORDER BY open_tasks DESC;
