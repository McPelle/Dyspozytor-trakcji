#!/bin/sh
# kopiuje zbudowany program do katalogu „serwera” (jak GitHub Pages): $1 = katalog docelowy (domyślnie site)
B=${SRC:-$(dirname $0)/../build}; D=${1:-$(dirname $0)/site}; mkdir -p $D/icons
cp $B/Dyspozytor_Trakcji_PRS_Gdynia.html $D/index.html; cp $B/sw.js $D/sw.js; cp $B/ver.txt $D/ver.txt; cp $B/pwa/manifest.webmanifest $D/; cp $B/pwa/icons/* $D/icons/
