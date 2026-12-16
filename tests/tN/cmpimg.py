import sys
from PIL import Image, ImageChops
def L(p): return Image.open(p).convert('RGB')
def diff(a,b):
    b=b.resize(a.size); d=ImageChops.difference(a.convert('L'),b.convert('L')); h=d.histogram(); n=a.size[0]*a.size[1]
    return round(sum(i*v for i,v in enumerate(h))/n,2), round(sum(h[40:])/n*100,2)
for sc in sys.argv[1:]:
    import glob
    pr=sorted(glob.glob(sc+'/program*-1.png')); dl=sorted(glob.glob(sc+'/dl-*.png')); xl=sorted(glob.glob(sc+'/xl-*.png'))
    for i,p in enumerate(pr):
        a=L(p); out=[a]
        for lab,arr in (('pdf',dl),('xls',xl)):
            if i<len(arr): b=L(arr[i]); print(sc,i,lab,'srednia/procent pikseli rozne:',diff(a,b)); out.append(b.resize(a.size))
            else: print(sc,i,lab,'BRAK STRONY')
        w,h=a.size; c=Image.new('RGB',(w*len(out)+20*(len(out)-1),h),'white')
        for k,im in enumerate(out): c.paste(im,(k*(w+20),0))
        c.save(f'{sc}/porownanie{i}.png')
