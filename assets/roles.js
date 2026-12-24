(function () {
"use strict";
const { $, $$, el, sv, calm, sign, press, seen, col, themed } = window.T;
const LABEL = {"Security management specialist": "SECURITY MANAGERS", "Process automation specialist": "PROCESS AUTOMATION", "AI and machine learning specialist": "AI + ML SPECIALISTS", "Internet of Things specialist": "IOT SPECIALISTS", "Data warehousing specialist": "DATA WAREHOUSING", "Information security analyst": "INFOSEC ANALYSTS", "Mathematician, actuary or statistician": "ACTUARIES + MATHS", "Nurse": "NURSES", "Full stack engineer": "FULL STACK ENGINEERS", "Big data specialist": "BIG DATA SPECIALISTS", "Broadcasting technician": "BROADCAST TECHS", "Data analyst or scientist": "DATA ANALYSTS", "Environmental engineer": "ENVIRONMENTAL ENG", "Solar energy engineer or installer": "SOLAR ENGINEERS", "Autonomous and electric vehicle specialist": "EV SPECIALISTS", "Farm worker": "FARM WORKERS", "Construction trades worker": "CONSTRUCTION TRADES", "Gardener or nursery worker": "GARDENERS", "Food and beverage server": "FOOD SERVICE", "Social work or counselling professional": "SOCIAL WORKERS", "Health technologist or technician": "HEALTH TECHS", "Personal care worker": "PERSONAL CARE", "Food processing worker": "FOOD PROCESSING", "Fishing and hunting worker": "FISHING WORKERS", "Primary school or early childhood teacher": "PRIMARY TEACHERS", "Postal worker": "POSTAL WORKERS", "Data entry clerk": "DATA ENTRY CLERKS", "Stock-keeping clerk": "STOCK CLERKS", "Web developer": "WEB DEVELOPERS", "Software tester": "SOFTWARE TESTERS", "Cashier": "CASHIERS", "Telemarketer": "TELEMARKETERS", "Administrative assistant": "ADMIN ASSISTANTS", "Accounting, bookkeeping or payroll clerk": "ACCOUNTING CLERKS", "Bank teller": "BANK TELLERS", "Legal secretary": "LEGAL SECRETARIES", "Customer service worker": "CUSTOMER SERVICE", "Executive assistant": "EXEC ASSISTANTS", "Handicraft worker": "HANDICRAFT WORKERS", "Door-to-door seller or street vendor": "STREET VENDORS", "Electric or autonomous vehicle specialist": "EV SPECIALISTS"};
const J = window.JOBS;
const R = J.report.map(j => ({ n: j.name, b: LABEL[j.name] || j.name.toUpperCase().slice(0, 20), p: j.pct, m: j.mil, d: j.dir === "a" ? "g" : "d" }));
const by = n => R.find(r => r.n === n);
const tag = r => r.d === "g" ? "Arriving" : "Departing";
const chg = r => r.p != null ? sign(r.p) + "%" : r.m != null ? sign(r.m) + "m jobs" : "No figure";
/* ---------- split-flap board ---------- */
const pages=[
 ['Nurse','Postal worker','Security management specialist','Data entry clerk','AI and machine learning specialist','Web developer'],
 ['Process automation specialist','Stock-keeping clerk','Information security analyst','Cashier','Full stack engineer','Software tester'],
 ['Internet of Things specialist','Telemarketer','Big data specialist','Cashier','Data analyst or scientist','Postal worker']
];
const ALPHA='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+−%';
const COLS=[['nm',20],['ch4',4],['st',9]];
const rows=[];
for(let i=0;i<6;i++){
  const b=el('button',{class:'frow',type:'button'}),cells=[];
  COLS.forEach(([cls,n])=>{const g=el('span',{class:'grp '+cls,'aria-hidden':'true'});for(let k=0;k<n;k++){const f=el('i',{class:'f'},'<b> </b>');g.append(f);cells.push({b:f.firstChild,now:' ',to:' ',n:0})}b.append(g)});
  b.onclick=()=>choose(by(b.dataset.job),true);
  $('#flaps').append(b);rows.push({b,cells});
}
function sizeFlaps(){
  const w=$('#flaps').clientWidth,narrow=innerWidth<=760,n=narrow?24:33,gaps=narrow?22:30,spaces=narrow?1:2;
  const cw=Math.max(9,Math.min(26,Math.floor(((w-gaps*2)/(n+spaces))*10)/10));
  $('#flaps').style.setProperty('--cw',cw+'px');
}
new ResizeObserver(sizeFlaps).observe($('#flaps'));
let flipTimer=0;
function tick(){
  let busy=false;
  rows.forEach(r=>r.cells.forEach(c=>{if(c.n>0){c.n--;busy=true;c.now=c.n?ALPHA[(Math.random()*ALPHA.length)|0]:c.to;c.b.textContent=c.now;
    if(c.b.animate)c.b.animate([{transform:'rotateX(-85deg)',opacity:.4},{transform:'none',opacity:1}],{duration:60})}}));
  if(!busy){clearInterval(flipTimer);flipTimer=0}
}
let page=0;
function show(p){
  page=p;
  pages[p].forEach((name,i)=>{
    const r=by(name),row=rows[i];row.b.dataset.job=name;row.b.className='frow '+(r.d==='g'?'up':'dn');
    row.b.setAttribute('aria-label',`${r.n}, ${chg(r)}, ${tag(r)}. Open in role explorer`);
    const text=r.b.padEnd(20).slice(0,20)+chg(r).padStart(4).slice(-4)+tag(r).toUpperCase().padEnd(9);
    row.cells.forEach((c,k)=>{const ch=text[k];if(ch===c.to)return;c.to=ch;
      if(calm){c.now=ch;c.b.textContent=ch}else c.n=ch===' '?2:2+((k%20)*.28|0)+(i>>1)+((Math.random()*3)|0)});
  });
  if(!calm&&!flipTimer)flipTimer=setInterval(tick,55);
}
show(0);
let held=calm,boardOn=true,over=false;
$('#flaps').addEventListener('pointerenter',()=>over=true);$('#flaps').addEventListener('pointerleave',()=>over=false);
$('#flaps').addEventListener('focusin',()=>over=true);$('#flaps').addEventListener('focusout',()=>over=false);
seen($('#flaps'),v=>boardOn=v);
setInterval(()=>{if(!held&&!over&&boardOn&&!document.hidden)show((page+1)%pages.length)},5200);
if(calm)$('#hold').textContent='Next flights';
$('#hold').onclick=()=>{if(calm){show((page+1)%pages.length);return}held=!held;$('#hold').setAttribute('aria-pressed',held);$('#hold').textContent=held?'Resume board':'Pause board'};

/* ---------- ticker ---------- */
const strip=(d)=>R.filter(r=>r.d===d&&(r.p!=null||r.m!=null)).map(r=>`<span>${r.b.replace(' + ',' & ').toLowerCase()}<em>${chg(r)}</em></span>`).join('');
$('#tk1').innerHTML=strip('g').repeat(2);$('#tk2').innerHTML=strip('d').repeat(4);
let tx=0,lastY=scrollY,vel=0,tkOn=false,traf=0;
function roll(){
  traf=0;if(!tkOn||calm)return;
  const dy=scrollY-lastY;lastY=scrollY;vel+=(Math.abs(dy)-vel)*.08;tx+=.7+Math.min(vel,60)*.25;
  const a=$('#tk1'),b=$('#tk2'),wa=a.scrollWidth/2,wb=b.scrollWidth/4;
  a.style.transform=`translate3d(${-(tx%wa)}px,0,0)`;b.style.transform=`translate3d(${(tx%wb)-wb}px,0,0)`;
  traf=requestAnimationFrame(roll);
}
seen($('.ticker'),v=>{tkOn=v;lastY=scrollY;if(v&&!traf)traf=requestAnimationFrame(roll)});

let cur = R[0];
R.forEach((r, i) => {});
[["Growing", "g"], ["Shrinking", "d"]].forEach(([l, d]) => { const g = el("optgroup", { label: l }); R.forEach((r, i) => { if (r.d === d) g.append(el("option", { value: i }, r.n)); }); $("#sel").append(g); });
function choose(r, go) {
  if (!r) return; cur = r; $("#sel").value = R.indexOf(r); $("#year").value = 2032; cabin(); routes();
  if (go) $("#explore .pick").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
}
$("#sel").onchange = e => choose(R[+e.target.value], false);

/* cabin seat map */
const plane=$('#plane'),seatsEl=[];
plane.append(sv('path',{d:'M14 14 H560 C610 14 636 62 636 93 C636 124 610 172 560 172 H14 C6 172 2 166 2 158 V28 C2 20 6 14 14 14 Z',fill:'none',stroke:'var(--ink)','stroke-width':2}));
for(let i=0;i<150;i++){const c=(i/6)|0,row=i%6;const s=sv('rect',{x:16+c*22.6,y:26+row*21+(row>2?12:0),width:16,height:17,rx:3,'stroke-width':1.5});plane.append(s);seatsEl.push(s)}
function cabin(){
  const r=cur,t=(+$('#year').value-2027)/5;
  const rated=r.p!=null||r.d==='n';
  let keep=100,goneN=0,add=0;
  if(r.d==='n'){goneN=Math.round(9*t);add=Math.round(15*t);keep=100-goneN}
  else if(r.p>0)add=Math.round(r.p*t);
  else if(r.p<0){goneN=Math.round(-r.p*t);keep=100-goneN}
  seatsEl.forEach((s,i)=>s.setAttribute('class',i<keep?'k':i<100?'g':i<100+add?'n':'e'));
  const total=keep+add, yr=Math.round(+$('#year').value);
  $('#seats').textContent=rated?total:'—';
  $('#seats').className=!rated?'':total>100?'a':total<100?'x':'';
  $('#seattext').textContent=!rated?'The report gives no percentage for this job, so the seats stay as they are.':r.d==='n'?`seats in ${yr} for every 100 jobs today, all jobs combined`:`seats in ${yr} for every 100 today`;
  $('#year').disabled=$('#play').disabled=!rated;
  $('#yl').textContent=yr;
}
$('#year').oninput=()=>{stopFly();cabin()};
let flyId=0;
function stopFly(){cancelAnimationFrame(flyId);flyId=0}
$('#play').onclick=()=>{stopFly();const y=$('#year');if(calm){y.value=2032;cabin();return}const t0=performance.now();
  (function f(now){const k=Math.min(1,Math.max(0,(now-t0)/2800));y.value=2027+5*k;cabin();if(k<1)flyId=requestAnimationFrame(f)})(t0)};

/* connections */
const ROUTES={
 'Cashier':{to:[['Bank teller','Closest match, shrinking','d']],t:'No growing role is closely related, and none is expected to appear by 2032. Moving means retraining for something new.'},
 'Postal worker':{to:[['Three related roles','Also shrinking','d'],['Delivery driver','Growing, distant match','g']],t:'The one growing option is a distant match, so expect real reskilling.'},
 'Administrative assistant':{to:[['Executive assistant','Closest match, shrinking','d']],t:'The obvious next step is shrinking too. Look further afield.'},
 'Web developer':{to:[['Full stack engineer','Direct · +32%','g'],['Fintech engineer','Direct · growing','g']],t:'Close moves exist and grow 18% on average. There will be fewer of them by 2032, so earlier is easier.'},
 'Software tester':{to:[['Full stack engineer','Direct · +32%','g'],['Fintech engineer','Direct · growing','g']],t:'Close moves exist and grow 18% on average. There will be fewer of them by 2032, so earlier is easier.'},
 'Executive assistant':{to:[1,2,3,4,5,6].map(i=>['Close pathway '+i,'Opens by 2032','g']),t:'Today there is no close route into a growing job. By 2032, changing skills open six. The report text does not name them.'},
 'Full stack engineer':{incoming:true,to:[['Web developer','Moving in','g'],['Software tester','Moving in','g']],t:'People from these shrinking roles are a close match for yours.'}
};
let planes=[],rraf=0,routesOn=false;
function wrapText(s,max){const out=[''];s.split(' ').forEach(w=>{const l=out[out.length-1];if(l&&(l+' '+w).length>max)out.push(w);else out[out.length-1]=(l+' '+w).trim()});return out}
function routes(){
  const r=cur,g=$('#routes');g.innerHTML='';planes=[];
  let data=ROUTES[r.n];
  if(!data){
    if(r.d==='d')data={to:[['A growing job','Usually a new job family','g']],t:'The report text names no route for this role. Across shrinking jobs, 6 in 10 moves to growing ones change job family, and 96% need upskilling.'};
    else if(r.d==='g')data={to:[['Stay on board','Demand is rising','g']],t:'No move needed on these numbers. Your job will still change: 40% of core skills are expected to shift by 2032.'};
    else data={to:[['Growing jobs','89m net new overall','g'],['Shrinking jobs','9% displaced','d']],t:'Your job is not on either list, so the best guide is your tasks. Routine clerical tasks point down. Care, hands-on and data work point up.'};
  }
  const n=data.to.length,gap=n>3?46:84,H=Math.max(170,(n-1)*gap+110),mid=H/2-14,y0=mid-(n-1)*gap/2;
  g.setAttribute('viewBox',`0 0 420 ${H}`);
  data.to.forEach((d,i)=>{
    const y=y0+i*gap,c=d[2]==='g'?'var(--arr)':'var(--dep)';
    const path=sv('path',{d:`M 40 ${mid} C 140 ${mid}, 100 ${y}, 200 ${y}`,fill:'none',stroke:c,'stroke-width':2.5,'stroke-dasharray':d[2]==='g'?'none':'5 6'});
    g.append(path,sv('rect',{x:196,y:y-6,width:12,height:12,fill:c}),sv('text',{x:218,y:y-1},d[0]),sv('text',{x:218,y:y+16,class:'s'},d[1]));
    if(d[2]==='g'){const p=sv('path',{d:'M7 0L-5 -6L-2 0L-5 6Z',fill:'var(--ink)'});g.append(p);planes.push({p,path,o:i/n,rev:!!data.incoming})}
  });
  g.append(sv('rect',{x:26,y:mid-14,width:28,height:28,fill:'var(--signal)'}));
  wrapText(r.n,15).slice(0,3).forEach((l,i)=>g.append(sv('text',{x:26,y:mid+38+i*20},l)));
  g.append(sv('text',{x:26,y:mid-26,class:'s'},data.incoming?'To':'From'));
  $('#routenote').textContent=data.t;
  fly(performance.now());
}
function fly(now){
  cancelAnimationFrame(rraf);rraf=0;
  planes.forEach(q=>{const L=q.path.getTotalLength();let k=calm?.55:(now/2600+q.o)%1;if(q.rev)k=1-k;
    const a=q.path.getPointAtLength(k*L),b=q.path.getPointAtLength(Math.min(L,Math.max(0,k*L+(q.rev?-2:2))));
    q.p.setAttribute('transform',`translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI})`)});
  if(routesOn&&!calm&&planes.length)rraf=requestAnimationFrame(fly);
}
seen($('#routes'),v=>{routesOn=v;if(v)fly(performance.now())});

/* the four lists */
function list(id, items, val, fmt, cls) {
  const max = Math.max(...items.map(r => Math.abs(val(r))));
  $(id).innerHTML = items.map(r => `<div class="rbar ${cls}"><div><span>${r.n}</span><i style="width:${Math.abs(val(r)) / max * 100}%"></i></div><b>${fmt(val(r))}</b></div>`).join("");
}
const has = k => R.filter(r => r[k] != null);
list("#upP", has("p").filter(r => r.p > 0).sort((a, b) => b.p - a.p), r => r.p, v => sign(v) + "%", "up");
list("#dnP", has("p").filter(r => r.p < 0).sort((a, b) => a.p - b.p), r => r.p, v => sign(v) + "%", "dn");
list("#upM", has("m").filter(r => r.m > 0).sort((a, b) => b.m - a.m), r => r.m, v => sign(v) + "m", "up");
list("#dnM", has("m").filter(r => r.m < 0).sort((a, b) => a.m - b.m), r => r.m, v => sign(v) + "m", "dn");
choose(by("Cashier"), false);
})();
