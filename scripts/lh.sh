#!/bin/bash
# usage: lh.sh url name [desktop]
EXTRA=""
[ "$3" = "desktop" ] && EXTRA="--preset=desktop"
CHROME_PATH=/usr/bin/google-chrome npx lighthouse "$1" --quiet --chrome-flags="--headless=new --no-sandbox" $EXTRA --output=json --output-path=/tmp/hb/lh-$2.json >/dev/null 2>&1
node -e "const r=require('/tmp/hb/lh-$2.json');const c=r.categories;console.log('$2',Object.values(c).map(x=>x.id+':'+Math.round(x.score*100)).join(' '));for(const a of Object.values(r.audits)){if(a.score!==null&&a.score<1&&a.scoreDisplayMode!=='informative'&&a.scoreDisplayMode!=='notApplicable'&&a.scoreDisplayMode!=='manual')console.log('  -',a.id,a.score,a.displayValue||'')}"
