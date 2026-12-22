// Inline the single CSS bundle into every HTML page (removes the render-blocking request).
// The easy version (/easy/) carries its own small stylesheet, so the site's bundle is taken out of it.
const fs=require('fs'),path=require('path');
const dist=path.join(__dirname,'..','dist');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
for(const f of walk(dist).filter(f=>f.endsWith('.html'))){
  let h=fs.readFileSync(f,'utf8');
  h=h.replace(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g,(m,href)=>f.endsWith(path.join('easy','index.html'))?'':`<style>${fs.readFileSync(path.join(dist,href),'utf8')}</style>`);
  fs.writeFileSync(f,h);
}
console.log('css inlined');
