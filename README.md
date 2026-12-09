# Seller Profit

Profit analytics information system for sellers on Ozon, Wildberries and Kaspi.kz.
Endterm Group Project, Kazakh-British Technical University, 2026.

**Live prototype:** https://zarinaospanova.github.io/seller-profit/

Team: Ospanova Zarina, Elshibai Ulzhalgas, Ryskul Daulet, Zhakyp Amir, Boranov Daniyar.

## What the system does

Seller Profit turns marketplace accruals into a clear profit report for every marketplace, product and day.
The role of each user is read from the database at login, and each role sees only its own sections.

| Role | Main sections |
|---|---|
| Director | Home dashboard (6 KPIs, health index), payouts, compact reports, team and API keys |
| Analyst | Dashboards, products, prices, stock, AI advisor, task board |
| Manager | My tasks, products, prices and price calculator, stock, AI restock plan |
| Accountant | My tasks, full accruals statement, taxes, payouts, Excel export, Ozon report import |

The demo store **TechHome** is fictional. Its data is synthetic but follows the marketplace tariffs published in 2026.

## Demo accounts

Password for all accounts: `demo2026`

| E-mail | Role |
|---|---|
| dana.sultanova@gmail.com | Director |
| timur.abenov@icloud.com | Analyst |
| aruzhan.kairat@outlook.com | Manager |
| saule.mukhamed@mail.ru | Accountant |
| arman.bekov@yandex.kz | Director of another store (Kaspi only) |

Sign-in in the prototype is checked in the browser; the production design uses server-side authentication (Part 2).

## Repository structure

| Folder or file | Content |
|---|---|
| `index.html`, `app.js`, `i18n*.js`, `data.json` | The web prototype (opens on GitHub Pages) |
| `dataset/techhome.db` | SQLite database, 16 tables (1,480 orders, 13,847 transaction lines) |
| `dataset/schema.sql` | Database schema used for the ERD |
| `dataset/queries.sql` | 10 SQL queries (Q1 to Q10), each answering a business question |
| `dataset/csv/` | Every table as a CSV file |
| `dataset/*.py` | Scripts that generate the dataset and build `data.json` |
| `docs/` | Short report (6 pages), the full Part 1 to Part 4 documents (Word) and the defense presentation (PowerPoint) |
| `docs/diagrams/` | BPMN AS-IS and TO-BE, ERD, architecture, use case and user flow diagrams |
| `docs/screenshots/` | Dashboard and prototype screenshots |

## How to run the SQL queries

1. Open https://sqliteonline.com in a browser.
2. Choose **File, Open DB** (folder icon under SQLite) and select `dataset/techhome.db`.
3. Copy one query from `dataset/queries.sql` and press **Run**.

Check: `SELECT COUNT(*) FROM orders;` returns 1480.

## Contribution statement

| Member | Role | Main tasks |
|---|---|---|
| Ospanova Zarina | Project manager, business analyst | Requirements, interview, BPMN, product owner |
| Elshibai Ulzhalgas | UX/UI designer, front-end developer | Screens, dashboards, languages, mobile layout |
| Ryskul Daulet | Back-end and integration developer | Login and roles, data import, architecture, security |
| Zhakyp Amir | Database and BI developer | ERD, SQL queries, KPIs, report logic |
| Boranov Daniyar | Data analyst and QA engineer | Demand forecast, testing, checking figures |

Version history: see the commit history of this repository.
