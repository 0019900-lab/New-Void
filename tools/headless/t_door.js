const {sandbox,h,tick}=require('./headless.js'); const vm=require('vm'); const clear=()=>vm.runInContext('comic=null;newAb=null;newAbPend=null;resumeT=0;',sandbox);
function findTile(ch){ const G=h.G, r=[]; for(let y=0;y<h.H;y++)for(let x=0;x<h.W;x++) if(G[y][x]===ch) r.push({x,y}); return r; }
function run(lv,ch,useTime){
  h.load(lv); clear(); const L=h.LEVELS[lv]; const doors=findTile(ch); if(!doors.length){console.log('no',ch,'in level',lv);return;}
  const d=doors[0]; const P=h.P; P.x=d.x-4; P.y=9.2; P.vx=P.vy=0; 
  let maxx=0,err=null;
  try{ for(let i=0;i<60*6;i++){ clear(); tick(1/60); h.inp.sax=1; h.inp.jump=false; if(useTime) h.timeT=3; h.update(1/60); maxx=Math.max(maxx,h.P.x); if(i%5==0)h.render(); } }catch(e){err=e;}
  console.log('level',lv,L.n,'tile',ch,'at x',d.x,'| useTime',useTime,'| max player x',maxx.toFixed(2),'| passed door:',maxx>d.x+1,err?'ERR '+err.message+' '+(err.stack||'').split('\n')[1]:'');
}
for(const [lv,ch] of [[6,'Q'],[8,'Q'],[4,'F']]){ run(lv,ch,false); run(lv,ch,ch==='Q'); }
