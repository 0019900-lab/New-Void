const fs=require('fs'),vm=require('vm'),path=require('path');
process.chdir(require('path').resolve(__dirname,'../..'));
const noopFn=()=>{}; 
const ctxStub=new Proxy({}, {get:(t,k)=>{ if(k==='canvas')return canvasStub; if(k==='measureText')return ()=>({width:10}); if(k==='createLinearGradient'||k==='createRadialGradient'||k==='createPattern')return ()=>({addColorStop:noopFn}); if(k==='getImageData')return (x,y,w,h)=>({data:new Uint8ClampedArray(Math.max(4,w*h*4)).fill(255)}); if(k in t)return t[k]; return noopFn; }, set:(t,k,v)=>{t[k]=v;return true;}});
const canvasStub={width:900,height:500,style:{},getContext:()=>ctxStub,addEventListener:noopFn,setPointerCapture:noopFn,getBoundingClientRect:()=>({left:0,top:0,width:900,height:500}),toDataURL:()=>''};
const el=()=>({style:{},addEventListener:noopFn,appendChild:noopFn,setAttribute:noopFn,getContext:()=>ctxStub,width:100,height:100,classList:{add:noopFn,remove:noopFn},getBoundingClientRect:()=>({left:0,top:0,width:900,height:500})});
const store={}; 
class Img{ constructor(){this._s='';this.width=256;this.height=256;this.naturalWidth=256;this.naturalHeight=256;} set src(v){this._s=v; this.width=this.naturalWidth=/boss\/b\d_(intro|attack|hurt|phase|defeat)/.test(v)?1280:1024; this.height=this.naturalHeight=this.width; setTimeout(()=>{this.complete=true;this.onload&&this.onload();},0);} get src(){return this._s;} }
const sandbox={console, performance:{now:()=>T0}, Math, JSON, Date, Set, Map, Array, Object, Number, String, Boolean, Promise, setTimeout, clearTimeout, setInterval:()=>0, clearInterval:noopFn, Uint8Array, Uint8ClampedArray, Float32Array, parseInt, parseFloat, isNaN, Image:Img,
 document:{getElementById:()=>canvasStub, createElement:(n)=>n==='canvas'?{...canvasStub,getContext:()=>ctxStub}:el(), addEventListener:noopFn, body:el(), documentElement:el(), fonts:{load:()=>Promise.resolve(),ready:Promise.resolve()}, hidden:false},
 localStorage:{getItem:k=>(k in store?store[k]:null),setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}}, navigator:{vibrate:noopFn,userAgent:'node',language:'ar'}, innerWidth:900, innerHeight:500, devicePixelRatio:1,
 requestAnimationFrame:()=>0, cancelAnimationFrame:noopFn, addEventListener:noopFn, removeEventListener:noopFn, matchMedia:()=>({matches:false,addEventListener:noopFn,addListener:noopFn}),
 fetch:(u)=>Promise.resolve({ok:true,json:()=>Promise.resolve(JSON.parse(fs.readFileSync(String(u).split('?')[0],'utf8'))),text:()=>Promise.resolve(''),arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))}),
 AudioContext:function(){return new Proxy({},{get:(t,k)=>k==='destination'?{}:k==='currentTime'?0:()=>new Proxy({connect:noopFn,start:noopFn,stop:noopFn,gain:{value:1,setValueAtTime:noopFn,linearRampToValueAtTime:noopFn,exponentialRampToValueAtTime:noopFn},frequency:{value:1,setValueAtTime:noopFn,exponentialRampToValueAtTime:noopFn},playbackRate:{value:1}},{get:(a,b)=>a[b]??noopFn})});}, Audio:function(){return {play:()=>Promise.resolve(),pause:noopFn,addEventListener:noopFn,load:noopFn,volume:1,cloneNode:()=>({play:()=>Promise.resolve(),pause:noopFn,addEventListener:noopFn})};}, speechSynthesis:{speak:noopFn,cancel:noopFn,getVoices:()=>[]}, SpeechSynthesisUtterance:function(){}, location:{search:'',hash:'',reload:noopFn}, history:{pushState:noopFn,replaceState:noopFn}, URL:{createObjectURL:()=>''}, Blob:function(){}, OffscreenCanvas:undefined, ResizeObserver:undefined, screen:{orientation:{lock:()=>Promise.resolve()}}};
let T0=1000; sandbox.window=sandbox; sandbox.globalThis=sandbox; sandbox.self=sandbox;
const doc=sandbox.document; sandbox.performance.now=()=>T0*1000;
vm.createContext(sandbox);
const order=['voicelines.js','extras.js','assets.js','skin.js','boss1.js','boss23.js','puzzle.js','anim.js','ui.js','game.js'];
const errors=[];
for(const f of order){ try{ vm.runInContext(fs.readFileSync(f,'utf8'),sandbox,{filename:f}); }catch(e){ console.log('LOAD ERROR in',f,':',e.message.split('\n')[0]); console.log((e.stack||'').split('\n').slice(0,4).join('\n')); process.exit(1);} }
// expose helpers
vm.runInContext(`globalThis.__h={get lvl(){return lvl},get boss(){return boss},get P(){return P},get G(){return G},get state(){return state},get hz(){return hz},get orbs(){return orbs},get inp(){return inp},get W(){return W},get H(){return H},get en(){return en},get lvlDeaths(){return lvlDeaths},set timeT(v){timeT=v},get timeT(){return timeT},update,render,load,hurtBoss,set opts_hard(v){opts.hard=v},get LEVELS(){return LEVELS},get goal(){return goal},die:()=>die(),get echoes(){return PZ}}`,sandbox);
module.exports={sandbox,h:sandbox.__h,tick:(n)=>{T0+=n}};
if(require.main===module) console.log('loaded OK');
