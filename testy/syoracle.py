import openpyxl, json, re, datetime, sys
wb=openpyxl.load_workbook(sys.argv[1])
def nv(v):
    if v is None: return ''
    if isinstance(v,datetime.datetime):
        if v.year<1901: return '%02d:%02d'%(v.hour,v.minute)
        return '%02d.%02d.%d'%(v.day,v.month,v.year)
    if isinstance(v,datetime.time): return '%02d:%02d'%(v.hour,v.minute)
    if isinstance(v,float) and v.is_integer(): v=int(v)
    s=re.sub(r'\s+',' ',str(v)).strip()
    if re.fullmatch(r'[.…\s]*',s) or re.fullmatch(r'km',s,re.I): return ''
    return s
out={}
for ws in wb.worksheets:
    t=nv(ws.cell(1,1).value)
    if not re.search('SYTUACJA TABOROWA',t,re.I) or re.search('PRZYPISANEGO',t,re.I): continue
    ds=''
    for c in range(2,15):
        x=nv(ws.cell(1,c).value)
        if re.search(r'\d{1,2}.*\d{4}',x): ds=x;break
    n=[int(x) for x in re.findall(r'\d+',ds)]
    if len(n)==4: d,d2,m,y=n; 
    elif len(n)==5: d,m,d2,m2,y=n
    else: continue
    if len(n)==4:
        if d<d2: day='%d-%02d-%02d'%(y,m,d)
        else:
            pm=12 if m==1 else m-1; py=y-1 if m==1 else y; day='%d-%02d-%02d'%(py,pm,d)
    else:
        y1=y-1 if m>m2 else y; day='%d-%02d-%02d'%(y1,m,d)
    D={}; hala=0
    for r in range(4,min(ws.max_row,400)+1):
        a=nv(ws.cell(r,1).value); b=nv(ws.cell(r,2).value); c=nv(ws.cell(r,3).value)
        if re.match(r'^I{1,3}\s*RZUT',a,re.I): hala=1; continue
        if not b or not re.fullmatch(r'\d+',c): continue
        hala=0
        num=int(c); vid='%s-%s'%(b.replace(' ',''), ('%03d'%num) if num<1000 else num)
        rec={}
        for k,i in [('pd',4),('pg',5),('p2',6),('puc',7),('pr',8),('pol',9),('uw',10)]:
            v=nv(ws.cell(r,i).value)
            if k=='pd': v=re.sub(r'^(\d[\d\s ]*(?:[.,]\d+)?)\s*km$',r'\1',v,flags=re.I)
            if v: rec[k]=v
        D[vid]=rec
    out.setdefault(day,{}); out[day].update(D) if False else out.__setitem__(day,D) if day not in out or len(D)>len(out[day]) else None
    print(ws.title,'->',day,len(D),file=sys.stderr)
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
