cd /tmp/claude-0/-home-user/b1e11463-6058-54be-b163-a09a8adbf319/scratchpad
export S=$PWD
for t in agF/t/nkb agF/t/nms agF/t/nff agF/t/m_rt agF/t/m_rt2 agF/t/kb agF/t/kb2 agF/t/ms agF/t/cp agF/t/ctx agF/t/fill agO_test agQ_test agL_test agK_test agH/agH_map_test agH/agH_view_test agH/agH_pwa_test dbgcp dbgsyw5 dbgsynew2 dbgrec dbgfx tNocki2 tNocki3 tR; do
  [ -f $t.js ] || { echo "$t: BRAK"; continue; }
  echo -n "$t: "; timeout 600 node $t.js 2>&1 | grep -E "WYNIK|ZLE|wynik" | tail -3 | tr '\n' ' '; echo
done
for t in agJ/agJ_test agJ_test; do [ -f $t.js ] && { echo -n "$t: "; timeout 600 node $t.js 2>&1 | grep -E "WYNIK|ZLE" | tail -3|tr '\n' ' '; echo; }; done
(cd build && node tutcov_test.js 2>&1 | tail -2)
echo -n "t117: "; timeout 900 node t117.js $S/build/Dyspozytor_Trakcji_PRS_Gdynia.html 2>&1 | grep WYNIK
echo KONIEC
