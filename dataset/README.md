# Seller Profit — demo dataset (TechHome)

Seller Profit is a profit analytics information system for marketplace sellers (Ozon, Wildberries, Kaspi).
TechHome is a fictional home-appliance store used to demonstrate the prototype.
Period: Dec 2025 – Nov 2026. Currency: KZT. All fee levels are model values based on 2026 publications and the structure of real Ozon accrual reports (see tariffs.md).

## Files
- techhome.db — SQLite database (open with DB Browser for SQLite, DBeaver or DataGrip; schema is PostgreSQL-compatible)
- schema.sql — database schema, 16 tables: 11 sales and finance tables + 5 account and access tables (users, stores, store_members, marketplace_connections, tasks)
- add_accounts.py — adds the 5 account tables with demo users (password demo2026, stored as PBKDF2 hashes)
- queries.sql — 10 SQL queries, each answering a business question
- csv/ — every table as CSV (Excel, Google Sheets, Power BI, Looker Studio)
- ozon_report_TechHome_2026-11.xlsx — November accruals in the real Ozon “Отчёт по начислениям” format (accrual types stay in Russian, as in Ozon) for the import demo
- generate.py → export_ozon_report.py → translate_db.py — scripts that rebuild the data

## Tables
| Table | Rows | Contents |
|---|---|---|
| marketplaces | 3 | Ozon, Wildberries, Kaspi |
| fulfillment_schemes | 8 | Ozon FBO / FBS / realFBS, WB FBW / FBS / DBS, Kaspi Delivery / Express |
| categories | 7 | Product categories |
| commission_rates | 77 | Commission rate by scheme × category × validity period |
| products | 28 | SKU, cost price, list price, weight, volume |
| fee_types | 36 | Every accrual type, its cost group and who pays (marketplace or seller) |
| orders | 1,388 | Orders: scheme, date, price, status, city |
| transactions | 12,966 | Every accrual (+ income / − expense) |
| returns | 114 | Returns and reasons |
| ad_campaigns | 335 | Ad campaigns: spend, clicks, attributed orders |
| stock | 2,688 | Stock on hand by scheme and month |

## Profit formula
Net profit = SUM(transactions.amount) − cost of goods for delivered (and written-off returned) units.
