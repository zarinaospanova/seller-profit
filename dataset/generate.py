"""TechHome v2 — synthetic marketplace seller dataset with fulfillment schemes.
Ozon (FBO / FBS / realFBS), Wildberries (FBW / FBS / DBS), Kaspi (Доставка со своего склада / Express).
Currency: KZT. Period: 2025-12-01 .. 2026-11-30.

Tariff basis (see tariffs.md for sources):
- Kaspi: 12.5% commission (incl. VAT) for appliances/electronics/furniture/beauty; Kaspi Доставка table 2026 (+16% VAT);
  returns: seller pays full delivery, Kaspi pays return shipping; ads CPC ~40 KZT.
- Wildberries: FBS ≈ FBW + 3.5 pp; from 2026-07-07 FBW +6 pp, FBS +7 pp, DBS ≈ +20 pp.
- Ozon: FBO was below FBS until 2026-07-31, then raised to FBS level (equal from 2026-08-28);
  "Оплата за заказ" 5% / 7% / 9%; last mile charged even for non-buyouts.
Logistics, storage and acquiring amounts are model values in KZT, not official tariffs.
"""
import random, sqlite3, csv, os, math
from datetime import date, timedelta

random.seed(7)
OUT = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(OUT, "techhome.db")
if os.path.exists(DB):
    os.remove(DB)

MARKETPLACES = [(1, "Ozon", 0.021, 32400), (2, "Wildberries", 0.020, 14000), (3, "Kaspi", 0.0, 0)]
SCHEMES = [
    (1, 1, "FBO", "Ozon FBO — склад Ozon", "marketplace", "marketplace"),
    (2, 1, "FBS", "Ozon FBS — свой склад, доставка Ozon", "seller", "marketplace"),
    (3, 1, "realFBS", "Ozon realFBS — свой склад и своя доставка", "seller", "seller"),
    (4, 2, "FBW", "WB FBW (FBO) — склад Wildberries", "marketplace", "marketplace"),
    (5, 2, "FBS", "WB FBS «Маркетплейс» — свой склад, доставка WB", "seller", "marketplace"),
    (6, 2, "DBS", "WB DBS «Витрина» — свой склад и своя доставка", "seller", "seller"),
    (7, 3, "KASPI_DELIVERY", "Kaspi Доставка — свой склад, доставка Kaspi", "seller", "marketplace"),
    (8, 3, "KASPI_EXPRESS", "Kaspi Express — свой склад, экспресс-доставка", "seller", "marketplace"),
]
SCHEME_W = {1: [(1, .55), (2, .35), (3, .10)], 2: [(4, .60), (5, .30), (6, .10)], 3: [(7, .80), (8, .20)]}

CATEGORIES = [(1, "Уборка"), (2, "Кухня"), (3, "Климат"), (4, "ТВ и развлечения"),
              (5, "Геймерская зона"), (6, "Красота и уход"), (7, "Энергия")]

# Ozon: уровни как в реальном отчёте продавца (FBO 52%, FBS 48%); ТВ и энергия ниже
OZON_FBO = {1: 52, 2: 52, 3: 52, 4: 48, 5: 52, 6: 52, 7: 48}
WB_FBW_PRE = {1: 19.5, 2: 21.5, 3: 19.5, 4: 15.5, 5: 21.5, 6: 24.5, 7: 17.5}
D_WB_UP = "2026-07-07"
rates = []  # (scheme, cat, rate, from, to, basis)
for c in OZON_FBO:
    b = OZON_FBO[c]
    rates.append((1, c, b, "2025-12-01", None, "Ozon FBO — уровень ставки по реальному отчёту о начислениях"))
    rates.append((2, c, b - 4, "2025-12-01", None, "Ozon FBS ≈ FBO − 4 п.п. (по реальному отчёту)"))
    rates.append((3, c, b - 4, "2025-12-01", None, "Ozon realFBS = ставка FBS"))
    w = WB_FBW_PRE[c]
    rates.append((4, c, w, "2025-12-01", "2026-07-06", "WB FBW до 07.07.2026"))
    rates.append((4, c, w + 6, D_WB_UP, None, "WB FBW +6 п.п. с 07.07.2026"))
    rates.append((5, c, w + 3.5, "2025-12-01", "2026-07-06", "WB FBS ≈ FBW + 3,5 п.п."))
    rates.append((5, c, w + 3.5 + 7, D_WB_UP, None, "WB FBS +7 п.п. с 07.07.2026"))
    rates.append((6, c, w - 3, "2025-12-01", "2026-07-06", "WB DBS (своя доставка) ниже FBW"))
    rates.append((6, c, w - 3 + 20, D_WB_UP, None, "WB DBS ≈ +20 п.п. с 07.07.2026"))
    rates.append((7, c, 12.5, "2025-12-01", None, "Kaspi: 12,5% с НДС (техника, электроника, мебель, красота)"))
    rates.append((8, c, 12.5, "2025-12-01", None, "Kaspi: 12,5% с НДС"))

def commission(scheme, cat, d):
    ds = d.isoformat()
    for s, c, rt, f, t, _ in rates:
        if s == scheme and c == cat and f <= ds and (t is None or ds <= t):
            return rt / 100
    raise ValueError

SEASON = {
    1: [1.0, 0.9, 0.9, 1.0, 1.0, 0.9, 0.9, 0.9, 1.0, 1.1, 1.4, 1.6],
    2: [0.9, 1.1, 1.2, 1.0, 0.9, 0.8, 0.8, 0.9, 1.0, 1.1, 1.4, 1.7],
    3: [1.5, 1.2, 0.9, 0.6, 0.9, 1.4, 1.6, 1.3, 0.8, 1.0, 1.4, 1.7],
    4: [0.9, 0.8, 0.8, 0.8, 0.8, 0.9, 0.9, 1.0, 1.0, 1.1, 1.6, 1.9],
    5: [1.0, 0.9, 0.9, 0.8, 0.8, 0.9, 1.0, 1.2, 1.2, 1.1, 1.5, 1.6],
    6: [0.9, 1.3, 1.4, 1.0, 0.9, 0.9, 0.9, 0.9, 1.0, 1.0, 1.3, 1.8],
    7: [1.2, 1.1, 0.9, 0.9, 0.9, 1.0, 1.0, 1.0, 1.1, 1.3, 1.5, 1.6],
}

PRODUCTS = [
    ("TH-CL-001", "Робот-пылесос Smartbot S7", 1, "Smartbot", 4.5, 28, 62000, 119900, 1.3, 0.06),
    ("TH-CL-002", "Робот-пылесос Smartbot Mini", 1, "Smartbot", 3.2, 22, 38000, 74900, 1.6, 0.07),
    ("TH-CL-003", "Вертикальный пылесос AirMax V10", 1, "AirMax", 3.8, 35, 41000, 79900, 1.2, 0.05),
    ("TH-CL-004", "Моющий пылесос AquaClean Pro", 1, "AquaClean", 6.5, 60, 72000, 134900, 0.6, 0.06),
    ("TH-KT-001", "Аэрогриль CrispPot 5.5 л", 2, "CrispPot", 5.0, 30, 21000, 42900, 2.2, 0.04),
    ("TH-KT-002", "Аэрогриль CrispPot Dual 9 л", 2, "CrispPot", 7.8, 48, 34000, 64900, 1.1, 0.05),
    ("TH-KT-003", "Кофемашина BaristaHome Auto", 2, "BaristaHome", 9.5, 55, 98000, 179900, 0.5, 0.07),
    ("TH-KT-004", "Блендер PowerMix 1500", 2, "PowerMix", 4.2, 18, 14000, 29900, 1.4, 0.04),
    ("TH-KT-005", "Мультиварка ChefPot 6 л", 2, "ChefPot", 5.5, 32, 16000, 33900, 1.0, 0.03),
    ("TH-CM-001", "Очиститель воздуха PureAir 400", 3, "PureAir", 7.0, 50, 39000, 74900, 0.9, 0.04),
    ("TH-CM-002", "Увлажнитель MistCloud 4 л", 3, "MistCloud", 2.5, 14, 9500, 21900, 1.8, 0.05),
    ("TH-CM-003", "Масляный обогреватель WarmUp 11", 3, "WarmUp", 12.0, 70, 18000, 34900, 1.0, 0.03),
    ("TH-CM-004", "Напольный вентилятор Breeze Tower", 3, "Breeze", 6.0, 65, 15000, 29900, 1.0, 0.04),
    ("TH-TV-001", "Телевизор VisioTV 55\" 4K", 4, "VisioTV", 16.0, 160, 175000, 249900, 0.5, 0.05),
    ("TH-TV-002", "Телевизор VisioTV 65\" 4K", 4, "VisioTV", 23.0, 230, 265000, 359900, 0.25, 0.06),
    ("TH-TV-003", "Проектор CineBox Full HD", 4, "CineBox", 3.5, 15, 42000, 84900, 0.9, 0.06),
    ("TH-TV-004", "Саундбар BassLine 300", 4, "BassLine", 6.0, 40, 33000, 64900, 0.7, 0.04),
    ("TH-GM-001", "Игровое кресло ProGamer X", 5, "ProGamer", 22.0, 140, 52000, 89900, 0.9, 0.05),
    ("TH-GM-002", "Игровой стол ProGamer Desk 140", 5, "ProGamer", 28.0, 120, 48000, 79900, 0.5, 0.06),
    ("TH-GM-003", "Монитор VisioView 27\" 165 Гц", 5, "VisioView", 7.5, 55, 72000, 129900, 0.8, 0.05),
    ("TH-GM-004", "Монитор VisioView 32\" изогнутый", 5, "VisioView", 9.5, 75, 98000, 164900, 0.4, 0.06),
    ("TH-BC-001", "Фен-стайлер StyleWave 5в1", 6, "StyleWave", 2.0, 8, 28000, 69900, 1.5, 0.04),
    ("TH-BC-002", "Массажный пистолет FlexGun", 6, "FlexGun", 1.5, 5, 9000, 24900, 1.6, 0.03),
    ("TH-BC-003", "Умные весы BodyScan", 6, "BodyScan", 1.8, 5, 4500, 12900, 1.7, 0.02),
    ("TH-BC-004", "Массажная накидка RelaxSeat", 6, "RelaxSeat", 6.0, 40, 23000, 44900, 0.6, 0.05),
    ("TH-EN-001", "Портативная электростанция VoltBox 600", 7, "VoltBox", 7.0, 20, 115000, 189900, 0.4, 0.04),
    ("TH-EN-002", "Портативная электростанция VoltBox 300", 7, "VoltBox", 4.0, 12, 62000, 109900, 0.7, 0.04),
    ("TH-EN-003", "ИБП SafePower 1000", 7, "SafePower", 11.0, 25, 36000, 64900, 0.6, 0.03),
]

PRODUCTS = [p[:6] + (int(round(p[6] * 0.93 / 500) * 500),) + p[7:] for p in PRODUCTS]  # себестоимость −7%

FEE_TYPES = [
    (1, "SALE", "Выручка от продажи", "Выручка", "marketplace", 1),
    (2, "COMMISSION", "Вознаграждение (комиссия) маркетплейса", "Вознаграждение", "marketplace", -1),
    (3, "ACQUIRING", "Эквайринг", "Платёжные", "marketplace", -1),
    (4, "PROCESSING", "Обработка отправления", "Логистика", "marketplace", -1),
    (5, "LOGISTICS", "Логистика до покупателя", "Логистика", "marketplace", -1),
    (6, "LAST_MILE", "Последняя миля", "Логистика", "marketplace", -1),
    (7, "KASPI_DELIVERY", "Kaspi Доставка (с НДС)", "Логистика", "marketplace", -1),
    (8, "REVERSE_LOGISTICS", "Обратная логистика", "Возвраты", "marketplace", -1),
    (9, "RETURN_PROCESSING", "Обработка возврата", "Возвраты", "marketplace", -1),
    (10, "UTILIZATION", "Утилизация брака", "Возвраты", "marketplace", -1),
    (11, "STORAGE", "Хранение на складе маркетплейса", "Склад МП", "marketplace", -1),
    (12, "ACCEPTANCE", "Платная приёмка на склад МП", "Склад МП", "marketplace", -1),
    (13, "WAREHOUSE_SERVICES", "Складские услуги (маркировка, упаковка)", "Склад МП", "marketplace", -1),
    (14, "FINE", "Штраф", "Штрафы", "marketplace", -1),
    (15, "AD_SEARCH", "Продвижение в поиске (CPC)", "Реклама", "marketplace", -1),
    (16, "AD_PER_ORDER", "Продвижение с оплатой за заказ", "Реклама", "marketplace", -1),
    (17, "AD_BANNER", "Баннеры / продвижение бренда (CPM)", "Реклама", "marketplace", -1),
    (18, "REVIEW_POINTS", "Баллы за отзывы", "Реклама", "marketplace", -1),
    (19, "SUBSCRIPTION", "Подписка продавца", "Подписки", "marketplace", -1),
    (20, "BONUS", "Бонусы маркетплейса за акции", "Бонусы", "marketplace", 1),
    (21, "COMPENSATION", "Компенсация за потерю / повреждение", "Бонусы", "marketplace", 1),
    (22, "OWN_STORAGE", "Свой склад: аренда (хранение)", "Свой склад", "seller", -1),
    (23, "OWN_ASSEMBLY", "Свой склад: сборка и упаковка заказа", "Свой склад", "seller", -1),
    (24, "OWN_DROPOFF", "Отвоз заказов в сортировочный центр", "Свой склад", "seller", -1),
    (25, "OWN_DELIVERY", "Своя курьерская доставка (realFBS / DBS)", "Своя доставка", "seller", -1),
    (26, "OZ_POINTS", "Баллы за скидки (доплата Ozon за скидку покупателю)", "Выручка", "marketplace", 1),
    (27, "OZ_PARTNER_PROGRAMS", "Программы партнёров", "Выручка", "marketplace", 1),
    (28, "OZ_PREMIUM_PCT", "Подписка Premium Pro (процент)", "Подписки", "marketplace", -1),
    (29, "OZ_REVIEWS_SUB", "Подписка Управление отзывами", "Подписки", "marketplace", -1),
    (30, "OZ_PICKUP_DELIVERY", "Доставка до места выдачи", "Логистика", "marketplace", -1),
    (31, "OZ_CROSSDOCK", "Кросс-докинг", "Склад МП", "marketplace", -1),
    (32, "OZ_NONSTANDARD", "Обработка нестандартного товара", "Логистика", "marketplace", -1),
    (33, "OZ_TEMP_STORAGE", "Временное размещение товара в СЦ/ПВЗ", "Склад МП", "marketplace", -1),
    (34, "OZ_RECALC", "Пересчёт стоимости услуг", "Бонусы", "marketplace", 1),
    (35, "OZ_REMOVAL", "Вывоз товара со склада / подготовка к вывозу", "Возвраты", "marketplace", -1),
    (36, "OZ_COMMISSION_REFUND", "Возврат вознаграждения", "Вознаграждение", "marketplace", 1),
]
FEE = {f[1]: f for f in FEE_TYPES}

CITIES = ["Алматы", "Астана", "Шымкент", "Караганда", "Актобе", "Атырау", "Павлодар", "Усть-Каменогорск", "Костанай", "Тараз"]
CITY_W = [30, 22, 10, 7, 6, 5, 5, 5, 5, 5]
RETURN_REASONS = ["Брак / не включается", "Повреждён при доставке", "Не подошёл", "Передумал", "Не соответствует описанию"]
FINE_REASONS = ["Нарушение срока отгрузки", "Неверные габариты карточки", "Отсутствует маркировка", "Отмена заказа продавцом", "Несоответствие поставки"]

def kaspi_delivery(price, weight, city, express):
    """Kaspi Доставка 2026 (без НДС), then ×1.16 VAT. >30 kg — model value."""
    col = 2 if express else (0 if city == "Алматы" else 1)
    if price < 1000: t = [49, 49, 49]
    elif price < 3000: t = [149, 149, 149]
    elif price < 5000: t = [199, 199, 199]
    elif price < 10000: t = [699, 799, 799]
    elif weight <= 5: t = [1099, 1299, 1699]
    elif weight <= 15: t = [1349, 1699, 1849]
    elif weight <= 30: t = [2299, 3599, 3149]
    else: t = [3999, 5999, 4999]  # модель: тяжёлые заказы
    return t[col] * 1.16

def mp_logistics(scheme, vol):
    """Model KZT: Ozon FBO/FBS share one tariff by volume (since 06.04.2026); WB FBW/FBS by litres."""
    if scheme in (1, 2):
        return 1100 + 52 * vol
    if scheme in (4, 5):
        return 800 + 40 * vol
    return 0

def own_delivery(weight, vol, city):
    base = 2000 if city == "Алматы" else 4500
    return base + 45 * weight + 12 * vol


RUB = 6.5  # модельный курс для перевода фиксированных тарифов Ozon из ₽ в ₸

def ozon_order(oid, sc, sku, od, dd, sp, seller_price, points, rate, status, cat, w, vol, cost, defect, ret_p, big, city):
    """Ozon: начисления по структуре реального «Отчёта по начислениям» (2026)."""
    global rid
    mp = 1
    add(dd, mp, sc, sku, "SALE", sp, oid, "Сумма реализации")
    add(dd, mp, sc, sku, "OZ_POINTS", points, oid, "Баллы за скидки")
    add(dd, mp, sc, sku, "OZ_PARTNER_PROGRAMS", sp * 0.0098, oid)
    add(dd, mp, sc, sku, "COMMISSION", seller_price * rate, oid, f"Вознаграждение за продажу {rate*100:.0f}%")
    add(dd, mp, sc, sku, "ACQUIRING", sp * 0.021, oid, "Эквайринг")
    add(dd, mp, sc, sku, "OZ_PREMIUM_PCT", seller_price * 0.025, oid)
    add(dd, mp, sc, sku, "OZ_REVIEWS_SUB", seller_price * 0.0065, oid)
    seller_wh = sc in (2, 3)
    if sc in (1, 2):
        lc = (300 + 9 * vol) * RUB  # логистика по объёму
        add(dd, mp, sc, sku, "LOGISTICS", lc, oid)
        add(dd, mp, sc, sku, "OZ_PICKUP_DELIVERY", 10.5 * RUB, oid)
        if big or vol > 50:
            add(dd, mp, sc, sku, "OZ_NONSTANDARD", 280 * RUB, oid)
    if sc == 2:
        add(od, mp, sc, sku, "PROCESSING", 38 * RUB, oid, "Обработка отправления Drop-off (СЦ/ППЗ)")
        add(od, mp, sc, sku, "OWN_DROPOFF", 300 + 8 * vol, oid)
    if seller_wh:
        add(od, mp, sc, sku, "OWN_ASSEMBLY", 500 + (900 if big else 0), oid)
    if sc == 3:
        add(dd, mp, sc, sku, "OWN_DELIVERY", own_delivery(w, vol, city), oid)
    # продвижение с оплатой за заказ (≈10% от цены продавца в среднем) и пересчёт услуг
    if random.random() < 0.55:
        add(dd, mp, sc, sku, "AD_PER_ORDER", seller_price * random.uniform(0.10, 0.20), oid, "Продвижение с оплатой за заказ")
    if random.random() < 0.2:
        add(dd + timedelta(days=7), mp, sc, sku, "OZ_RECALC", seller_price * random.uniform(0.03, 0.10), oid, "Пересчёт стоимости услуг")
    if status == "returned":
        rid += 1
        rd = dd + timedelta(days=random.randint(2, 14))
        reason = random.choice(RETURN_REASONS[:2]) if random.random() < defect / ret_p else random.choice(RETURN_REASONS[2:])
        restock = reason not in RETURN_REASONS[:2]
        returns.append((rid, oid, rd.isoformat(), reason, int(restock)))
        add(rd, mp, sc, sku, "SALE", -sp, oid, "Возврат суммы реализации")
        add(rd, mp, sc, sku, "OZ_POINTS", -points, oid, "Баллы за скидки (возврат)")
        add(rd, mp, sc, sku, "OZ_PARTNER_PROGRAMS", -sp * 0.0098, oid, "Программы партнёров (возврат)")
        add(rd, mp, sc, sku, "OZ_COMMISSION_REFUND", seller_price * rate, oid)
        if sc == 3:
            add(rd, mp, sc, sku, "OWN_DELIVERY", own_delivery(w, vol, city), oid, "Забор возврата своим курьером")
        else:
            add(rd, mp, sc, sku, "REVERSE_LOGISTICS", (120 + 4 * vol) * RUB, oid, "Обратная логистика")
            add(rd, mp, sc, sku, "RETURN_PROCESSING", 15 * RUB, oid, "Обработка возвратов, отмен и невыкупов")
        if not restock:
            if reason == "Повреждён при доставке" and sc != 3 and random.random() < 0.6:
                add(rd + timedelta(days=20), mp, sc, sku, "COMPENSATION", cost * 0.8, oid, "Брак/потеря по вине Ozon")
            else:
                add(rd + timedelta(days=15), mp, sc, sku, "OZ_REMOVAL", 240 * RUB, oid, "Подготовка товара к вывозу: Брак")
                if random.random() < 0.4:
                    add(rd + timedelta(days=25), mp, sc, sku, "UTILIZATION", 375 * RUB, oid, "Утилизация товара")

START, END = date(2025, 12, 1), date(2026, 11, 30)
MONTHS = []
d = START
while d <= END:
    MONTHS.append((d.year, d.month))
    d = (d.replace(day=28) + timedelta(days=4)).replace(day=1)

con = sqlite3.connect(DB)
con.executescript(open(os.path.join(OUT, "schema.sql"), encoding="utf-8").read())
con.executemany("INSERT INTO marketplaces VALUES (?,?,?,?)", MARKETPLACES)
con.executemany("INSERT INTO fulfillment_schemes VALUES (?,?,?,?,?,?)", SCHEMES)
con.executemany("INSERT INTO categories VALUES (?,?)", CATEGORIES)
con.executemany("INSERT INTO commission_rates VALUES (?,?,?,?,?,?,?)", [(i + 1,) + r for i, r in enumerate(rates)])
con.executemany("INSERT INTO products VALUES (?,?,?,?,?,?,?,?)", [p[:8] for p in PRODUCTS])
con.executemany("INSERT INTO fee_types VALUES (?,?,?,?,?,?)", FEE_TYPES)

orders, tx, returns, ads, stock = [], [], [], [], []
oid = rid = tid = cid = 0
acq = {m[0]: m[2] for m in MARKETPLACES}
mp_of = {s[0]: s[1] for s in SCHEMES}

def add(dt, mp, sc, sku, code, amount, order_id=None, note=None):
    global tid
    tid += 1
    tx.append((tid, order_id, mp, sc, sku, dt.isoformat(), FEE[code][0], FEE[code][5] * round(amount), note))

mp_share = {1: 0.40, 2: 0.30, 3: 0.30}

for (y, m) in MONTHS:
    days_in = (date(y + (m == 12), m % 12 + 1, 1) - date(y, m, 1)).days
    month_end = date(y, m, days_in)
    for p in PRODUCTS:
        sku, name, cat, brand, w, vol, cost, price, pop, defect = p
        big = vol > 100
        for mp in (1, 2, 3):
            lam = 4.8 * pop * SEASON[cat][m - 1] * mp_share[mp]
            n = max(0, int(random.gauss(lam, math.sqrt(lam) + 0.3)))
            disc = 0.12 if m in (11, 12) else (0.05 if random.random() < 0.3 else 0)
            sold_by_scheme = {}
            for _ in range(n):
                sc = random.choices([s for s, _ in SCHEME_W[mp]], [w_ for _, w_ in SCHEME_W[mp]])[0]
                # крупногабарит чаще уходит на свой склад
                if big and mp != 3 and random.random() < 0.3:
                    sc = {1: 2, 2: 5}[mp]
                oid += 1
                od = date(y, m, random.randint(1, days_in))
                sp = round(price * {1: 1.0, 2: 1.05, 3: 0.95}[mp] * (1 - disc) * random.uniform(0.97, 1.03) / 10) * 10  # сколько платит покупатель
                if mp == 1:
                    pts_share = min(0.68, max(0.45, random.gauss(0.57, 0.04)))  # доля «Баллов за скидки» в цене продавца
                    seller_price = round(sp / (1 - pts_share) / 10) * 10
                    points = seller_price - sp
                city = random.choices(CITIES, CITY_W)[0]
                ret_p = defect + (0.06 if cat in (5, 6) else 0.03) + (0.03 if big else 0)
                u = random.random()
                status = "cancelled" if u < 0.03 else ("returned" if u < 0.03 + ret_p else "delivered")
                dd = od + timedelta(days=random.randint(1, 3) if sc in (1, 4, 8) else random.randint(2, 7))
                orders.append((oid, mp, sc, sku, od.isoformat(), 1, sp, status, city, None if status == "cancelled" else dd.isoformat()))
                seller_wh = SCHEMES[sc - 1][4] == "seller"
                seller_dlv = SCHEMES[sc - 1][5] == "seller"
                if status == "cancelled":
                    if mp == 1 and sc in (1, 2) and random.random() < 0.5:
                        add(od, mp, sc, sku, "LAST_MILE", min(sp * 0.055, 3250), oid, "Последняя миля при отмене (Ozon с 04.03)")
                    if random.random() < 0.3:
                        add(od, mp, sc, sku, "FINE", random.choice([2000, 3000, 5000]), oid, "Отмена заказа продавцом")
                    continue
                sold_by_scheme[sc] = sold_by_scheme.get(sc, 0) + 1
                rate = commission(sc, cat, dd)
                if mp == 1:
                    ozon_order(oid, sc, sku, od, dd, sp, seller_price, points, rate, status, cat, w, vol, cost, defect, ret_p, big, city)
                    continue
                add(dd, mp, sc, sku, "SALE", sp, oid)
                add(dd, mp, sc, sku, "COMMISSION", sp * rate, oid, f"Ставка {rate*100:.1f}%")
                if acq[mp]:
                    add(dd, mp, sc, sku, "ACQUIRING", sp * acq[mp], oid)
                lc = mp_logistics(sc, vol)
                if mp == 2 and sc in (4, 5):
                    add(dd, mp, sc, sku, "LOGISTICS", lc, oid)
                elif mp == 3:
                    add(dd, mp, sc, sku, "KASPI_DELIVERY", kaspi_delivery(sp, w, city, sc == 8), oid)
                if seller_wh:
                    add(od, mp, sc, sku, "OWN_ASSEMBLY", 500 + (900 if big else 0), oid)
                    if not seller_dlv:
                        add(od, mp, sc, sku, "OWN_DROPOFF", 300 + 8 * vol, oid)
                if seller_dlv:
                    add(dd, mp, sc, sku, "OWN_DELIVERY", own_delivery(w, vol, city), oid)
                if status == "returned":
                    rid += 1
                    rd = dd + timedelta(days=random.randint(2, 14))
                    reason = random.choice(RETURN_REASONS[:2]) if random.random() < defect / ret_p else random.choice(RETURN_REASONS[2:])
                    restock = reason not in RETURN_REASONS[:2]
                    returns.append((rid, oid, rd.isoformat(), reason, int(restock)))
                    add(rd, mp, sc, sku, "SALE", -sp, oid, "Сторно продажи (возврат)")
                    add(rd, mp, sc, sku, "COMMISSION", -sp * rate, oid, "Возврат вознаграждения")
                    if mp == 3:
                        pass  # Kaspi: обратную доставку оплачивает Kaspi, доставка продавцу не возвращается
                    elif seller_dlv:
                        add(rd, mp, sc, sku, "OWN_DELIVERY", own_delivery(w, vol, city), oid, "Забор возврата своим курьером")
                    else:
                        add(rd, mp, sc, sku, "REVERSE_LOGISTICS", max(lc, 1500), oid)
                        add(rd, mp, sc, sku, "RETURN_PROCESSING", 450 + (700 if big else 0), oid)
                    if not restock:
                        if reason == "Повреждён при доставке" and not seller_dlv and random.random() < 0.6:
                            add(rd + timedelta(days=20), mp, sc, sku, "COMPENSATION", cost * 0.8, oid, "Компенсация за повреждение")
                        elif random.random() < 0.5 and mp != 3:
                            add(rd + timedelta(days=15), mp, sc, sku, "UTILIZATION", 1500 + 40 * vol, oid)
            # остатки и хранение по схемам
            for sc, _ in SCHEME_W[mp]:
                sold = sold_by_scheme.get(sc, 0)
                on_hand = max(0, int(sold * random.uniform(1.0, 2.5) + random.randint(0, 4)))
                if sc in (3, 6, 8) and not sold:
                    on_hand = 0
                stock.append((y * 100 + m, sc, sku, on_hand))
                if not on_hand:
                    continue
                if SCHEMES[sc - 1][4] == "marketplace":
                    rate_l = {1: 0.7, 4: 1.0}[sc]  # KZT/литр/сутки — модель
                    add(month_end, mp, sc, sku, "STORAGE", on_hand * vol * rate_l * days_in * 0.5, None, f"Хранение {y}-{m:02d}")
                    if sc == 1 and random.random() < 0.35:
                        add(date(y, m, random.randint(1, 10)), mp, sc, sku, "OZ_CROSSDOCK", random.choice([2090, 2090, 3800, 5510]) * RUB, None, "Кросс-докинг")
                    if sc == 1 and random.random() < 0.15:
                        add(date(y, m, random.randint(1, days_in)), mp, sc, sku, "OZ_TEMP_STORAGE", random.uniform(93, 900) * RUB, None, "Временное размещение товара в СЦ/ПВЗ")
                    if sc == 4 and random.random() < 0.4:
                        batch = random.randint(5, 25)
                        add(date(y, m, random.randint(1, 10)), mp, sc, sku, "ACCEPTANCE", batch * (30 + 4 * vol), None, f"Приёмка {batch} шт.")
                        add(date(y, m, random.randint(1, 10)), mp, sc, sku, "WAREHOUSE_SERVICES", batch * 250, None, "Маркировка и упаковка")
                else:
                    add(month_end, mp, sc, sku, "OWN_STORAGE", on_hand * vol * 0.7 * days_in * 0.5, None, f"Аренда своего склада {y}-{m:02d}")
            # реклама кампаниями
            if n and random.random() < 0.55:
                cid += 1
                if mp == 3:
                    clicks = int(n * random.uniform(15, 40))
                    spend = clicks * random.uniform(30, 50)
                    ctype = "AD_SEARCH"
                else:
                    spend = random.uniform(0.03, 0.10) * n * price
                    clicks = int(spend / random.uniform(35, 90))
                    ctype = random.choices(["AD_SEARCH", "AD_BANNER"], [0.75, 0.25])[0]
                a_orders = max(0, int(n * random.uniform(0.15, 0.45)))
                sc0 = SCHEME_W[mp][0][0]
                ads.append((cid, mp, sku, ctype, date(y, m, 1).isoformat(), month_end.isoformat(), round(spend), clicks, a_orders))
                add(month_end, mp, None, sku, ctype, spend, None, f"Кампания #{cid}")
            if random.random() < 0.05 + (0.04 if big else 0):
                add(date(y, m, random.randint(1, days_in)), mp, None, sku, "FINE", random.choice([3000, 5000, 10000, 15000]), None, random.choice(FINE_REASONS))
    for mp, name, _, sub in MARKETPLACES:
        if sub:
            add(date(y, m, 1), mp, None, None, "SUBSCRIPTION", sub, None, f"Подписка {name}")
        if random.random() < 0.5:
            add(date(y, m, 28), mp, None, None, "BONUS", random.choice([5000, 10000, 15000, 25000]), None, "Бонус за участие в акции")

con.executemany("INSERT INTO orders VALUES (?,?,?,?,?,?,?,?,?,?)", orders)
con.executemany("INSERT INTO transactions VALUES (?,?,?,?,?,?,?,?,?)", tx)
con.executemany("INSERT INTO returns VALUES (?,?,?,?,?)", returns)
con.executemany("INSERT INTO ad_campaigns VALUES (?,?,?,?,?,?,?,?,?)", ads)
con.executemany("INSERT INTO stock VALUES (?,?,?,?)", stock)
con.commit()

csvdir = os.path.join(OUT, "csv")
os.makedirs(csvdir, exist_ok=True)
for f in os.listdir(csvdir):
    os.remove(os.path.join(csvdir, f))
for t in ["marketplaces", "fulfillment_schemes", "categories", "commission_rates", "products", "fee_types",
          "orders", "transactions", "returns", "ad_campaigns", "stock"]:
    cur = con.execute(f"SELECT * FROM {t}")
    with open(os.path.join(csvdir, f"{t}.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        wr = csv.writer(fh)
        wr.writerow([c[0] for c in cur.description])
        wr.writerows(cur.fetchall())
    print(t, con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0])
con.close()
