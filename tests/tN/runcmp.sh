#!/bin/bash
# uruchamia porównanie program / PDF / Excel w nowym folderze cmp_<nr>
S=/tmp/claude-0/-home-user/b1e11463-6058-54be-b163-a09a8adbf319/scratchpad
cd $S
N=$(date +%s)
sed "s#process.env.S + '/cmp3'#process.env.S + '/cmp_$N'#; s#fs.rmSync(OUT, { recursive: true, force: true }); ##" tN/cmp3.js > tN/cmp_run.js
S=$S timeout 900 node tN/cmp_run.js > cmp_$N.log 2>&1
cd cmp_$N
for d in */; do
  ( cd $d
    timeout 120 soffice --headless --convert-to pdf --outdir xl excel.xlsx >/dev/null 2>&1
    echo "$d excel stron: $(pdfinfo xl/excel.pdf | grep ^Pages | tr -s ' ' | cut -d' ' -f2)  pdf stron: $(pdfinfo pdf.pdf | grep ^Pages | tr -s ' ' | cut -d' ' -f2)"
    pdftoppm -r 100 -png pdf.pdf dl; pdftoppm -r 100 -png xl/excel.pdf xl
    for p in program*.pdf; do pdftoppm -r 100 -png $p ${p%.pdf}; done )
done
python3 ../cmpimg.py */ 2>/dev/null
python3 - <<'EOF'
from PIL import Image
import glob
for f in sorted(glob.glob('*/program*-1.png')+glob.glob('*/dl-*.png')+glob.glob('*/xl-*.png')):
    im=Image.open(f).convert('L'); bw=im.point(lambda v:255 if v<120 else 0); print(f, bw.getbbox())
EOF
echo DIR cmp_$N
