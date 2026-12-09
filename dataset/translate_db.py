"""Translate techhome.db to English (run after generate.py). The Ozon-format demo report stays in Russian, like real Ozon reports."""
import sqlite3, os, re, csv
OUT = os.path.dirname(os.path.abspath(__file__))
con = sqlite3.connect(os.path.join(OUT, "techhome.db"))

PRODUCTS = {
    "TH-CL-001": "Smartbot S7 Robot Vacuum", "TH-CL-002": "Smartbot Mini Robot Vacuum", "TH-CL-003": "AirMax V10 Stick Vacuum",
    "TH-CL-004": "AquaClean Pro Wet Vacuum", "TH-KT-001": "CrispPot 5.5 L Air Fryer", "TH-KT-002": "CrispPot Dual 9 L Air Fryer",
    "TH-KT-003": "BaristaHome Auto Coffee Machine", "TH-KT-004": "PowerMix 1500 Blender", "TH-KT-005": "ChefPot 6 L Multicooker",
    "TH-CM-001": "PureAir 400 Air Purifier", "TH-CM-002": "MistCloud 4 L Humidifier", "TH-CM-003": "WarmUp 11 Oil Heater",
    "TH-CM-004": "Breeze Tower Floor Fan", "TH-TV-001": "VisioTV 55\" 4K TV", "TH-TV-002": "VisioTV 65\" 4K TV",
    "TH-TV-003": "CineBox Full HD Projector", "TH-TV-004": "BassLine 300 Soundbar", "TH-GM-001": "ProGamer X Gaming Chair",
    "TH-GM-002": "ProGamer Desk 140 Gaming Desk", "TH-GM-003": "VisioView 27\" 165 Hz Monitor", "TH-GM-004": "VisioView 32\" Curved Monitor",
    "TH-BC-001": "StyleWave 5-in-1 Hair Styler", "TH-BC-002": "FlexGun Massage Gun", "TH-BC-003": "BodyScan Smart Scale",
    "TH-BC-004": "RelaxSeat Massage Cushion", "TH-EN-001": "VoltBox 600 Power Station", "TH-EN-002": "VoltBox 300 Power Station",
    "TH-EN-003": "SafePower 1000 UPS",
}
CATS = {1: "Cleaning", 2: "Kitchen", 3: "Climate", 4: "TV & Entertainment", 5: "Gaming", 6: "Beauty & Care", 7: "Power"}
GROUPS = {"Выручка": "Revenue", "Вознаграждение": "Commission", "Логистика": "Logistics", "Склад МП": "MP storage",
          "Реклама": "Advertising", "Подписки": "Subscriptions", "Платёжные": "Payment fees", "Возвраты": "Returns",
          "Штрафы": "Fines", "Бонусы": "Bonuses", "Свой склад": "Own warehouse", "Своя доставка": "Own delivery"}
FEES = {
    "SALE": "Sales amount", "COMMISSION": "Sales commission", "ACQUIRING": "Acquiring", "PROCESSING": "Shipment processing",
    "LOGISTICS": "Logistics to buyer", "LAST_MILE": "Last mile", "KASPI_DELIVERY": "Kaspi Delivery (incl. VAT)",
    "REVERSE_LOGISTICS": "Reverse logistics", "RETURN_PROCESSING": "Return processing", "UTILIZATION": "Disposal of defective goods",
    "STORAGE": "Storage at marketplace warehouse", "ACCEPTANCE": "Paid acceptance at marketplace warehouse",
    "WAREHOUSE_SERVICES": "Warehouse services (labeling, packing)", "FINE": "Fine", "AD_SEARCH": "Search promotion (CPC)",
    "AD_PER_ORDER": "Pay-per-order promotion", "AD_BANNER": "Banners / brand promotion (CPM)", "REVIEW_POINTS": "Points for reviews",
    "SUBSCRIPTION": "Seller subscription", "BONUS": "Marketplace promo bonus", "COMPENSATION": "Compensation for loss / damage",
    "OWN_STORAGE": "Own warehouse: rent", "OWN_ASSEMBLY": "Own warehouse: picking and packing", "OWN_DROPOFF": "Drop-off to sorting center",
    "OWN_DELIVERY": "Own courier delivery (realFBS / DBS)", "OZ_POINTS": "Discount points (Ozon co-funds buyer discount)",
    "OZ_PARTNER_PROGRAMS": "Partner programs", "OZ_PREMIUM_PCT": "Premium Pro subscription (percent)",
    "OZ_REVIEWS_SUB": "Review management subscription", "OZ_PICKUP_DELIVERY": "Delivery to pickup point", "OZ_CROSSDOCK": "Cross-docking",
    "OZ_NONSTANDARD": "Non-standard item handling", "OZ_TEMP_STORAGE": "Temporary placement at sorting / pickup point",
    "OZ_RECALC": "Service cost recalculation", "OZ_REMOVAL": "Removal from warehouse / removal prep", "OZ_COMMISSION_REFUND": "Commission refund",
}
SCHEMES = {1: "Ozon FBO — Ozon warehouse", 2: "Ozon FBS — own warehouse, Ozon delivery", 3: "Ozon realFBS — own warehouse and delivery",
           4: "WB FBW (FBO) — Wildberries warehouse", 5: "WB FBS — own warehouse, WB delivery", 6: "WB DBS — own warehouse and delivery",
           7: "Kaspi Delivery — own warehouse, Kaspi delivery", 8: "Kaspi Express — own warehouse, express delivery"}
REASONS = {"Брак / не включается": "Defective / does not turn on", "Повреждён при доставке": "Damaged in delivery",
           "Не подошёл": "Did not fit needs", "Передумал": "Changed mind", "Не соответствует описанию": "Not as described"}
CITIES = {"Алматы": "Almaty", "Астана": "Astana", "Шымкент": "Shymkent", "Караганда": "Karaganda", "Актобе": "Aktobe",
          "Атырау": "Atyrau", "Павлодар": "Pavlodar", "Усть-Каменогорск": "Ust-Kamenogorsk", "Костанай": "Kostanay", "Тараз": "Taraz"}
FIXED_NOTES = {
    "Сумма реализации": "Sales amount", "Баллы за скидки": "Discount points", "Сторно продажи (возврат)": "Sale reversal (return)",
    "Возврат суммы реализации": "Sale reversal (return)", "Возврат вознаграждения": "Commission refund",
    "Баллы за скидки (возврат)": "Discount points reversal", "Программы партнёров (возврат)": "Partner programs reversal",
    "Последняя миля при отмене (Ozon с 04.03)": "Last mile charged on cancellation", "Отмена заказа продавцом": "Order cancelled by seller",
    "Нарушение срока отгрузки": "Late shipment", "Неверные габариты карточки": "Wrong product dimensions in listing",
    "Отсутствует маркировка": "Missing labeling", "Несоответствие поставки": "Supply mismatch",
    "Компенсация за повреждение": "Compensation for damage", "Брак/потеря по вине Ozon": "Defect / loss caused by Ozon",
    "Подготовка товара к вывозу: Брак": "Removal prep: defective", "Утилизация товара": "Disposal",
    "Забор возврата своим курьером": "Return pickup by own courier", "Обратная логистика": "Reverse logistics",
    "Обработка возвратов, отмен и невыкупов": "Processing of returns, cancellations and non-buyouts",
    "Продвижение с оплатой за заказ": "Pay-per-order promotion", "Пересчёт стоимости услуг": "Service cost recalculation",
    "Обработка отправления Drop-off (СЦ/ППЗ)": "Drop-off shipment processing", "Эквайринг": "Acquiring",
    "Маркировка и упаковка": "Labeling and packing", "Кросс-докинг": "Cross-docking",
    "Временное размещение товара в СЦ/ПВЗ": "Temporary placement at sorting / pickup point", "Бонус за участие в акции": "Promo participation bonus",
}
PATTERNS = [
    (r"^(?:Ставка|Вознаграждение за продажу) ([\d.,]+)%$", lambda m: f"Commission rate {m.group(1)}%"),
    (r"^Хранение (\d{4}-\d{2})$", lambda m: f"Storage {m.group(1)}"),
    (r"^Аренда своего склада (\d{4}-\d{2})$", lambda m: f"Own warehouse rent {m.group(1)}"),
    (r"^Приёмка(?: партии)? (\d+) шт\.$", lambda m: f"Acceptance of {m.group(1)} units"),
    (r"^Кампания #(\d+)$", lambda m: f"Campaign #{m.group(1)}"),
    (r"^Подписка (\w+)$", lambda m: f"{m.group(1)} subscription"),
]
def tr_note(n):
    if n is None: return None
    if n in FIXED_NOTES: return FIXED_NOTES[n]
    for p, f in PATTERNS:
        m = re.match(p, n)
        if m: return f(m)
    return n

BASIS = [("Ozon FBO — уровень ставки по реальному отчёту о начислениях", "Ozon FBO — rate level from a real Ozon accruals report"),
         ("Ozon FBS ≈ FBO − 4 п.п. (по реальному отчёту)", "Ozon FBS ≈ FBO − 4 pp (from a real report)"),
         ("Ozon realFBS = ставка FBS", "Ozon realFBS = FBS rate"), ("WB FBW до 07.07.2026", "WB FBW before 2026-07-07"),
         ("WB FBW +6 п.п. с 07.07.2026", "WB FBW +6 pp from 2026-07-07"), ("WB FBS ≈ FBW + 3,5 п.п.", "WB FBS ≈ FBW + 3.5 pp"),
         ("WB FBS +7 п.п. с 07.07.2026", "WB FBS +7 pp from 2026-07-07"), ("WB DBS (своя доставка) ниже FBW", "WB DBS (own delivery) below FBW"),
         ("WB DBS ≈ +20 п.п. с 07.07.2026", "WB DBS ≈ +20 pp from 2026-07-07"),
         ("Kaspi: 12,5% с НДС (техника, электроника, мебель, красота)", "Kaspi: 12.5% incl. VAT (appliances, electronics, furniture, beauty)"),
         ("Kaspi: 12,5% с НДС", "Kaspi: 12.5% incl. VAT")]

c = con.cursor()
for k, v in PRODUCTS.items(): c.execute("UPDATE products SET name=? WHERE sku=?", (v, k))
for k, v in CATS.items(): c.execute("UPDATE categories SET name=? WHERE category_id=?", (v, k))
for k, v in FEES.items(): c.execute("UPDATE fee_types SET name=? WHERE code=?", (v, k))
for k, v in GROUPS.items(): c.execute("UPDATE fee_types SET fee_group=? WHERE fee_group=?", (v, k))
for k, v in SCHEMES.items(): c.execute("UPDATE fulfillment_schemes SET name=? WHERE scheme_id=?", (v, k))
c.execute("UPDATE fulfillment_schemes SET code='KASPI' WHERE scheme_id=7")
c.execute("UPDATE fulfillment_schemes SET code='EXPRESS' WHERE scheme_id=8")
for k, v in REASONS.items(): c.execute("UPDATE returns SET reason=? WHERE reason=?", (v, k))
for k, v in CITIES.items(): c.execute("UPDATE orders SET city=? WHERE city=?", (v, k))
for k, v in BASIS: c.execute("UPDATE commission_rates SET basis=? WHERE basis=?", (v, k))
notes = c.execute("SELECT DISTINCT note FROM transactions WHERE note IS NOT NULL").fetchall()
for (n,) in notes: c.execute("UPDATE transactions SET note=? WHERE note=?", (tr_note(n), n))
con.commit()

left = []
for t, col in [("products", "name"), ("categories", "name"), ("fee_types", "name"), ("fee_types", "fee_group"), ("fulfillment_schemes", "name"),
               ("returns", "reason"), ("orders", "city"), ("commission_rates", "basis"), ("transactions", "note")]:
    for (v,) in con.execute(f"SELECT DISTINCT {col} FROM {t}"):
        if v and re.search("[А-Яа-яЁё]", str(v)): left.append((t, v))
print("untranslated:", left[:20])

csvdir = os.path.join(OUT, "csv")
for f in os.listdir(csvdir): os.remove(os.path.join(csvdir, f))
for t in ["marketplaces", "fulfillment_schemes", "categories", "commission_rates", "products", "fee_types",
          "orders", "transactions", "returns", "ad_campaigns", "stock"]:
    cur = con.execute(f"SELECT * FROM {t}")
    with open(os.path.join(csvdir, f"{t}.csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh); w.writerow([d[0] for d in cur.description]); w.writerows(cur.fetchall())
con.close()
