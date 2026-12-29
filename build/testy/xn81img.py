# 10.81: żaden obraz nie leży na kratkach z danymi (poza nagłówkiem kartki: pasek tytułu/data) – tylko wąskie paski ramki (≤ 20 px)
import zipfile, re, sys, json, openpyxl
from openpyxl.utils import get_column_letter
f = sys.argv[1]; z = zipfile.ZipFile(f); wb = openpyxl.load_workbook(f); res = {'imgs': 0, 'big_on_data': 0, 'thin': 0, 'head': 0, 'ex': []}
wbx = z.read('xl/workbook.xml').decode(); rels = z.read('xl/_rels/workbook.xml.rels').decode()
for ws in wb.worksheets:
    if ws.sheet_state != 'visible': continue
    m = re.search(r'<sheet [^>]*name="%s"[^>]*r:id="([^"]+)"' % re.escape(ws.title), wbx); t = re.search(r'Id="%s"[^>]*Target="([^"]+)"' % m.group(1), rels)
    sp = 'xl/' + t.group(1).lstrip('/').replace('xl/', ''); rp = 'xl/worksheets/_rels/' + sp.split('/')[-1] + '.rels'
    if rp not in z.namelist(): continue
    dr = re.search(r'Type="[^"]*/drawing" Target="([^"]+)"', z.read(rp).decode())
    if not dr: continue
    d = z.read('xl/drawings/' + dr.group(1).split('/')[-1]).decode()
    cw = lambda c: ((ws.column_dimensions[get_column_letter(c + 1)].width or 9) * 7 + 5)
    rh = lambda r: ((ws.row_dimensions[r + 1].height or 15) * 4 / 3)
    lp_rows = sorted({c.row for row in ws.iter_rows() for c in row if str(c.value or '').strip() == 'Lp'}) or [7]
    lp_y = [sum(rh(i) for i in range(r - 1)) for r in lp_rows]
    for a in re.findall(r'<xdr:(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)[^>]*>.*?</xdr:(?:twoCellAnchor|oneCellAnchor|absoluteAnchor)>', d, re.S):
        res['imgs'] += 1; g = lambda tag: [int(x) for x in re.search(r'<xdr:%s><xdr:col>(\d+)</xdr:col><xdr:colOff>(-?\d+)</xdr:colOff><xdr:row>(\d+)</xdr:row><xdr:rowOff>(-?\d+)</xdr:rowOff>' % tag, a).groups()] if re.search('<xdr:%s>' % tag, a) else None
        fr, to = g('from'), g('to'); ext = re.search(r'<xdr:ext cx="(\d+)" cy="(\d+)"', a)
        x0 = sum(cw(i) for i in range(fr[0])) + fr[1] / 9525; y0 = sum(rh(i) for i in range(fr[2])) + fr[3] / 9525
        if to: x1 = sum(cw(i) for i in range(to[0])) + to[1] / 9525; y1 = sum(rh(i) for i in range(to[2])) + to[3] / 9525
        else: x1 = x0 + int(ext.group(1)) / 9525; y1 = y0 + int(ext.group(2)) / 9525
        w, h = x1 - x0, y1 - y0
        if h <= 80 and any(y0 >= (lp_y[i - 1] if i else -1) and y1 <= lp_y[i] + 2 and (i == 0 or y0 > lp_y[i] - 120) for i in range(len(lp_y))): res['head'] += 1; continue  # pasek tytułu / data nad nagłówkiem tabeli
        if min(w, h) <= 20: res['thin'] += 1; continue
        res['big_on_data'] += 1; len(res['ex']) < 5 and res['ex'].append([ws.title, round(w), round(h), fr[:3:2]])
print(json.dumps(res, ensure_ascii=False))
