const puppeteer=require('puppeteer-core');
(async()=>{
 const b=await puppeteer.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--disable-gpu']});
 const p=await b.newPage();
 const W=+(process.env.W||1440),H=+(process.env.H||900);
 await p.setViewport({width:W,height:H});
 const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
 const url=process.argv[2]||'http://localhost:4173/';
 await p.goto(url,{waitUntil:'domcontentloaded'});
 const times=(process.env.T||'').split(',').filter(Boolean).map(Number);
 let last=0;
 for(const t of times){await new Promise(r=>setTimeout(r,t-last));last=t;await p.screenshot({path:`/tmp/hb/shots/${process.env.P||'s'}-${t}.png`});}
 if(process.env.FULL){await new Promise(r=>setTimeout(r,500));
   const scrolls=(process.env.FULL).split(',').map(Number);
   for(const y of scrolls){await p.evaluate(y=>window.scrollTo(0,y),y);await new Promise(r=>setTimeout(r,900));await p.screenshot({path:`/tmp/hb/shots/${process.env.P||'s'}-y${y}.png`});}
 }
 console.log('errors:',errs);await b.close();
})();
