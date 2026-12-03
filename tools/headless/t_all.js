const {sandbox,h,tick}=require('./headless.js'); const vm=require('vm'); const ev=s=>vm.runInContext(s,sandbox); const clear=()=>ev('comic=null;newAb=null;newAbPend=null;resumeT=0;');
let bad=0;
for (let lv=0; lv<h.LEVELS.length; lv++) { h.opts_hard=lv%2; h.load(lv); clear(); let err=null, maxx=0;
  try{ for(let i=0;i<60*25;i++){ clear(); ev('inv=9'); tick(1/60); h.inp.sax=1; h.inp.jump=(i%40)<14; h.inp.jp=(i%40)==0; h.inp.dp=(i%170)==0; h.inp.sp=(i%300)==5; h.inp.tp=(i%200)==7; h.inp.bp=(i%250)==9; h.update(1/60); if(i%8==0)h.render(); maxx=Math.max(maxx,h.P.x); if(h.state!=='play'){h.load(lv);clear();} } }catch(e){err=e;}
  if(err){bad++;} console.log(String(lv).padStart(2),h.LEVELS[lv].n.padEnd(14),'width',String(h.W).padStart(4),'bot reached x',maxx.toFixed(0).padStart(4),err?'ERR '+err.message+' @'+(err.stack||'').split('\n')[1].trim():'ok');
}
console.log(bad?('FAILED levels: '+bad):'all 16 levels run + render without errors');
