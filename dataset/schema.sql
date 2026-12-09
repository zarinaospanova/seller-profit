-- TechHome Seller Profit IS — database schema v3 (SQLite / PostgreSQL compatible)
-- 16 tables. Sales and finance (11): marketplaces, fulfillment_schemes, categories, commission_rates,
-- products, fee_types, orders, transactions, returns, ad_campaigns, stock.
-- Accounts and access (5): stores, users, store_members, marketplace_connections, tasks.

CREATE TABLE marketplaces (
    marketplace_id   INTEGER PRIMARY KEY,
    name             TEXT NOT NULL,
    acquiring_rate   REAL NOT NULL,   -- acquiring, share of price
    subscription_kzt INTEGER NOT NULL -- seller subscription per month
);

-- Fulfillment scheme: FBO / FBS / realFBS (Ozon), FBW / FBS / DBS (WB), Kaspi Delivery / Express
CREATE TABLE fulfillment_schemes (
    scheme_id      INTEGER PRIMARY KEY,
    marketplace_id INTEGER NOT NULL REFERENCES marketplaces(marketplace_id),
    code           TEXT NOT NULL,
    name           TEXT NOT NULL,
    stock_location TEXT NOT NULL CHECK (stock_location IN ('marketplace','seller')),
    delivery_by    TEXT NOT NULL CHECK (delivery_by IN ('marketplace','seller'))
);

CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY,
    name        TEXT NOT NULL
);

-- Commission rate depends on marketplace, scheme, category and date (tariffs change)
CREATE TABLE commission_rates (
    rate_id     INTEGER PRIMARY KEY,
    scheme_id   INTEGER NOT NULL REFERENCES fulfillment_schemes(scheme_id),
    category_id INTEGER NOT NULL REFERENCES categories(category_id),
    rate        REAL NOT NULL,
    valid_from  TEXT NOT NULL,
    valid_to    TEXT,              -- NULL = currently valid
    basis       TEXT               -- source of the rate
);

CREATE TABLE products (
    sku         TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    category_id INTEGER NOT NULL REFERENCES categories(category_id),
    brand       TEXT,
    weight_kg   REAL,
    volume_l    REAL,
    cost_price  INTEGER NOT NULL,  -- cost of goods, KZT
    list_price  INTEGER NOT NULL   -- list price, KZT
);

CREATE TABLE fee_types (
    fee_type_id INTEGER PRIMARY KEY,
    code        TEXT UNIQUE NOT NULL,
    name        TEXT NOT NULL,
    fee_group   TEXT NOT NULL,
    payer_side  TEXT NOT NULL CHECK (payer_side IN ('marketplace','seller')), -- marketplace fee or seller's own cost
    sign        INTEGER NOT NULL   -- +1 income, -1 expense
);

CREATE TABLE orders (
    order_id       INTEGER PRIMARY KEY,
    marketplace_id INTEGER NOT NULL REFERENCES marketplaces(marketplace_id),
    scheme_id      INTEGER NOT NULL REFERENCES fulfillment_schemes(scheme_id),
    sku            TEXT NOT NULL REFERENCES products(sku),
    order_date     TEXT NOT NULL,
    qty            INTEGER NOT NULL,
    sale_price     INTEGER NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('delivered','returned','cancelled')),
    city           TEXT,
    delivery_date  TEXT
);

CREATE TABLE transactions (
    transaction_id INTEGER PRIMARY KEY,
    order_id       INTEGER REFERENCES orders(order_id),
    marketplace_id INTEGER NOT NULL REFERENCES marketplaces(marketplace_id),
    scheme_id      INTEGER REFERENCES fulfillment_schemes(scheme_id),
    sku            TEXT REFERENCES products(sku),
    txn_date       TEXT NOT NULL,
    fee_type_id    INTEGER NOT NULL REFERENCES fee_types(fee_type_id),
    amount         INTEGER NOT NULL,  -- + income / − expense, KZT
    note           TEXT
);

CREATE TABLE returns (
    return_id   INTEGER PRIMARY KEY,
    order_id    INTEGER NOT NULL REFERENCES orders(order_id),
    return_date TEXT NOT NULL,
    reason      TEXT NOT NULL,
    restockable INTEGER NOT NULL
);

CREATE TABLE ad_campaigns (
    campaign_id       INTEGER PRIMARY KEY,
    marketplace_id    INTEGER NOT NULL REFERENCES marketplaces(marketplace_id),
    sku               TEXT NOT NULL REFERENCES products(sku),
    ad_type           TEXT NOT NULL,
    start_date        TEXT NOT NULL,
    end_date          TEXT NOT NULL,
    spend             INTEGER NOT NULL,
    clicks            INTEGER NOT NULL,
    attributed_orders INTEGER NOT NULL
);

CREATE TABLE stock (
    period      INTEGER NOT NULL,  -- YYYYMM
    scheme_id   INTEGER NOT NULL REFERENCES fulfillment_schemes(scheme_id),
    sku         TEXT NOT NULL REFERENCES products(sku),
    qty_on_hand INTEGER NOT NULL,
    PRIMARY KEY (period, scheme_id, sku)
);

-- ---------- Accounts and access ----------
CREATE TABLE stores (
    store_id   INTEGER PRIMARY KEY,
    name       TEXT NOT NULL,
    tax_regime TEXT NOT NULL,          -- 'simplified' (4% of income) or 'custom'
    tax_rate   REAL NOT NULL,
    currency   TEXT NOT NULL DEFAULT 'KZT'
);
CREATE TABLE users (
    user_id       INTEGER PRIMARY KEY,
    email         TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,       -- pbkdf2_sha256$iterations$salt$hash
    full_name     TEXT NOT NULL,
    created_at    TEXT NOT NULL
);
CREATE TABLE store_members (
    member_id INTEGER PRIMARY KEY,
    store_id  INTEGER NOT NULL REFERENCES stores(store_id),
    user_id   INTEGER NOT NULL REFERENCES users(user_id),
    role      TEXT NOT NULL CHECK (role IN ('director','analyst','manager','accountant')),
    status    TEXT NOT NULL CHECK (status IN ('invited','active')),
    UNIQUE (store_id, user_id)
);
CREATE TABLE marketplace_connections (
    connection_id     INTEGER PRIMARY KEY,
    store_id          INTEGER NOT NULL REFERENCES stores(store_id),
    marketplace_id    INTEGER NOT NULL REFERENCES marketplaces(marketplace_id),
    api_key_encrypted TEXT NOT NULL,   -- encrypted in production; placeholder in the demo
    status            TEXT NOT NULL CHECK (status IN ('connected','disconnected')),
    last_sync_at      TEXT
);
CREATE TABLE tasks (
    task_id     INTEGER PRIMARY KEY,
    store_id    INTEGER NOT NULL REFERENCES stores(store_id),
    assigned_to INTEGER NOT NULL REFERENCES users(user_id),
    created_by  INTEGER NOT NULL REFERENCES users(user_id),
    title       TEXT NOT NULL,
    due_date    TEXT NOT NULL,
    status      TEXT NOT NULL CHECK (status IN ('new','doing','done'))
);

-- products belong to a store
ALTER TABLE products ADD COLUMN store_id INTEGER NOT NULL DEFAULT 1 REFERENCES stores(store_id);
