cd /tmp/rev2_scripts
for i in 1 2 3; do timeout 600 node mylast.js blandet 150 28 > L30_b_$i.log 2>&1; done
for i in 1 2 3; do timeout 600 node mylast.js blandet 150 13 > L15_b_$i.log 2>&1; done
timeout 600 node mylast.js taster 150 28 > L30_t_1.log 2>&1
echo DONE > last_done
