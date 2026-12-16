const potrace=require('potrace');const sharp=require('sharp');
(async()=>{
 const buf=await sharp('/tmp/hb/img/c4122a457858.png').extractChannel(3).negate().resize(2778).blur(4).threshold(128).toColourspace('srgb').png().toBuffer();
 potrace.trace(buf,{threshold:128,turdSize:100,optTolerance:1,alphaMax:1.1},(e,svg)=>{if(e)throw e;require('fs').writeFileSync('/tmp/hb/logo.svg',svg);console.log(svg.length, svg.slice(0,300))});
})();
