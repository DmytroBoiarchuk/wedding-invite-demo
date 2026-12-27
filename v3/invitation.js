"use strict";
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
// A personal invitation carries the guest's display name through both answers.
const guest = ['guest','names','name'].map(k=>params.get(k)?.replace(/\s+/gu,' ').trim()).find(Boolean)?.slice(0,120).replace(/[!！]+$/u,'') || '';
const form = el('answer'), f = form.elements;
if (guest) {
  const kind=params.get('to');
  const plural=kind==='plural'||kind==='p'||/(?:\sи\s|[,&+])/iu.test(guest);
  const greeting=kind==='f'?'Дорогая ':kind==='m'?'Дорогой ':plural?'Дорогие ':'';
  const dear=el('dear'),frontName=el('forGuest');
  dear.textContent=greeting+guest+'!';
  const size=dear.textContent.length>52?'group':dear.textContent.length>25?'long':'short';
  dear.classList.add('personal',size);
  frontName.textContent=guest;
  frontName.classList.add('address',size);
  frontName.hidden=false;
  el('gate').setAttribute('aria-label',guest+'. Открыть приглашение');
}
const materials=[
  ['Для неё',3,4,'Пудровый, ванильный, голубой, оливковый, персиковый, сиреневый','Шёлк, атлас, шифон, органза, креп, кружево'],
  ['Для него',2,5,'Песочный, тёплый серый, оливковый, голубой, пыльно-розовый','Лён, смесовый лён, тонкая шерсть, хлопок, фактурное плетение']
];
materials.forEach(([name,cols,rows,...sets],j)=>{
  const block=document.createElement('div');
  block.className='group '+(j?'man':'woman');
  block.innerHTML='<h3>'+name+'</h3>';
  let pos=0;
  for(const [set,text] of sets.entries()){
    const row=document.createElement('div'); row.className='row';
    const samples=document.createElement('div'); samples.className='samples';
    for(const label of text.split(', ')){
      const item=document.createElement('span');
      item.title=label;
      item.style.setProperty('--x',(pos%cols)/(cols-1)*100+'%');
      item.style.setProperty('--y',Math.floor(pos/cols)/(rows-1)*100+'%');
      samples.append(item); pos++;
    }
    const caption=document.createElement('p');
    const sr=document.createElement('span'); sr.className="sr"; sr.textContent=set?'Ткани. ':'Цвета. ';
    caption.append(sr,text);row.append(samples,caption);block.append(row);
  }
  el('fabrics').append(block);
});

function toggle(id,show,field) {
  el(id).hidden=!show;
  field.required=show;
  field.disabled=!show;
}
function update(){
  const yes=f.attending.value==='yes';
  el('fields').hidden=!f.attending.value;
  el('attending').hidden=el('attending').disabled=!yes;
  toggle('ages',yes && Number(f.children.value)>0,f.ages);
  toggle('contact',yes && f.hotel.value==='Heritage Grand Perast',f.contact);
  const dayList=Array.from(f.day);
  dayList[0].required=yes && !dayList.some(x=>x.checked);
  dayList[0].setCustomValidity(dayList[0].required?'Пожалуйста, выберите хотя бы один день.':'');
}
function openForm(){
  el('summary').hidden=true;
  form.hidden=false;
}
form.addEventListener('input',update);
document.querySelectorAll('[data-choice]').forEach(a=>a.addEventListener('click',()=>{
  const option=Array.from(f.attending).find(x=>x.value===a.dataset.choice);
  openForm();
  option.checked=true;
  option.dispatchEvent(new Event('input',{bubbles:true}));
}));
update();
function makeMessage(){
  const data=new FormData(form);
  const yes=data.get('attending')==='yes';
  const lines=['Олеся и Андрис · 23 сентября 2027',...(guest?[guest]:[]),yes?'Да, с радостью!':'К сожалению, не получится прийти.'];
  const append=(key,label)=>{
    let value=data.getAll(key).join(', ').trim();
    if(value) lines.push(label+' — '+value);
  };
  if(yes) {
    append('day','Дни'); append('adults','Взрослых'); append('children','Детей'); append('ages','Возраст детей');
    append('hotel','Проживание'); append('dates','Даты'); append('contact','Связь для бронирования');
    append('flight','Прилёт'); append('diet','Питание'); append('music','Музыка'); append('song','Песня');
  }
  append('message','Пожелания или вопросы');
  return lines.join('\n');
}
form.addEventListener('submit',event=>{
  event.preventDefault();
  el('thanks').textContent=f.attending.value==='yes'?'До встречи в Перасте!':'Спасибо, что сообщили!';
  el('bodycopy').textContent=makeMessage();
  form.hidden=true;
  el('summary').hidden=false;
  el('summary').focus({preventScroll:true});
  el('summary').scrollIntoView({block:'center'});
});
el('edit').addEventListener('click',()=>{
  openForm();
  form.scrollIntoView({block:'start'});
  form.querySelector('input[name=attending]:checked')?.focus({preventScroll:true});
});

// A single native button owns the two printed leaves until they have unfolded.
const gate=el('gate'),story=el('story'),root=document.documentElement;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
if ('scrollRestoration' in history) history.scrollRestoration='manual';
story.inert=true;
let folding=false;
function finish(){
 if(!folding)return;
 folding=false;gate.hidden=true;gate.setAttribute('aria-expanded','true');
 root.classList.remove('sealed','opening');
 story.inert=false;
 el('home').focus({preventScroll:true});
 onScroll();
}
gate.addEventListener('click',()=>{
 if(folding)return;
 folding=true;
 if(reduced.matches){finish();return}
 root.classList.add('opening');
 const leaf=gate.querySelector('.right');
 const end=e=>{if(e.target===leaf&&e.animationName==='foldRight'){leaf.removeEventListener('animationend',end);finish()}};
 leaf.addEventListener('animationend',end);
 setTimeout(()=>{leaf.removeEventListener('animationend',end);finish()},1750);
});
el('close').addEventListener('click',()=>{
 history.replaceState(null,'',location.pathname+location.search);
 window.scrollTo({top:0,behavior:'instant'});
 story.inert=true;
 root.classList.add('sealed');
 gate.hidden=false;gate.setAttribute('aria-expanded','false');gate.focus({preventScroll:true});
});
const tabs=document.querySelector('.tabs'), rows=Array.from(el('fabrics').children);
function palette(i){
 rows.forEach((r,j)=>{r.hidden=i!==j});
 Array.from(tabs.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
}
tabs.hidden=false;
tabs.addEventListener('click',e=>{const b=e.target.closest('button');if(b)palette(Number(b.dataset.fabric))});
palette(0);
// Only update the timer and move the plane while their sections are visible.
const track=el('track'),jet=el('flying'),route=track.getTotalLength();
let requested=false;
function onScroll(){
 if(requested||story.inert)return;
 requested=true;requestAnimationFrame(()=>{
  requested=false;
  const r=track.getBoundingClientRect(),h=innerHeight;
  if(r.top>h+80||r.bottom< -80)return;
  let s=reduced.matches?1:Math.min(1,Math.max(0,(h*.94-r.top)/(h*.73)));
  const d=s*route,p=track.getPointAtLength(d),a=track.getPointAtLength(Math.max(0,d-.8)),b=track.getPointAtLength(Math.min(route,d+.8));
  jet.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+Math.atan2(b.y-a.y,b.x-a.x)*180/Math.PI+')');
 });
}
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);
const vows=Date.parse('2027-09-23T16:00:00+02:00'),counts=[...el('clock').querySelectorAll('b')];
function tick(){
 const sec=Math.max(0,Math.floor((vows-Date.now())/1000));
 [86400,3600,60,1].forEach((time,i)=>{const s=String(Math.floor(sec/time)%[1e6,24,60,60][i]).padStart(2,'0');if(counts[i].textContent!==s)counts[i].textContent=s});
}
let timer;
tick();
if('IntersectionObserver' in window){
 const clockView=new IntersectionObserver(([state])=>{clearInterval(timer);if(state.isIntersecting){tick();timer=setInterval(tick,1000)}});
 clockView.observe(el('clock'));
 const reveal=new IntersectionObserver(entries=>{
  for(const e of entries)if(e.isIntersecting){e.target.classList.add('seen');reveal.unobserve(e.target)}
 },{rootMargin:'0px 0px 30px 0px'});
 if(!reduced.matches)document.querySelectorAll('.appear,.calendar li').forEach(n=>{n.classList.add('wait');reveal.observe(n)});
}else timer=setInterval(tick,1000);
