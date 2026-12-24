(function () {
"use strict";
const { $, $$, el, sv, calm, sign, press, seen, col, themed } = window.T;
/* ---------- particle typography ---------- */
const CH=[
 {tab:'Today',t:'1.48bn',c:()=>[col['flap-ink']],h:'Every job in the terminal',p:'The 2027 report covers 1.48 billion formal jobs, about 48% of world employment.'},
 {tab:'Departing',t:'−128m',c:()=>[col['board-dep']],h:'128 million jobs leave',p:'That is 9% of the total. Clerical and customer-facing work takes much of it.'},
 {tab:'Arriving',t:'+217m',c:()=>[col['board-arr']],h:'217 million jobs arrive',p:'15% of the total. The biggest numbers are on farms, building sites and hospital wards.'},
 {tab:'AI',t:'19  18',c:()=>[col['board-arr'],col['board-dep']],h:'AI creates 19m and removes 18m',p:'AI moves more jobs than any other single trend and nets out close to zero.'},
 {tab:'Result',t:'+89m',c:()=>[col.signal],h:'89 million more jobs than today',p:'A 6% net gain. The hard part is that the people leaving are not automatically the people arriving.'}
];
const dc=$('#dots'),dx=dc.getContext('2d');
let DW=0,DH=0,ci=0,parts=[],draf=0,dotsOn=false,mx=-999,my=-999,cell=5;
const off=document.createElement('canvas'),ox=off.getContext('2d',{willReadFrequently:true});
function points(text){
  off.width=DW;off.height=DH;ox.clearRect(0,0,DW,DH);
  ox.font='900 100px Archivo, "Arial Black", sans-serif';
  const size=Math.min(100*DW*.92/ox.measureText(text).width,DH*.82);
  ox.font=`900 ${size}px Archivo, "Arial Black", sans-serif`;ox.textAlign='center';ox.textBaseline='middle';ox.fillStyle='#000';ox.fillText(text,DW/2,DH/2);
  const data=ox.getImageData(0,0,DW,DH).data,pts=[];
  for(let y=cell/2|0;y<DH;y+=cell)for(let x=cell/2|0;x<DW;x+=cell)if(data[(y*DW+x)*4+3]>128)pts.push([x,y]);
  return pts;
}
function setup(){
  const r=dc.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
  DW=Math.round(r.width);DH=Math.round(r.height);if(!DW||!DH)return;
  dc.width=DW*dpr;dc.height=DH*dpr;dx.setTransform(dpr,0,0,dpr,0,0);
  cell=DW<600?4:7;parts=[];form(true);
}
function form(snap){
  if(!DW)return;
  const pts=points(CH[ci].t),cs=CH[ci].c();
  while(parts.length<pts.length){const s=parts[(Math.random()*parts.length)|0];parts.push({x:s?s.x:Math.random()*DW,y:s?s.y:Math.random()*DH,tx:0,ty:0,a:0,ta:0,c:cs[0],e:.05+Math.random()*.09})}
  for(let i=pts.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;if(Math.random()<.35){const t=pts[i];pts[i]=pts[j];pts[j]=t}}
  parts.forEach((p,i)=>{const q=pts[i];
    if(q){p.tx=q[0];p.ty=q[1];p.ta=1;p.c=cs.length>1&&q[0]>DW/2?cs[1]:cs[0]}
    else{p.tx=Math.random()*DW;p.ty=Math.random()*DH;p.ta=.1}
    if(snap||calm){p.x=p.tx;p.y=p.ty;p.a=p.ta}});
  wake();
}
function paint(){
  draf=0;dx.clearRect(0,0,DW,DH);let moving=false;const s=cell<5?3:cell-2;
  for(const p of parts){
    let gx=p.tx,gy=p.ty;const ax=p.x-mx,ay=p.y-my,q=ax*ax+ay*ay;
    if(q<8100&&!calm){const d=Math.sqrt(q)||1,f=(90-d);gx=p.x+ax/d*f;gy=p.y+ay/d*f}
    p.x+=(gx-p.x)*p.e;p.y+=(gy-p.y)*p.e;p.a+=(p.ta-p.a)*.08;
    if(Math.abs(gx-p.x)>.25||Math.abs(gy-p.y)>.25||Math.abs(p.ta-p.a)>.01)moving=true;
    dx.globalAlpha=p.a;dx.fillStyle=p.c;dx.fillRect(p.x-s/2,p.y-s/2,s,s);
  }
  dx.globalAlpha=1;if(moving&&dotsOn)wake();
}
function wake(){if(!draf)draf=requestAnimationFrame(paint)}
function chapter(i,force){
  if(i===ci&&!force)return;ci=i;$('#dh').textContent=CH[i].h;$('#dp').textContent=CH[i].p;
  press($('#tabs'),$('#tabs').children[i]);form(false);
}
CH.forEach((c,i)=>{const b=el('button',{type:'button','aria-pressed':i===0},c.tab);b.onclick=()=>{const w=$('#pinwrap'),span=w.offsetHeight-$('.pin').offsetHeight;
  scrollTo({top:scrollY+w.getBoundingClientRect().top-$('header').offsetHeight+span*(i+.5)/CH.length,behavior:calm?'auto':'smooth'})};$('#tabs').append(b)});
$('#dh').textContent=CH[0].h;$('#dp').textContent=CH[0].p;
let dw=0,dh=0;new ResizeObserver(()=>{const r=dc.getBoundingClientRect();if(Math.abs(r.width-dw)>1||Math.abs(r.height-dh)>40){dw=r.width;dh=r.height;setup()}}).observe(dc);
if(document.fonts&&document.fonts.load)document.fonts.load('900 100px Archivo').then(()=>form(false),()=>{});
seen(dc,v=>{dotsOn=v;if(v)wake()});
dc.addEventListener('pointermove',e=>{const r=dc.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;wake()});
dc.addEventListener('pointerleave',()=>{mx=my=-999;wake()});
themed.push(()=>form(false));

addEventListener('scroll',()=>{const w=$('#pinwrap'),span=w.offsetHeight-$('.pin').offsetHeight,p=($('header').offsetHeight-w.getBoundingClientRect().top)/span;
  chapter(Math.max(0,Math.min(CH.length-1,Math.floor(p*CH.length))))},{passive:true});

/* five forces */
const F=[['Technological change','75m created, 52m displaced',23],['Demographics and labour supply','33m created, 11m displaced',22],['Geopolitics and geoeconomics','21m created, 5m displaced',16],['Climate and energy','11m created, 1m displaced',10],['Economy and markets','10m created, 11m displaced',-1]];
const on=F.map(()=>true);
F.forEach((f,i)=>{const b=el('button',{class:'force',type:'button','aria-pressed':'true'},`<span class="sw2"></span><span><b>${f[0]}</b><br><span class="muted">${f[1]}</span></span><span class="net ${f[2]>0?'a':'x'}">${sign(f[2])}m</span>`);
  b.onclick=()=>{on[i]=!on[i];b.setAttribute('aria-pressed',on[i]);$('#total').textContent=sign(19+F.reduce((s,f,j)=>s+(on[j]?f[2]:0),0))+'m'};
  $('#flist').append(b)});

/* ---------- log book ---------- */
const E=[
 [2016,'2015 to 2020',2,7.1,'The first report named the Fourth Industrial Revolution and warned of a net loss, mostly in office work.','15 economies · 13 million+ employees'],
 [2018,'2018 to 2022',133,75,'The mood turned hopeful. New roles would outnumber lost ones as work was shared again between people and machines.','20 economies · 15 million+ workers'],
 [2020,'2020 to 2025',97,85,'Written during COVID-19, with automation and recession arriving together.','26 economies · 15 industries'],
 [2023,'2023 to 2027',69,83,'The one recent edition expecting more jobs to go than arrive.','45 economies · 11.3 million workers'],
 [2025,'2025 to 2030',170,92,'Technology, the green transition and demographics pointed to a large net gain.','55 economies · 14 million+ workers'],
 [2027,'2027 to 2032',217,128,'AI\'s footprint nearly doubles since 2025, and the report now maps routes between jobs.','55 economies · 24 million+ workers']
];
$('#bars').innerHTML=['Created','Displaced','Net'].map(n=>`<div><span class="mono">${n}</span><span><i></i></span><b></b></div>`).join('');
function log(i){
  const e=E[i],net=Math.round((e[2]-e[3])*10)/10;press($('#years'),$('#years').children[i]);
  $('#lt').textContent=`The ${e[0]} report, looking at ${e[1]}`;$('#lx').textContent=e[4];$('#lm').textContent=e[5];
  [[e[2],'var(--arr)','+'+e[2]],[e[3],'var(--dep)','−'+e[3]],[net,net<0?'var(--dep)':'var(--ink)',sign(net)]].forEach((v,k)=>{const d=$('#bars').children[k],bar=d.querySelector('i');bar.style.width=Math.max(.5,Math.abs(v[0])/217*100)+'%';bar.style.background=v[1];d.querySelector('b').textContent=v[2]});
}
E.forEach((e,i)=>{const b=el('button',{type:'button','aria-pressed':'false'},e[0]);b.onclick=()=>log(i);$('#years').append(b)});log(5);

/* ---------- India ---------- */
const IN=[['Jobs expected to be created or displaced','28%','23%'],['Employers citing generative and agentic AI','82%','60%'],['AI literacy counted as a core skill','72%','53%'],['Flexibility and resilience counted as core','69%','46%'],['Growth in AI and machine learning roles','+60%','+38%'],['Change in data entry clerks','−35%','−25%'],['Change in administrative assistants','−25%','−22%'],['Employers expecting to grow headcount','45%','49%']];
$('#ind').innerHTML='<div class="irow mono"><span></span><span class="h">India</span><span class="h">World</span></div>'+IN.map(r=>`<div class="irow"><span>${r[0]}</span><b>${r[1]}</b><b>${r[2]}</b></div>`).join('');
})();
