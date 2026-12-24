'use strict';
// Each question is [left numerator, left denominator, right numerator, right denominator].
const missions = [
  {name:'Launch Pad',sub:'Same-size pieces',lesson:'The pieces are already the same size. How many are shaded altogether?',shape:'pie',qs:[[1,4,2,4],[1,6,3,6],[2,5,1,5],[2,8,3,8],[2,3,1,3]]},
  {name:'Moon Workshop',sub:'Different-size pieces',lesson:'Split the bars into equal-size pieces before you add.',shape:'bar',qs:[[1,2,1,4],[1,3,1,6],[1,2,1,3],[2,3,1,4],[3,4,1,8]]},
  {name:'Star Run',sub:'Mixed challenges',lesson:'Check the piece sizes. Some sums are more than one whole!',shape:'mix',qs:[[1,8,3,8],[1,3,1,4],[3,5,4,5],[3,4,2,3],[5,6,3,4]]}
];
const el = id => document.getElementById(id);
function setChildren(parent, children) {
  while(parent.firstChild)parent.removeChild(parent.firstChild);
  if(children)children.forEach(child=>parent.appendChild(child));
}
const gcd = (a,b) => b ? gcd(b,a%b) : Math.abs(a);
const fraction = (n,d) => `<span class="fraction" aria-label="${n} over ${d}"><i aria-hidden="true">${n}</i><i aria-hidden="true">${d}</i></span>`;
const words = [null,'whole','half','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'];
const unit = (d,n) => `${words[d] || `${d}th`}${n === 1 ? '' : (d === 2 ? 'ves' : 's')}`.replace('halfves','halves');
let mission=0, index=0, earned=0, done=false, solved=false, split=false;
const question = () => {
  const m = missions[mission], [a,b,c,d] = m.qs[index];
  const den=b*d/gcd(b,d), left=a*(den/b), right=c*(den/d);
  return {m,a,b,c,d,den,left,right,sum:left+right,shape:m.shape==='mix' ? (index%2 ? 'bar' : 'pie') : m.shape};
};
function diagram(d, fills, shape, mode='active') {
  const pie = shape === 'pie';
  const p = i => {const t=(i/d-.25)*Math.PI*2; return `${(58+53*Math.cos(t)).toFixed(4)} ${(58+53*Math.sin(t)).toFixed(4)}`;};
  const each = (i) => {
    const hue = fills[i] || 'empty';
    const cls = `piece ${hue} ${mode==='divide'?'divide':hue==='empty'?'':mode}`;
    const delay = `style="animation-delay:${i*23}ms"`;
    if (!pie) return `<rect class="${cls}" ${delay} x="${5+i*106/d}" y="34" width="${106/d}" height="48"/>`;
    if(d===1) return `<circle class="${cls}" ${delay} cx="58" cy="58" r="53"/>`;
    return `<path class="${cls}" ${delay} d="M 58 58 L ${p(i)} A 53 53 0 ${d<2?1:0} 1 ${p(i+1)} Z"/>`;
  };
  return `<svg class="diagram" viewBox="0 0 116 116" aria-hidden="true">${Array.from({length:d},(_,i)=>each(i)).join('')}</svg>`;
}
function models(q, mode='active') {
  const a=split?q.left:q.a, b=split?q.den:q.b, c=split?q.right:q.c, d=split?q.den:q.d;
  const specimen = (n,den,color,label) => `<div class="specimen"><span class="tag">${label}</span>${diagram(den,Array(n).fill(color),q.shape,mode)}${fraction(n,den)}</div>`;
  el('models').innerHTML = `${specimen(a,b,'a','FIRST FRACTION')}<span class="operator" aria-label="plus">+</span>${specimen(c,d,'b','SECOND FRACTION')}`;
}
function map() {
  el('map').innerHTML = missions.map((m,i)=>{
    const complete = i<mission || (i===mission && done), current = i===mission && !done;
    return `<li class="${complete?'done':''}" ${current?'aria-current="step"':''}><span class="node" aria-hidden="true">${complete?'✓':`0${i+1}`}</span><span><strong>${m.name}</strong><small>${m.sub}</small></span><span class="map-state">${complete?'Done':current?'Now':'Ahead'}</span></li>`;
  }).join('');
}
function track() {
  el('track').innerHTML=Array.from({length:5},(_,i)=>`<span class="${i<index || (i===index&&solved)?'complete':i===index?'current':''}"></span>`).join('');
}
function answers(q) {
  const {a,b,c,d,den,sum}=q, [n,e]=[sum,den];
  const all=[[n,e]], valid=(x,y)=>x>0 && y>0 && !all.some(([r,s])=>r*y===s*x);
  for(const [x,y] of [[a+c,b+d],[a+c,den],[n-1,e],[n+1,e],[n,e+1],[n+2,e]]) {
    if(valid(x,y))all.push([x,y]);
    if(all.length===4)break;
  }
  const target=(index*3+mission*2+1)%4;
  all.splice(target,0,all.shift());
  return all;
}
function feedback(text, type='') { el('feedback').className=`feedback ${type}`; el('feedback').textContent=text; }
function render(focus=false) {
  const q=question();
  solved=false; split=false; done=false;
  el('game').dataset.theme=mission;
  el('mission').textContent=`MISSION 0${mission+1}`;
  el('count').textContent=`PUZZLE ${index+1} OF 5`;
  el('title').textContent=q.m.name;
  el('instruction').textContent=q.m.lesson;
  el('round').hidden=false; el('end').hidden=true; el('result').hidden=true;
  el('next').hidden=true; el('hint').hidden=false; el('hint').querySelector('span').textContent='Show a hint';
  el('split').hidden=q.b===q.d; el('split').disabled=false; el('split').textContent='Split into equal pieces';
  el('note').textContent=q.b===q.d?'Both models show a whole cut into the same number of pieces.':'';
  setChildren(el('sparks')); feedback(''); map(); track(); models(q);
  setChildren(el('choices'),answers(q).map(([n,d])=>{
    const button=document.createElement('button');button.type='button';button.className='choice';
    button.innerHTML=fraction(n,d);button.setAttribute('aria-label',`${n} over ${d}`);
    button.addEventListener('click',()=>pick(button,n,d));return button;
  }));
  const r=el('round');r.classList.remove('new-round'); r.getBoundingClientRect();r.classList.add('new-round');
  if(focus)el('title').focus({preventScroll:true});
}
function splitModels() {
  const q=question(); if(q.b===q.d||split)return;
  split=true;models(q,'divide');el('split').textContent='Pieces match';el('split').disabled=true;
  el('note').textContent=`${q.a}/${q.b} = ${q.left}/${q.den} and ${q.c}/${q.d} = ${q.right}/${q.den}. Both now show ${unit(q.den,2)}.`;
}
function clue() {
  const q=question();
  if(q.b!==q.d&&!split){feedback('Try “Split into equal pieces.” The shaded amount stays the same when a piece is cut into smaller parts.','retry');return;}
  feedback(`Count ${q.left} shaded ${unit(q.den,q.left)} in the first model and ${q.right} in the second. Add the shaded pieces. The bottom number stays ${q.den}.`,'retry');
}
function sparks(origin) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const box=el('game').getBoundingClientRect(), r=origin ? origin.getBoundingClientRect() : null;
  const x=r?`${r.left+r.width/2-box.left}px`:'50%', y=r?`${r.top+r.height/2-box.top}px`:'49%';
  const colors=['#7352d0','#d84970','#188167','#a35a12','#34347d'];
  setChildren(el('sparks'),Array.from({length:27},(_,i)=>{
    const s=document.createElement('span');s.className='spark';s.textContent=i%3===0?'◆':'★';
    const angle=i*2.399963, distance=44+(i*21)%218;
    s.style.cssText=`--x:${x};--y:${y};--c:${colors[i%5]};--s:${10+i%14}px;--dx:${Math.cos(angle)*distance}px;--dy:${Math.sin(angle)*distance-40}px;--spin:${i*43-320}deg;--delay:${i%5*27}ms`;
    s.addEventListener('animationend',()=>s.remove(),{once:true});return s;
  }));
}
function pick(button,n,d) {
  if(solved||button.getAttribute('aria-disabled')==='true')return;
  const q=question();
  if(n*q.den!==q.sum*d){
    button.classList.add('wrong');button.setAttribute('aria-disabled','true');button.setAttribute('aria-label',`${n} over ${d}, not the sum`);
    if(q.b!==q.d&&!split){splitModels();feedback(`Not quite. The models now show ${unit(q.den,2)}. Count the shaded pieces in both; keep ${q.den} on the bottom.`,'retry');}
    else clue();
    return;
  }
  solved=true;earned++;el('stars').textContent=earned;
  if(!split && q.b!==q.d)splitModels();
  button.classList.add('correct');button.setAttribute('aria-label',`${n} over ${d}, correct`);button.setAttribute('aria-disabled','true');
  Array.prototype.forEach.call(el('choices').querySelectorAll('button'),b=>{if(b!==button)b.disabled=true;});
  el('hint').hidden=true;
  const g=gcd(q.sum,q.den), extra=q.sum%q.den;
  const relation=q.sum===q.den ? ' That makes one whole.' : q.sum>q.den ? ` That makes one whole plus ${extra}/${q.den}.` : g>1 ? ` That is also ${q.sum/g}/${q.den/g}.` : '';
  feedback(`You got it! ${q.left} + ${q.right} = ${q.sum} shaded ${unit(q.den,q.sum)}.${relation}`,'good');
  const fills=[...Array(q.left).fill('a'),...Array(q.right).fill('b')];
  el('result').innerHTML=`<div class="outcomes">${diagram(q.den,fills.slice(0,q.den),q.shape)}${q.sum>q.den?diagram(q.den,fills.slice(q.den),q.shape):''}</div><strong>Combined model: ${q.sum}/${q.den}${q.sum>q.den?' across two models':''}</strong>`;
  el('result').hidden=false;
  el('next').innerHTML=`${index===4?'Finish mission':'Next puzzle'} <span aria-hidden="true">→</span>`;el('next').hidden=false;
  track();sparks(button);
}
function finish() {
  done=true;map();el('round').hidden=true;el('end').hidden=false;
  const final=mission===2;
  el('endTitle').textContent=final?'Orbit complete!':'Mission complete!';
  el('endCopy').textContent=final?'You collected all 15 stars. You can add same-size pieces, split different-size pieces to make them match, and spot sums bigger than a whole.':`You earned five stars in ${missions[mission].name}. Next up: ${missions[mission+1].name}!`;
  el('again').textContent=final?'Play again':'Start next mission';el('endTitle').focus({preventScroll:true});sparks();
}
el('split').addEventListener('click',()=>{
  splitModels();
  const choice=el('choices').querySelector('button:not([aria-disabled=true])');
  if(choice)choice.focus({preventScroll:true});
});
el('hint').addEventListener('click',clue);
el('next').addEventListener('click',()=>{if(!solved)return;if(index===4)finish();else{index++;render(true);}});
el('again').addEventListener('click',()=>{if(!done)return;if(mission===2){mission=0;earned=0;el('stars').textContent='0';}else mission++;index=0;render(true);});
render();
// Until initialization succeeds, the HTML keeps its fallback visible.
el('startupHelp').hidden=true;
el('playArea').hidden=false;
