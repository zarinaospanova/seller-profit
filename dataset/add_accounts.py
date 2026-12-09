"""Adds the 5 account and access tables (users, stores, store_members,
marketplace_connections, tasks) to techhome.db and writes their CSV files.
Run after translate_db.py. Passwords are stored as PBKDF2-SHA256 hashes."""
import sqlite3, hashlib, csv, os
db = sqlite3.connect('techhome.db'); c = db.cursor()
c.executescript("""
DROP TABLE IF EXISTS tasks; DROP TABLE IF EXISTS marketplace_connections; DROP TABLE IF EXISTS store_members;
DROP TABLE IF EXISTS users; DROP TABLE IF EXISTS stores;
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
""")
def h(pw, salt):
    return 'pbkdf2_sha256$200000$%s$%s' % (salt, hashlib.pbkdf2_hmac('sha256', pw.encode(), salt.encode(), 200000).hex())
c.executemany('INSERT INTO stores VALUES (?,?,?,?,?)', [(1,'TechHome','simplified',4.0,'KZT'),(2,'KZ Gadgets','simplified',4.0,'KZT')])
U = [(1,'dana.sultanova@gmail.com','Dana S.'),(2,'timur.abenov@icloud.com','Timur A.'),(3,'aruzhan.kairat@outlook.com','Aruzhan K.'),
     (4,'saule.mukhamed@mail.ru','Saule M.'),(5,'arman.bekov@yandex.kz','Arman B.')]
c.executemany('INSERT INTO users VALUES (?,?,?,?,?)', [(i,e,h('demo2026','s%02d' % i),n,'2025-11-20') for i,e,n in U])
c.executemany('INSERT INTO store_members VALUES (?,?,?,?,?)', [(1,1,1,'director','active'),(2,1,2,'analyst','active'),(3,1,3,'manager','active'),(4,1,4,'accountant','active'),(5,2,5,'director','active')])
c.executemany('INSERT INTO marketplace_connections VALUES (?,?,?,?,?,?)', [(1,1,1,'enc:demo-ozon','connected','2026-11-30 06:00'),(2,1,2,'enc:demo-wb','connected','2026-11-30 06:00'),(3,1,3,'enc:demo-kaspi','connected','2026-11-30 06:00'),(4,2,3,'enc:demo-kaspi-2','connected','2026-11-30 06:00')])
c.executemany('INSERT INTO tasks VALUES (?,?,?,?,?,?,?)', [
  (1,1,3,2,'Raise the price of ProGamer X Gaming Chair on Ozon or delist it','2026-12-10','doing'),
  (2,1,3,2,'Lower the Ozon pay-per-order rate to 5%','2026-12-12','new'),
  (3,1,4,2,'Reconcile Wildberries November payouts with the report','2026-12-05','new')])
cols = [r[1] for r in c.execute("PRAGMA table_info(products)")]
if 'store_id' not in cols:
    c.execute('ALTER TABLE products ADD COLUMN store_id INTEGER NOT NULL DEFAULT 1 REFERENCES stores(store_id)')
db.commit()
os.makedirs('csv', exist_ok=True)
for t in ['stores','users','store_members','marketplace_connections','tasks','products']:
    cur = c.execute(f'SELECT * FROM {t}')
    with open(f'csv/{t}.csv','w',newline='',encoding='utf-8') as f:
        w = csv.writer(f); w.writerow([d[0] for d in cur.description]); w.writerows(cur.fetchall())
print({t: c.execute(f'select count(*) from {t}').fetchone()[0] for t in ['stores','users','store_members','marketplace_connections','tasks']})
