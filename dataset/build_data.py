"""Build data.json for the Seller Profit app from techhome.db (run after generate.py, export_ozon_report.py, translate_db.py)."""
import sqlite3, json, re, sys, os
OUT = sys.argv[1] if len(sys.argv) > 1 else "."
HERE = os.path.dirname(os.path.abspath(__file__))
con = sqlite3.connect(os.path.join(HERE, "techhome.db"))
months = [r[0] for r in con.execute("select distinct substr(txn_date,1,7) m from transactions where txn_date>='2025-12' and txn_date<'2026-12' order by m")]
mi = {m: i for i, m in enumerate(months)}
groups = ['Revenue', 'Commission', 'Logistics', 'MP storage', 'Advertising', 'Subscriptions', 'Payment fees', 'Returns', 'Fines', 'Bonuses', 'Own warehouse', 'Own delivery']
gi = {g: i for i, g in enumerate(groups)}
skus = con.execute("select sku,name,category_id,cost_price,volume_l,list_price,weight_kg from products order by sku").fetchall()
ki = {s[0]: i for i, s in enumerate(skus)}
f = [[mi[m], mp, sc, ki[s] if s else -1, gi[g], round(a)] for m, mp, sc, s, g, a in con.execute(
    """select substr(txn_date,1,7),t.marketplace_id,coalesce(t.scheme_id,0),t.sku,ft.fee_group,sum(amount)
       from transactions t join fee_types ft using(fee_type_id) group by 1,2,3,4,5""") if m in mi]
o = [[mi[m], sc, ki[s], n, dl, rt, cn, u] for m, sc, s, n, dl, rt, cn, u in con.execute(
    """select substr(o.order_date,1,7),o.scheme_id,o.sku,count(*),sum(status='delivered'),sum(status='returned'),sum(status='cancelled'),
       sum(status='delivered' or (status='returned' and coalesce(r.restockable,1)=0))
       from orders o left join returns r using(order_id) group by 1,2,3""") if m in mi]
ft = [[mi[m], mp, fid, sg, round(a), n] for m, mp, fid, sg, a, n in con.execute(
    """select substr(txn_date,1,7), marketplace_id, fee_type_id, case when amount>=0 then 1 else -1 end, sum(amount), count(*)
       from transactions group by 1,2,3,4""") if m in mi]

txt = open(os.path.join(HERE, "queries.sql"), encoding="utf-8").read()
parts = re.split(r'\n(?=-- Q\d+\.)', txt)[1:]
full, sql = {}, []
for p in parts:
    head, body = p.split('\n', 1)
    m = re.match(r'-- (Q\d+)\. (.*)', head)
    cur = con.execute(body.strip().rstrip(';'))
    cols = [d[0] for d in cur.description]; rows = cur.fetchall(); full[m.group(1)] = rows
    shown = [r for r in rows if r[0] in ('2026-06', '2026-07', '2026-08', '2026-11')] if m.group(1) == 'Q3' else rows
    sql.append(dict(id=m.group(1), q=m.group(2), sql=body.strip(), cols=cols, rows=shown[:14], total=len(shown)))

F = full
LBL = {'KASPI': 'Delivery', 'EXPRESS': 'Express'}
sc = lambda mp, c: f"{mp} {LBL.get(c, c)}"
def wb_rate(mo, s): return [x[3] for x in F['Q3'] if x[1] == 'Wildberries' and x[0] == mo and x[2] == s][0]
acos = {}
for mo, mp, ad, rev, a in F['Q6']:
    s = acos.setdefault(mp, [0, 0]); s[0] += ad; s[1] += rev
acos = sorted(((k, round(100 * v[0] / v[1], 1)) for k, v in acos.items()), key=lambda x: -x[1])
best = {}
for n, mp, c, cnt, p in F['Q7']: best.setdefault(n, (mp, c))
mpw = sum(1 for v in best.values() if v[1] in ('FBO', 'FBW'))
oz = [x for x in F['Q4'] if x[0] == 'Ozon']
q1, q2, q5, q8, q9 = F['Q1'], F['Q2'], F['Q5'], F['Q8'], F['Q9']
loss = sum(1 for x in q1 if x[3] < 0)
GRP = {'en': {'Commission': 'commission', 'Advertising': 'advertising', 'MP storage': 'marketplace storage', 'Logistics': 'logistics', 'Subscriptions': 'subscriptions'},
       'ru': {'Commission': 'комиссия', 'Advertising': 'реклама', 'MP storage': 'хранение на складе МП', 'Logistics': 'логистика', 'Subscriptions': 'подписки'},
       'kk': {'Commission': 'комиссия', 'Advertising': 'жарнама', 'MP storage': 'МП қоймасында сақтау', 'Logistics': 'логистика', 'Subscriptions': 'жазылымдар'}}
CATK = {'en': {}, 'ru': {'Gaming': 'Геймерская зона', 'Power': 'Энергия', 'Beauty & Care': 'Красота и уход', 'Cleaning': 'Уборка', 'Kitchen': 'Кухня', 'Climate': 'Климат', 'TV & Entertainment': 'ТВ и развлечения'},
        'kk': {'Gaming': 'Геймерлік аймақ', 'Power': 'Энергия', 'Beauty & Care': 'Сұлулық және күтім', 'Cleaning': 'Тазалау', 'Kitchen': 'Ас үй', 'Climate': 'Климат', 'TV & Entertainment': 'ТД және ойын-сауық'}}
RSN = {'en': {}, 'ru': {'Did not fit needs': 'не подошёл', 'Changed mind': 'передумал', 'Not as described': 'не соответствует описанию', 'Defective / does not turn on': 'брак / не включается', 'Damaged in delivery': 'повреждён при доставке'},
       'kk': {'Did not fit needs': 'сәйкес келмеді', 'Changed mind': 'ойынан айнып қалды', 'Not as described': 'сипаттамаға сәйкес емес', 'Defective / does not turn on': 'ақау / қосылмайды', 'Damaged in delivery': 'жеткізу кезінде зақымдалған'}}
FIN = {'en': {}, 'ru': {'Order cancelled by seller': 'отмена заказа продавцом', 'Late shipment': 'нарушение срока отгрузки', 'Missing labeling': 'нет маркировки', 'Supply mismatch': 'несоответствие поставки', 'Wrong product dimensions in listing': 'неверные габариты'},
       'kk': {'Order cancelled by seller': 'сатушының тапсырысты болдырмауы', 'Late shipment': 'жөнелту мерзімін бұзу', 'Missing labeling': 'таңбалау жоқ', 'Supply mismatch': 'жеткізілім сәйкес емес', 'Wrong product dimensions in listing': 'өлшемдер қате'}}
tr = lambda D, L, x: D[L].get(x, x).lower() if L != 'en' else x.lower()
def n(x): return f"{int(x):,}".replace(',', ' ')
ans = {}
for L in ('en', 'ru', 'kk'):
    c0 = tr(CATK, L, q5[0][0]) if L != 'en' else q5[0][0]; c9 = tr(CATK, L, q5[-1][0]) if L != 'en' else q5[-1][0]
    if L == 'en': c0, c9 = q5[0][0], q5[-1][0]
    else: c0, c9 = CATK[L][q5[0][0]], CATK[L][q5[-1][0]]
    T = {
     'en': [f"{loss} of {len(q1)} products lose money; worst: {q1[0][1]} ({q1[0][4]}% net margin). Best: {q1[-1][1]} ({q1[-1][4]}%).",
            f"{sc(q2[0][0], q2[0][1])} takes the most ({q2[0][5]}% of revenue); {sc(q2[-1][0], q2[-1][1])} the least ({q2[-1][5]}%).",
            f"Wildberries rates jumped after the 7 July 2026 increase: DBS {wb_rate('2026-06','DBS')}% in June → {wb_rate('2026-08','DBS')}% in August; FBW {wb_rate('2026-06','FBW')}% → {wb_rate('2026-08','FBW')}%. Ozon and Kaspi stayed flat.",
            f"On Ozon, {GRP[L][oz[0][1]]} alone is {oz[0][3]}% of revenue, then {GRP[L][oz[1][1]]} {oz[1][3]}% and {GRP[L][oz[2][1]]} {oz[2][3]}%.",
            f"{c0} has the highest return rate ({q5[0][3]}%); top reason: {q5[0][4].lower()}. Lowest: {c9} ({q5[-1][3]}%).",
            "Ad cost of sales for the year: " + ", ".join(f"{k} {v}%" for k, v in acos) + ". Ozon pay-per-order promotion is the main driver.",
            f"Marketplace-warehouse schemes (FBO / FBW) are the best choice for only {mpw} of {len(best)} bulky products; seller-warehouse schemes and Kaspi win the rest.",
            f"Biggest fine item: {q8[0][1].lower()} on {q8[0][0]} ({q8[0][2]} fines, {n(q8[0][3])} ₸). Total fines: {n(sum(x[3] for x in q8))} ₸.",
            f"{q9[0][0]} is the most profitable ({q9[0][3]}% net margin, {n(q9[0][4])} ₸ per order); {q9[-1][0]} is the weakest ({q9[-1][3]}%)."],
     'ru': [f"{loss} из {len(q1)} товаров убыточны; хуже всех: {q1[0][1]} (маржа {q1[0][4]}%). Лучше всех: {q1[-1][1]} ({q1[-1][4]}%).",
            f"Больше всего забирает {sc(q2[0][0], q2[0][1])} ({q2[0][5]}% выручки), меньше всего — {sc(q2[-1][0], q2[-1][1])} ({q2[-1][5]}%).",
            f"После повышения 7 июля 2026 ставки Wildberries выросли: DBS {wb_rate('2026-06','DBS')}% в июне → {wb_rate('2026-08','DBS')}% в августе; FBW {wb_rate('2026-06','FBW')}% → {wb_rate('2026-08','FBW')}%. У Ozon и Kaspi ставки не менялись.",
            f"На Ozon только {GRP[L][oz[0][1]]} — это {oz[0][3]}% выручки, дальше {GRP[L][oz[1][1]]} {oz[1][3]}% и {GRP[L][oz[2][1]]} {oz[2][3]}%.",
            f"Больше всего возвратов в категории «{c0}» ({q5[0][3]}%), главная причина — {tr(RSN, L, q5[0][4])}. Меньше всего — «{c9}» ({q5[-1][3]}%).",
            "Доля рекламы в выручке за год: " + ", ".join(f"{k} {v}%" for k, v in acos) + ". Главная причина — продвижение с оплатой за заказ на Ozon.",
            f"Склад маркетплейса (FBO / FBW) выгоднее всего только для {mpw} из {len(best)} крупногабаритных товаров; в остальных случаях выигрывает свой склад или Kaspi.",
            f"Самый дорогой штраф: {tr(FIN, L, q8[0][1])} на {q8[0][0]} ({q8[0][2]} раз, {n(q8[0][3])} ₸). Всего штрафов: {n(sum(x[3] for x in q8))} ₸.",
            f"Самая прибыльная площадка — {q9[0][0]} (маржа {q9[0][3]}%, {n(q9[0][4])} ₸ с заказа); самая слабая — {q9[-1][0]} ({q9[-1][3]}%)."],
     'kk': [f"{len(q1)} тауардың {loss}-і залалды; ең нашары: {q1[0][1]} (маржа {q1[0][4]}%). Ең жақсысы: {q1[-1][1]} ({q1[-1][4]}%).",
            f"Ең көп ұстайтыны — {sc(q2[0][0], q2[0][1])} (түсімнің {q2[0][5]}%), ең азы — {sc(q2[-1][0], q2[-1][1])} ({q2[-1][5]}%).",
            f"2026 жылғы 7 шілдедегі көтерілістен кейін Wildberries мөлшерлемелері өсті: DBS маусымда {wb_rate('2026-06','DBS')}% → тамызда {wb_rate('2026-08','DBS')}%; FBW {wb_rate('2026-06','FBW')}% → {wb_rate('2026-08','FBW')}%. Ozon мен Kaspi өзгермеді.",
            f"Ozon-да тек {GRP[L][oz[0][1]]} түсімнің {oz[0][3]}%-ы, одан кейін {GRP[L][oz[1][1]]} {oz[1][3]}% және {GRP[L][oz[2][1]]} {oz[2][3]}%.",
            f"Ең көп қайтару «{c0}» санатында ({q5[0][3]}%), басты себеп — {tr(RSN, L, q5[0][4])}. Ең азы — «{c9}» ({q5[-1][3]}%).",
            "Жылдық жарнама үлесі: " + ", ".join(f"{k} {v}%" for k, v in acos) + ". Басты себеп — Ozon-дағы тапсырыс үшін төленетін жарнама.",
            f"Маркетплейс қоймасы (FBO / FBW) ірі көлемді {len(best)} тауардың тек {mpw}-і үшін тиімді; қалғанында өз қоймасы немесе Kaspi ұтады.",
            f"Ең қымбат айыппұл: {q8[0][0]}-да {tr(FIN, L, q8[0][1])} ({q8[0][2]} рет, {n(q8[0][3])} ₸). Барлық айыппұлдар: {n(sum(x[3] for x in q8))} ₸.",
            f"Ең пайдалы алаң — {q9[0][0]} (маржа {q9[0][3]}%, тапсырыстан {n(q9[0][4])} ₸); ең әлсізі — {q9[-1][0]} ({q9[-1][3]}%)."]}[L]
    q10 = F['Q10']; tot = sum(r[2] for r in q10); od = sum(r[3] for r in q10)
    R10 = {'ru': {'manager': 'менеджер', 'accountant': 'бухгалтер', 'analyst': 'аналитик', 'director': 'директор'},
           'kk': {'manager': 'менеджер', 'accountant': 'бухгалтер', 'analyst': 'аналитик', 'director': 'директор'},
           'en': {'manager': 'manager', 'accountant': 'accountant', 'analyst': 'analyst', 'director': 'director'}}[L]
    lst = ', '.join(f"{r[0]} ({R10[r[1]]}) {r[2]}" for r in q10)
    T = T + [{'ru': f"Открытых задач: {tot} ({lst}); просрочено: {od}. Роли берутся из store_members, как при входе в систему.",
              'kk': f"Ашық тапсырмалар: {tot} ({lst}); мерзімі өткен: {od}. Рөлдер жүйеге кірудегідей store_members кестесінен алынады.",
              'en': f"Open tasks: {tot} ({lst}); overdue: {od}. Roles come from store_members, exactly as at login."}[L]]
    for i, q in enumerate(sql): q.setdefault('ans', {})[L] = T[i]

counts = {t: con.execute(f'select count(*) from {t}').fetchone()[0] for t in
          ['marketplaces', 'fulfillment_schemes', 'categories', 'commission_rates', 'products', 'fee_types', 'orders', 'transactions', 'returns', 'ad_campaigns', 'stock', 'stores', 'users', 'store_members', 'marketplace_connections', 'tasks']}
d = dict(months=months, groups=groups, mps=[[1, 'Ozon'], [2, 'Wildberries'], [3, 'Kaspi']],
         schemes=[list(r) for r in con.execute("select scheme_id,marketplace_id,code,name from fulfillment_schemes")],
         cats=[r[1] for r in con.execute("select * from categories order by 1")],
         skus=[list(s) for s in skus], f=f, o=o, ft=ft, sql=sql, counts=counts,
         fees=[list(r) for r in con.execute("select fee_type_id, code, fee_group, payer_side from fee_types order by 1")],
         rates=[list(r) for r in con.execute("select fs.marketplace_id, fs.code, c.name, cr.rate from commission_rates cr join fulfillment_schemes fs using(scheme_id) join categories c using(category_id) where cr.valid_to is null order by 1,2,3")])

# ---- daily raw data (v4) ----
from datetime import date as _d
START = _d(2025, 12, 1); END = _d(2026, 11, 30); ND = (END - START).days + 1
def di(s): return (_d.fromisoformat(s[:10]) - START).days
fid = {r[0]: r[0] for r in con.execute("select fee_type_id from fee_types")}
T = {'d': [], 'mp': [], 'sc': [], 'k': [], 'f': [], 'a': []}
for dt, mp, sc, s, f_, a in con.execute("select txn_date, marketplace_id, coalesce(scheme_id,0), sku, fee_type_id, amount from transactions"):
    x = di(dt)
    if x < 0 or x >= ND: continue
    T['d'].append(x); T['mp'].append(mp); T['sc'].append(sc); T['k'].append(ki[s] if s else -1); T['f'].append(f_); T['a'].append(a)
sp = {oid: v for oid, v in con.execute("""select order_id, sum(amount) from transactions t join fee_types f using(fee_type_id)
          where f.code in ('SALE','OZ_POINTS') and amount > 0 group by order_id""")}
O = {'d': [], 'sc': [], 'k': [], 'st': [], 'cg': [], 'bp': [], 'sp': []}
STI = {'delivered': 0, 'returned': 1, 'cancelled': 2}
for oid, od, sc, s, st, price, rs in con.execute("""select o.order_id, coalesce(o.delivery_date, o.order_date), o.scheme_id, o.sku, o.status, o.sale_price, r.restockable
          from orders o left join returns r using(order_id)"""):
    x = di(od)
    if x < 0 or x >= ND: continue
    O['d'].append(x); O['sc'].append(sc); O['k'].append(ki[s]); O['st'].append(STI[st])
    O['cg'].append(1 if st == 'delivered' or (st == 'returned' and rs == 0) else 0)
    O['bp'].append(price); O['sp'].append(sp.get(oid, price))
d.update(start=str(START), nd=ND, tx=T, od=O)
d['stock_now'] = [[sc, ki[s_], q] for sc, s_, q in con.execute("select scheme_id, sku, qty_on_hand from stock where period=202611 and qty_on_hand>0")]
for k_ in ('f', 'o', 'ft'): d.pop(k_, None)
json.dump(d, open(os.path.join(OUT, "data.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(',', ':'))
print("rows f/o/ft:", len(f), len(o), len(ft), "| counts:", counts)
for q in sql: print(q['id'], q['ans']['ru'])
