import json, os, sys
B=os.path.dirname(os.path.abspath(__file__))
t=open(f'{B}/template.html').read()
css=open(f'{B}/app.css').read()+open(f'{B}/polregio.css').read()+open(f'{B}/skin3d.css').read()
js=''.join(open(f'{B}/{f}').read()+'\n' for f in ['fleetdata.js','engine.js','core.js','grid.js','sheet.js','fmt.js','gen.js','mapgen.js','edit.js','excel.js','main.js','views.js','weather.js','io.js','cloud.js','safety.js','live.js','ribbon.js','xr2.js','xf.js','agE.js','agG.js','agH.js','agK.js','agF.js','agJ.js','agL.js','agI.js','agM.js','agO.js','agN.js','agQ.js','agP.js','agR.js','agS.js','agT.js','agU.js','agV.js','agW.js','agX.js','agY.js','agZ.js','agCP.js','agAW.js','agHR.js','agNT.js','agEG.js','agXH.js','agXI.js','agXJ.js','agXK.js','agXL.js','agXM.js','agXN.js','agXW.js'] if os.path.exists(f'{B}/{f}'))
_d=json.load(open(f'{B}/../data.json'))
# bez nazwisk maszynistów i bez danych paliwa – wpisywane od nowa w programie
_d['drivers']=[]; _d['fuelNov']=[]
for _nr,_m in _d['mapping'].items():
    for _c in _m.values(): _c['m1']=''; _c['m2']=''
data=json.dumps(_d,ensure_ascii=False).replace('</','<\\/')
import glob,base64
ph={}
phmd={}
for f in sorted(glob.glob(f'{B}/../assets/photos/*.png')):
    n=os.path.basename(f)[:-4]
    if n.endswith('_sm') or n=='contact': continue
    sm=f'{B}/../assets/photos/{n}_sm.webp'; src=sm if os.path.exists(sm) else f
    ph[n]=('data:image/webp;base64,' if src.endswith('.webp') else 'data:image/png;base64,')+base64.b64encode(open(src,'rb').read()).decode()
for f in sorted(glob.glob(f'{B}/../assets/photos/unit/*.png')):
    n=os.path.basename(f)[:-4]
    if n.endswith('_sm'): continue
    sm=f'{B}/../assets/photos/unit/{n}_sm.webp'; src=sm if os.path.exists(sm) else f
    ph[n]=('data:image/webp;base64,' if src.endswith('.webp') else 'data:image/png;base64,')+base64.b64encode(open(src,'rb').read()).decode()
cred={}
cp=f'{B}/../assets/photos/credits.json'
if os.path.exists(cp): cred=json.load(open(cp))
asset={}
for k,fn in [('herbPR','polregio_herb'),('logo','polregio_logo'),('herb','herb_pomorskie'),('herbGdynia','herb_gdynia')]:
    for ext,mt in [('.svg','image/svg+xml'),('.png','image/png')]:
        fp=f'{B}/../assets/{fn}{ext}'
        if os.path.exists(fp) and os.path.getsize(fp)>100:
            asset[k]=f'data:{mt};base64,'+base64.b64encode(open(fp,'rb').read()).decode(); break
for k,fn in [('wmALd','wm_EN57ALd-2224.webp'),('wmSA','wm_SA138-005.webp'),('wmEN57','wm_EN57-1380.webp'),('wmSA137','wm_SA136-007.webp')]:
    fp=f'{B}/../assets/{fn}'
    if os.path.exists(fp): asset[k]='data:image/webp;base64,'+base64.b64encode(open(fp,'rb').read()).decode()
web='--web' in sys.argv
if web: asset={}; ph={}; phmd={}; cred={}; t=t.replace('POLREGIO · Pomorski Zakład w Gdyni · ','Pomorski Zakład w Gdyni · ')
js='const ASSETS='+json.dumps(asset)+';\n'+js
js='const PHOTOS_MD='+json.dumps(phmd)+';const PHOTOS='+json.dumps(ph)+';const PHOTO_CREDITS='+json.dumps(cred)+';\n'+js
libs=''
dev='--dev' in sys.argv
for f in ['node_modules/exceljs/dist/exceljs.min.js','node_modules/three/build/three.min.js','gfx.js','gfx3d.js']:
    p=f'{B}/{f}'
    if os.path.exists(p):
        libs+= f'<script src="{f}"></script>\n' if dev else '<script>'+open(p).read().replace('</script','<\\/script')+'</script>\n'
# PDF.js (Apache-2.0) – osadzony jako tekst, uruchamiany dopiero przy wczytaniu pliku PDF
for i,f in [('lib-pdfjs','node_modules/pdfjs-dist/pdf.min.mjs'),('lib-pdfjs-worker','node_modules/pdfjs-dist/pdf.worker.min.mjs')]:
    p=f'{B}/{f}'
    if os.path.exists(p): libs+=f'<script type="text/plain" id="{i}">/* PDF.js – Mozilla, Apache License 2.0 */\n'+open(p).read().replace('</script','<\\/script')+'</script>\n'
out=t.replace('/*__CSS__*/',css).replace('/*__DATA__*/',data).replace('<!--__LIBS__-->',libs).replace('/*__JS__*/',js.replace('</script','<\\/script'))
if not web and not dev: out=out.replace('</head>','<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#d4001a"><link rel="icon" type="image/png" sizes="32x32" href="icons/icon-32.png"><link rel="apple-touch-icon" sizes="180x180" href="icons/apple-touch-icon.png"><meta name="application-name" content="Dyspozytor Trakcji PRS Gdynia"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="Dyspozytor PRS"><meta name="format-detection" content="telephone=no">\n</head>',1)
import hashlib; _v=hashlib.sha1(out.encode()).hexdigest()[:12]; out=out.replace('<head>','<head><meta name="app-ver" content="'+_v+'">',1)
import datetime, zoneinfo; _bt=datetime.datetime.now(zoneinfo.ZoneInfo('Europe/Warsaw')).strftime('%d.%m.%Y %H:%M'); import re as _re; _lv=max([(int(a),int(b)) for a,b in _re.findall(r"Łatka (\d+)\.(\d+)", open(f'{B}/agZ.js',encoding='utf-8').read())] or [(0,0)]); _ln=f'{_lv[0]}.{_lv[1]:02d}'
# 10.71 MECHANIZM (dyspozytor 23.12.2026: „po Ctrl+F5 dalej łatka z 13:26”): na górze NUMER ŁATKI (np. „łatka 10.71”) – godzina budowy myliła z godziną wydania. Nie usuwać.
out=out.replace('<span class="clock" id="clock">','<span class="appver" title="Wersja programu – numer łatki (zbudowano '+_bt+'). Po Ctrl+F5 powinna być najnowsza.">łatka '+_ln+'</span><span class="clock" id="clock">',1)
name='dev.html' if dev else ('web/index.html' if web else 'Dyspozytor_Trakcji_PRS_Gdynia.html')
os.makedirs(f'{B}/web',exist_ok=True)
open(f'{B}/{name}','w').write(out); open(f'{B}/'+('web/' if web else '')+('ver_dev.txt' if dev else 'ver.txt'),'w').write(_v); print(name, len(out)//1024,'KB')
