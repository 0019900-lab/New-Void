const {sandbox,h,tick}=require('./headless.js'); const vm=require('vm'); const ev=s=>vm.runInContext(s,sandbox); const clear=()=>ev('comic=null;newAb=null;newAbPend=null;resumeT=0;');
function find(ch){const r=[];for(let y=0;y<h.H;y++)for(let x=0;x<h.W;x++)if(h.G[y][x]===ch)r.push({x,y});return r;}
// ---- echo puzzle
(function(){ h.load(4); clear(); const rune=find('P')[0], gate=find('F')[0]; const P=h.P; P.x=rune.x+.1; P.y=rune.y+.2; P.vx=0;
  for(let i=0;i<70;i++){clear();tick(1/60);h.inp.sax=0;h.update(1/60);} const made=ev('PZ.__t=0;1')&&true; 
  const echo1=vm.runInContext("(()=>{try{return PZ.open('F',"+gate.x+","+gate.y+")}catch(e){return 'err'}})()",sandbox);
  P.x=gate.x-1.2; P.y=9.2; let mx=0; for(let i=0;i<120;i++){clear();tick(1/60);h.inp.sax=1;h.update(1/60);mx=Math.max(mx,h.P.x);} console.log('ECHO: gate open while echo lives:',echo1,'| player passed gate:',mx>gate.x+1);
  P.x=rune.x+6; P.y=9.2; for(let i=0;i<60*10;i++){clear();tick(1/60);h.inp.sax=0;P.x=rune.x+6;h.update(1/60);}  // wait for the echo to expire, away from the rune
  P.x=gate.x-1.2; P.y=9.2; mx=0; for(let i=0;i<120;i++){clear();tick(1/60);h.inp.sax=1;h.update(1/60);mx=Math.max(mx,h.P.x);} console.log('ECHO: after expiry the gate blocks:',mx<gate.x+.5);
})();
// ---- bosses
for (const [lv,name] of [[5,'boss1'],[9,'boss2'],[15,'boss3']]) for (const hard of [0,1]) {
  h.opts_hard=hard; h.load(lv); clear(); const b=h.boss; let err=null, deaths=0, hits=0, phases=new Set(), maxHz=0, vulnSeen=0, frames=0; const hp0=b.hp;
  const origDie=h.die;
  try{
    for(let i=0;i<60*70;i++){ clear(); tick(1/60); const P=h.P;
      // bot: wander + jump + occasional dash
      h.inp.sax=Math.sin(i/70)>0?1:-1; h.inp.jump=(i%45)<10; h.inp.jp=(i%45)==0; h.inp.dp=(i%130)==0;
      h.update(1/60); if(i%6==0)h.render(); frames++;
      if(h.boss){ phases.add(h.boss.hp>4?1:h.boss.hp>2?2:3); maxHz=Math.max(maxHz,h.hz.length); if(h.boss.vuln>0)vulnSeen++; }
      if(h.state!=='play'){ h.load(lv); clear(); } 
    }
  }catch(e){err=e;}
  console.log(name,'hard',hard,'| frames',frames,'| vulnerability frames seen',vulnSeen,'| max zones',maxHz,'| deaths',h.lvlDeaths, err?('ERR '+err.message+'\n'+(err.stack||'').split('\n').slice(1,4).join('\n')):'| no errors');
}
// ---- scripted full fight: open window -> dash into boss, check hp, phases, defeat
for (const [lv,name] of [[5,'boss1'],[9,'boss2'],[15,'boss3']]) { h.opts_hard=0; h.load(lv); clear(); const b=h.boss; const log=[]; let err=null;
  try{ for(let i=0;i<60*120 && h.boss && !h.boss.dead && h.state==='play';i++){ clear(); ev('inv=9'); tick(1/60); const bb=h.boss;
      h.P.y=Math.min(h.P.y,9.2); if(bb.j){ if(i%240===120){ if(bb.k==='A'){bb.j.open=1.5; bb.ts=0;} else bb.j.vuln=1.5; } }
      const win=(bb.j&&(bb.j.vuln>0||bb.j.open>0)); if(win){ h.P.x=bb.x+.4-.8; h.P.y=bb.y+.1; ev('dashT=.15'); } 
      const hp=bb.hp; h.inp.sax=0; h.update(1/60); if(h.boss&&h.boss.hp<hp) log.push(h.boss.hp); if(i%10==0)h.render(); } }catch(e){err=e;}
  console.log(name,'scripted fight: hp sequence',JSON.stringify(log),'| boss dead flag:',!!(h.boss&&h.boss.dead),'| state',h.state, err?('ERR '+err.message+(err.stack||'').split('\n')[1]):'');
}
