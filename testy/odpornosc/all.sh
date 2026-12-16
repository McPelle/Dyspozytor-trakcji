#!/bin/sh
# agP: wszystkie testy awarii po kolei. TAG=_base SRC=<katalog base9> – ten sam zestaw na wersji przed zmianami.
cd $(dirname $0)
for t in t t1_view t2_kill t3_storage t4_multi t5_sw t6_live t7_misc t8_offline; do
  timeout 2400 node $t.js > out_$t${TAG}.txt 2>&1; echo "$t: $(grep -c '^OK' out_$t${TAG}.txt) OK, $(grep -c '^ZLE' out_$t${TAG}.txt) ZLE $(grep -o 'WYNIK.*' out_$t${TAG}.txt)"
done
