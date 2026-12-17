cd /tmp/claude-0/-home-user/b1e11463-6058-54be-b163-a09a8adbf319/scratchpad
export S=$PWD S0=$PWD; H=$PWD/build/Dyspozytor_Trakcji_PRS_Gdynia.html
bash suiteP.sh 2>&1 | grep -v "^tNocki3\|^tR"
echo -n "tNocki3: "; timeout 600 node tNocki3.js $H $PWD/shots 2>&1 | grep -E "ZLE|WYNIK" | tr '\n' ' '; echo
echo -n "tR: "; timeout 900 node tR.js $H $PWD/shots 2>&1 | grep -E "ZLE|WYNIK" | tr '\n' ' '; echo
echo -n "tT: "; timeout 600 node tT.js 2>&1 | grep -E "ZLE|WYNIK" | tr '\n' ' '; echo
echo -n "tU: "; timeout 900 node tU.js $H $PWD/shots 2>&1 | grep -E "ZLE|WYNIK|Pokaż" | tr '\n' ' '; echo
echo -n "mL: "; node mL.js 2>&1 | tail -1; echo -n "mLd: "; node mLd.js 2>&1 | tail -1
echo ODPORNOSC; SRC=$PWD/build TAG=_l10a sh agP/pwr/all.sh
echo KONIEC10
for t in t104 tSyLock tWag tWagSer tRows tXlPrn tPhShift tKmNote tSlCol tHalaRT tSyCp tSyFree tSyPlan tSyHid tSyPh tSyDup tE2E tSyLater tSyFreeDup tOrd tSyLater2 tNewVeh; do echo "tN/$t: $(S=$PWD timeout 900 node tN/$t.js 2>&1 | grep -E "ZLE|WYNIK" | tr "\n" " ")"; done
for t in tFs tFs2 tFuelSl tSyDel tSyDay; do echo "tN/$t: $(timeout 600 node tN/$t.js $PWD/build/Dyspozytor_Trakcji_PRS_Gdynia.html 2>&1 | grep -E "ZLE|WYNIK" | tr "\n" " ")"; done
