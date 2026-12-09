"""Выгружает начисления Ozon магазина TechHome в формате «Отчёта по начислениям» Ozon."""
import sqlite3, os
from openpyxl import Workbook
from openpyxl.styles import Font
OUT = os.path.dirname(os.path.abspath(__file__))
con = sqlite3.connect(os.path.join(OUT, "techhome.db"))
GROUP = {"Выручка": "Продажи", "Вознаграждение": "Услуги маркетплейса и штрафы", "Логистика": "Услуги маркетплейса и штрафы",
         "Склад МП": "Услуги маркетплейса и штрафы", "Реклама": "Услуги маркетплейса и штрафы", "Подписки": "Услуги маркетплейса и штрафы",
         "Штрафы": "Услуги маркетплейса и штрафы", "Возвраты": "Услуги маркетплейса и штрафы", "Платёжные": "Услуги партнёров",
         "Бонусы": "Компенсации и декомпенсации"}
rows = con.execute("""
SELECT t.transaction_id, t.order_id, t.txn_date, ft.fee_group, ft.code, COALESCE(t.note, ft.name), t.sku, p.name,
       o.order_date, fs.code, t.amount, cr.rate
FROM transactions t JOIN fee_types ft USING (fee_type_id)
LEFT JOIN products p ON p.sku = t.sku
LEFT JOIN orders o ON o.order_id = t.order_id
LEFT JOIN fulfillment_schemes fs ON fs.scheme_id = t.scheme_id
LEFT JOIN commission_rates cr ON cr.scheme_id = t.scheme_id AND cr.category_id = p.category_id
WHERE t.marketplace_id = 1 AND ft.payer_side = 'marketplace'
  AND date(t.txn_date) BETWEEN '2026-11-01' AND '2026-11-30'
ORDER BY t.txn_date, t.order_id""").fetchall()
wb = Workbook(); ws = wb.active; ws.title = "Начисления"
ws.append(["Период: 01.11.2026-30.11.2026 (TechHome, учебные данные)"])
hdr = ["ID начисления", "Дата начисления", "Группа услуг", "Тип начисления", "Артикул", "Название товара", "Количество",
       "Дата принятия заказа в обработку", "Схема работы", "Ставка вознаграждения, %", "Сумма итого, ₸"]
ws.append(hdr)
for c in ws[2]: c.font = Font(bold=True)
for tid, oid, d, grp, code, typ, sku, name, od, sc, amt, rate in rows:
    g = "Возвраты" if amt < 0 and grp == "Выручка" else GROUP.get(grp, "Услуги маркетплейса и штрафы")
    if code == "SALE": typ = "Сумма реализации" if amt > 0 else "Возврат суммы реализации"
    elif code == "OZ_POINTS": typ = "Баллы за скидки"
    elif code == "COMMISSION": typ = "Вознаграждение за продажу"
    elif code == "FINE": typ = "Штраф: " + typ
    elif code in ("AD_SEARCH", "AD_BANNER", "SUBSCRIPTION", "BONUS", "STORAGE", "OZ_PARTNER_PROGRAMS"): typ = {"AD_SEARCH": "Оплата за клик", "AD_BANNER": "Продвижение бренда", "SUBSCRIPTION": "Подписка Premium Pro", "BONUS": "Бонус за участие в акции", "STORAGE": "Размещение на складе", "OZ_PARTNER_PROGRAMS": "Программы партнёров"}[code]
    ws.append([f"{oid or 0:010d}-{tid}", d, g, typ, sku, name, 1 if sku else 0, od, sc or "",
               round(rate / 100, 2) if code == "COMMISSION" and rate else 0, amt])
for col, w in zip("ABCDEFGHIJK", [20, 14, 30, 42, 12, 38, 10, 18, 10, 14, 14]):
    ws.column_dimensions[col].width = w
wb.save(os.path.join(OUT, "ozon_report_TechHome_2026-11.xlsx"))
print(len(rows), "строк")
