(function () {
"use strict";
const { $, $$, el, sv, calm, sign, press, seen, col, themed } = window.T;
const have = new Set();

/* ---------- baggage ---------- */
const K=[['AI literacy',53],['AI, automation and data application',52],['Agility, flexibility and resilience',46],['Analytical and systems thinking',45],['Creative thinking',42],['Leadership and social influence',39],['Curiosity and lifelong learning',39],['Collaboration',39],['Technological literacy',33],['Customer service',31]];
function packed(){
  $('#packed').textContent=`${have.size} of 10 packed`;
  const miss=['AI literacy','Analytical and systems thinking','Creative thinking','Curiosity and lifelong learning'].filter(k=>!have.has(k));
  $('#packhint').textContent=miss.length?`Still missing: ${miss.join(', ').toLowerCase().replace('ai ','AI ')}.`:'You have the four that matter most for where jobs are heading.';
}
K.forEach(([n,v])=>{const t=(v-31)/22,li=el('li'),b=el('button',{type:'button','aria-pressed':'false'},`<span class="nm" style="font-variation-settings:'wght' ${Math.round(250+650*t)},'wdth' ${Math.round(68+54*t)};font-weight:${Math.round(250+650*t)}">${n}</span><span class="pc">${v}%</span><span class="tg mono">Pack +</span>`);
  b.onclick=()=>{have.has(n)?have.delete(n):have.add(n);b.setAttribute('aria-pressed',have.has(n));b.querySelector('.tg').textContent=have.has(n)?'Packed ✓':'Pack +';packed()};li.append(b);$('#bags').append(li)});

packed();

/* ---------- training ---------- */
const T={2025:[41,29,19,11],2027:[36,31,19,14]};
const TL=['need no significant training','can upskill and stay in their role','can retrain and move to another role','need training and are unlikely to get it'];
const SW=['c0','c1','c2','c3'];let yr=2027,cats=[];
const h=$('#hundred');for(let i=0;i<100;i++)h.append(el('i'));
function training(){
  cats=T[yr].flatMap((n,c)=>Array(n).fill(c));
  [...h.children].forEach((p,i)=>p.className=SW[cats[i]]);h.classList.remove('focus');$('#drawn').textContent='';
  const g=$('#groups');g.innerHTML='';
  T[yr].forEach((n,c)=>{const b=el('button',{type:'button'},`<b>${n}</b><span>${TL[c]}</span><i class="${SW[c]}"></i>`);
    const on=()=>{h.classList.add('focus');[...h.children].forEach((p,i)=>p.classList.toggle('lit',cats[i]===c))},offf=()=>h.classList.remove('focus');
    b.onpointerenter=on;b.onfocus=on;b.onclick=on;b.onpointerleave=offf;b.onblur=offf;g.append(b)});
}
$('#ed').onclick=e=>{const b=e.target.closest('button');if(!b)return;press($('#ed'),b);yr=+b.dataset.e;training()};
let drawT=0;
$('#draw').onclick=()=>{
  clearTimeout(drawT);h.classList.remove('focus');let n=calm?1:16;
  (function step(){const i=(Math.random()*100)|0;[...h.children].forEach((p,j)=>p.classList.toggle('you',i===j));
    if(--n>0)drawT=setTimeout(step,45+(16-n)*9);else $('#drawn').innerHTML=`Seat ${i+1}: one of the <b>${T[yr][cats[i]]}</b> who ${TL[cats[i]]}.`})();
};
training();

/* simple bar lists */
function spark(id, rows, fmt) { const max = Math.max(...rows.map(r => r[1])); $(id).innerHTML = rows.map(r => `<div><span>${r[0]}</span><span><i style="width:${r[1] / max * 100}%"></i></span><b>${fmt(r[1])}</b></div>`).join(""); }
spark("#hours", [["AI literacy, beginner", 7], ["AI literacy, advanced", 20], ["AI automation, beginner", 136]], v => v + "h");
spark("#roi", [["Under 1 month", 3], ["1 to 3 months", 11], ["3 to 6 months", 19], ["6 to 12 months", 34], ["Over a year", 20], ["Hard to assess", 13]], v => v + "%");
spark("#plan", [["Redesign jobs", 59], ["Move staff to growing roles", 50], ["Hire more", 25], ["Cut workforce", 17]], v => v + "%");
})();
