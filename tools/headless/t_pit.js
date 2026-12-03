const {sandbox,h,tick}=require('./headless.js'); const vm=require('vm'); const ev=s=>vm.runInContext(s,sandbox); const clear=()=>ev('comic=null;newAb=null;newAbPend=null;resumeT=0;');
for (const [lv,name,hp] of [[5,'boss1',2],[15,'boss3',2]]) {
  h.load(lv); clear(); ev('boss.hp='+hp); ev('boss.ck=1'); let i=0; for(;i<60*8;i++){clear();ev('inv=9');tick(1/60);h.update(1/60);} 
  const rm=h.boss.j.rm.length; // pit exists?
  const before=h.lvlDeaths; ev('inv=0'); h.P.x=3; h.P.y=9.2; h.P.vx=0; h.P.vy=0; let died=false; for(let k=0;k<90;k++){clear();ev('inv=0');tick(1/60);h.update(1/60); if(h.state!=='play'||h.lvlDeaths>before){died=true;break;} h.inp.sax=0;}
  console.log(name,'collapsed tiles',rm,'| standing over the pit kills:',died);
}
// boss spikes drawn row check: capture drawImage y for spike_pop
h.load(5); clear(); const calls=[]; const orig=sandbox.document.getElementById; 
ev('hz.push({x:10,w:3,t:.4})'); ev('globalThis.__spy=[]; const _d=ctx.drawImage; ');
console.log('floor top row used by spikes: scan ->', ev("(()=>{const m=Math.floor(W/2);let fy=H-1;while(fy>0&&G[fy][m]!=='#')fy--;while(fy>0&&G[fy-1][m]==='#')fy--;return fy})()"),'(spike base should be at y = this row)');
