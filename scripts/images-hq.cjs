// Regenerates all responsive images from the original-resolution Wix files in /tmp/hb/orig (fallback /tmp/hb/img).
const sharp=require('/home/user/habarzelia/node_modules/sharp');const fs=require('fs');const path=require('path');
const OUT='/home/user/hb-repo/public/img';const J='/home/user/hb-repo/src/images.json';
sharp.concurrency(2);
const map={
 'hero-fire-spiral':'bd2ad739cb41','hammer-hot-iron':'0d0e00539ea6','amnon-forge':'307042ea255b','amnon-portrait':'30d55ed970b9','amnon-early':'448910e09dbf',
 'sparks-grinder':'889e0d9d5f75','sparks-closeup':'8dd834e1140d','sparks-student':'9eb0219e5bd8',
 'ws-couple-1':'1ce6079dc333','ws-couple-2':'c6594cf3d8dd','ws-couple-3':'eb6cb430bb65','ws-couple-4':'063a131a5843','ws-kids-1':'14fc4f285d6c','ws-kids-2':'4ecc07b4bfa3','ws-group-1':'f296ad2c1ba2','ws-group-2':'fe48ae321e3f','ws-group-3':'b7ebac26c201','ws-group-4':'a9ae3051304f','ws-friends':'44f568d21f69',
 'course-1':'1e4a6375020b','course-2':'393bf1d6d8b6','course-3':'754ec621124d','course-4':'a8cdfe6efc83','course-5':'c67df8e8735f','course-6':'ccafc42791be','course-7':'e1bdedf80517','course-8':'4968cf16fe8a','course-9':'9c4a71ff1d17','course-10':'a6d32d1e3a5e','course-11':'7614d18436e9','course-12':'93588ea5dab1',
 'demo-flame':'f2aa5223ebb9','demo-tool-wall':'6dd7c76a1ae7','demo-interior':'fdd250ee7215','demo-forge-fire':'7635d87d7d8e','demo-group':'d45d3a4618b8',
 'work-bird-1':'2df015138af7','work-bird-2':'59a89d7fe5af','work-heron':'973a144d925e','work-horse':'e640b740aa42','work-bird-perch':'b023a2815c99','work-birds-pair':'a8a80586de51','work-gold-bird':'58ee61efee30','work-flower-anvil':'86c958fe0a85','work-red-flower':'d4f1c0924056','work-flowers':'c8fdcade3d98','work-dragon':'bd5b2a4522bf','work-owls':'09e2339fb37f','work-wine-leaf':'17099e988392','work-branch':'4480b0d045be','work-balcony':'daa297a8043a','work-railing':'fe9b9e6f43f3','work-wall-tree':'cff2787f8968','work-wall-art':'ecc0d404a3b6','work-swan':'f62de9986030','work-cat':'8f2c6594ad23','work-scales':'f79e3c9aa051','work-fountain':'1d77ee50296f','work-cart':'dee6be2a5cf5','work-gate':'cb3433c41def','work-bird-wood':'52f34454d724','work-hedgehogs':'87b2b97b8422',
 'process-hot-anvil':'97d682b4c8e3','process-hammer':'f933b2e9a479','process-hardy':'30a6649ae30c','process-forge':'0f81a366c76c','process-strike':'01abc32a30c6',
};
const W=[480,960,1600,2400];
function srcOf(id){for(const d of ['/tmp/hb/orig','/tmp/hb/img'])for(const e of ['jpg','jpeg','png']){const f=`${d}/${id}.${e}`;if(fs.existsSync(f))return f;}throw id;}
async function emit(name,base,meta,out){out[name]={w:meta.width,h:meta.height};
 for(const w of W){ if(w>meta.width && w!==480) continue; const ww=Math.min(w,meta.width);
  const r=sharp(base).resize(ww,null,{kernel:'lanczos3'});
  await r.clone().avif({quality:w>=1600?58:64,effort:5}).toFile(`${OUT}/${name}-${w}.avif`);
  await r.clone().webp({quality:w>=1600?80:84,smartSubsample:true,effort:5}).toFile(`${OUT}/${name}-${w}.webp`);}}
(async()=>{const out=JSON.parse(fs.readFileSync(J));
 const only=process.argv[2]?process.argv[2].split(','):null;
 for(const [name,id] of Object.entries(map)){ if(only&&!only.includes(name))continue;
  const buf=await sharp(srcOf(id)).rotate().toBuffer();const meta=await sharp(buf).metadata();
  await emit(name,buf,meta,out);
  if(name==='amnon-forge'){ const c=await sharp(buf).extract({left:0,top:0,width:meta.width,height:Math.round(meta.height*0.947)}).flop().toBuffer();
   await emit('hero-forge',c,await sharp(c).metadata(),out);}
  process.stdout.write(name+' ');}
 fs.writeFileSync(J,JSON.stringify(out));})();
