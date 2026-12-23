#!/bin/zsh
# Usage: shoot.sh <out dir> [screen ids...]: full-height screenshots, headless, 3 browsers at a time
D=${0:a:h}; O=$1; shift; mkdir -p $O; ids=($@)
[[ -z $ids ]] && ids=($(cat $D/data.js $D/pair.js $D/components.js $D/screens.js | sed 's/^if(typeof module.*//' > $O/.all.js; echo 'console.log(SCREENS.map(s=>s.id).join(" "))' >> $O/.all.js; node $O/.all.js))
one(){ export AGENT_BROWSER_SESSION=sky$1; shift
for f in $@; do w=1280; h=860; [[ $f == p-* || $f == f-* || $f == picks* || $f == onb* ]] && w=393 && h=852
agent-browser --allow-file-access set viewport $w $h ${SCALE:-1} >/dev/null 2>&1; agent-browser --allow-file-access open "file://$D/index.html?s=$f" >/dev/null; agent-browser wait 900 >/dev/null
echo "$f $(agent-browser eval 'const w=innerWidth;JSON.stringify({h:document.body.scrollHeight,over:document.documentElement.scrollWidth-w,broken:[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src.slice(-60)),out:[...document.querySelectorAll("body *")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&(r.right>w+1||r.left<-1)}).slice(0,4).map(e=>e.className||e.tagName)})')"
agent-browser screenshot --full "$O/$f.png" >/dev/null || echo "fail $f"; done
agent-browser errors; agent-browser close >/dev/null }
for k in 1 2 3; do g=(); for ((i=k;i<=$#ids;i+=3)); do g+=$ids[i]; done; [[ -n $g ]] && one $k $g & done; wait
