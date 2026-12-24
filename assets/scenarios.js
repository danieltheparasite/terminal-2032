(function () {
"use strict";
const { $, $$, el, sv, calm, sign, press, seen, col, themed } = window.T;
/* ---------- four futures ---------- */
const FU={
 '11':['Supercharged progress','AI leaps ahead and many people are ready for it. Plenty of jobs disappear, new ones grow fast, and more people direct teams of AI agents. Safety nets and rules lag behind.','Over $1.3 trillion of AI investment between 2025 and 2030',125],
 '10':['Age of displacement','AI moves faster than people can adapt. Firms automate before retraining catches up. Unemployment spikes and societies pull apart.','Technology doing more than half of all work tasks',62],
 '01':['Co-pilot economy','AI arrives step by step and many people know how to use it. It mostly helps with tasks instead of replacing whole jobs. People still move around more.','More than 40% of skills changed by 2030',100],
 '00':['Stalled progress','AI improves slowly and the skills to use it are missing. Gains stay with a few, routine jobs still go, and inequality grows.','Uneven gains and firms sticking to old ways',75]
};
let ai=1,rd=1;
function fitName(){const n=$('#fname');n.style.fontSize='';const room=n.clientWidth,need=n.scrollWidth;if(need>room)n.style.fontSize=parseFloat(getComputedStyle(n).fontSize)*room/need*.98+'px'}
if(document.fonts)document.fonts.ready.then(fitName);
new ResizeObserver(()=>fitName()).observe($('.stage'));
function future(){
  const f=FU[''+ai+rd];
  $('#fname').textContent=f[0];$('#fname').style.fontStretch=f[3]+'%';$('#fdesc').textContent=f[1];$('#fsig').textContent=f[2];
  $('#faxes').textContent=`${ai?'Exponential':'Incremental'} AI · ${rd?'Widespread':'Limited'} readiness`;
  fitName();
  const at=(rd?0:2)+ai;$$('#quad i').forEach((q,i)=>q.classList.toggle('on',i===at));
  if(!radarOn||calm)radar(performance.now());
}
const rc=$('#radar'),rx=rc.getContext('2d');let RW=0,RH=0,radarOn=false,raf4=0,last=0;
const fl=Array.from({length:70},(_,i)=>({k:Math.random(),y:(i+.5)/70,s:.7+Math.random()*.6,r:Math.random()}));
new ResizeObserver(()=>{const r=rc.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);RW=r.width;RH=r.height;rc.width=RW*d;rc.height=RH*d;rx.setTransform(d,0,0,d,0,0);radar(performance.now())}).observe(rc);
function radar(now){
  cancelAnimationFrame(raf4);raf4=0;const dt=Math.min(50,now-last||16);last=now;
  rx.clearRect(0,0,RW,RH);
  const speed=ai?.00016:.00006;
  for(const q of fl){
    if(radarOn&&!calm)q.k=(q.k+speed*dt*q.s*(ai?.3+q.k*2:1))%1;
    const lost=!rd&&q.r<.5;
    const yAt=k=>q.y*RH*.8+RH*.08-Math.sin(k*Math.PI)*RH*.07+(lost&&k>.45?Math.pow((k-.45)*1.8,2)*RH*.7:0);
    const tail=ai?.2:.09;
    rx.beginPath();for(let j=0;j<=10;j++){const k=Math.max(0,q.k-tail*(1-j/10));j?rx.lineTo(k*RW,yAt(k)):rx.moveTo(k*RW,yAt(k))}
    rx.strokeStyle=lost&&q.k>.45?col['board-dep']:rd?col['board-arr']:col['flap-ink'];rx.globalAlpha=.4;rx.lineWidth=1.5;rx.stroke();
    rx.globalAlpha=.9;rx.fillStyle=rx.strokeStyle;rx.fillRect(q.k*RW-2,yAt(q.k)-2,4,4);
  }
  rx.globalAlpha=1;
  if(radarOn&&!calm)raf4=requestAnimationFrame(radar);
}
function bindSwitch(id,fn){const s=$(id),bs=[...s.querySelectorAll('button')];bs.forEach((b,i)=>b.onclick=()=>{press(s,b);s.classList.toggle('r',i===1);fn(i);future()})}
bindSwitch('#s1',i=>ai=i);bindSwitch('#s2',i=>rd=i);
seen(rc,v=>{radarOn=v;if(v){last=0;radar(performance.now())}});
future();
})();
