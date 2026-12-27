'use strict';
(function(){
 const doc=document,root=doc.documentElement,gate=doc.getElementById('open'),page=doc.getElementById('invitation');
 const cover=gate.querySelector('.outer'),closed=gate.querySelector('.closed'),front=page.querySelector('.front');
 const home=doc.getElementById('home'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let busy=false,zoom='',prepared=false,raf=0;
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 // Measure the first spread behind the closed, opaque cover. It stays
 // inert, invisible and outside the tab sequence until the user opens it.
 function measure(){
   raf=0;
   if(busy||!root.classList.contains('shut'))return;
   const dest=front.getBoundingClientRect(),src=closed.getBoundingClientRect();
   const ratio=dest.width/src.width;
   const x=dest.left+dest.width*.5-src.left-src.width*.5;
   const y=dest.bottom-src.top-src.height*(1+ratio)*.5;
   zoom='translate3d('+x+'px,'+y+'px,0) scale('+ratio+')';
 }
 function warm(){
   page.hidden=false;page.setAttribute('inert','');
   if(!raf)raf=requestAnimationFrame(measure);
   if(prepared)return;
   prepared=true;
   const pictures=Array.from(home.querySelectorAll('img'));
   pictures.sort((a,b)=>Number(/front|back|sheet|seal/.test(b.src))-Number(/front|back|sheet|seal/.test(a.src)));
   for(const picture of pictures)picture.decode?.().catch(()=>{});
 }
 warm();
 new ResizeObserver(()=>{if(!raf)raf=requestAnimationFrame(measure)}).observe(closed);
 function finish(){
   gate.hidden=true;
   root.classList.remove('shut');
   page.removeAttribute('inert');
   home.focus({preventScroll:true});
   busy=false;
   trackFlight();
 }
 gate.addEventListener('click',async()=>{
   if(busy||!root.classList.contains('shut'))return;
   if(!zoom)measure();
   busy=true;
   gate.setAttribute('aria-expanded','true');
   root.classList.add('opening');
   if(reduce.matches||!cover.animate){root.classList.add('quick');finish();return}
   try{
     const zooming=cover.animate([{transform:'translate3d(0,0,0) scale(1)'},{transform:zoom}],
       {duration:1030,easing:'cubic-bezier(.52,.035,.18,1)',fill:'forwards'});
     const fade=cover.animate([{opacity:1},{opacity:0}],{duration:290,delay:1010,fill:'forwards'});
     await Promise.all([zooming.finished,fade.finished]);
   }catch{root.classList.add('quick')}finally{finish()}
 });
 doc.getElementById('again').addEventListener('click',()=>{
   if(busy)return;
   root.classList.add('shut');
   root.classList.remove('opening','quick');
   page.setAttribute('inert','');
   gate.getAnimations({subtree:true}).forEach(a=>a.cancel());
   gate.hidden=false;gate.setAttribute('aria-expanded','false');
   window.scrollTo({top:0,behavior:'instant'});
   gate.focus({preventScroll:true});
   if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
   zoom='';warm();
 });
 const modal=doc.getElementById('reading');
 function show(content){
   modal.querySelector('.bigletter').replaceChildren(content);
   modal.showModal();
 }
 doc.querySelector('.magnify').addEventListener('click',()=>{
   const note=doc.querySelector('.writing').cloneNode(true);
   note.querySelector('h2').removeAttribute('id');show(note);
 });
 const schedule=doc.querySelector('.agenda-zoom');
 schedule.addEventListener('click',()=>{const list=doc.querySelector('.dayslist').cloneNode(true);list.className='zoomdays';show(list)});
 doc.querySelector('.message-zoom').addEventListener('click',()=>{show(doc.querySelector('.message-words').cloneNode(true))});
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
 const clock=doc.getElementById('clock'),counts=[...clock.querySelectorAll('b')];
 const vows=Date.parse('2027-09-23T16:00:00+02:00');
 let timer=0;
 function tick(){
   const seconds=Math.max(0,Math.floor((vows-Date.now())/1000));
   [86400,3600,60,1].forEach((step,i)=>{
     const s=String(Math.floor(seconds/step)%[1e6,24,60,60][i]).padStart(2,'0');
     if(counts[i].textContent!==s)counts[i].textContent=s;
   });
 }
 tick();
 new IntersectionObserver(([e])=>{
   clearInterval(timer);if(e.isIntersecting){tick();timer=setInterval(tick,1000)}
 },{rootMargin:'180px'}).observe(clock);
 const route=doc.getElementById('route'),jet=doc.getElementById('jet'),svg=route.ownerSVGElement;
 let near=false,scheduled=0,len=0,prior=-1;
 function fly(){
   scheduled=0;
   if(!near||root.classList.contains('shut'))return;
   const rect=svg.getBoundingClientRect();
   if(!len)len=route.getTotalLength();
   const span=Math.max(1,innerHeight*.89-rect.height*.3);
   const p=reduce.matches?1:Math.min(1,Math.max(0,(innerHeight*.97-rect.top-rect.height*.30)/span));
   if(p===prior)return;
   prior=p;
   const s=p*len,pt=route.getPointAtLength(s);
   const before=route.getPointAtLength(Math.max(0,s-1.5)),after=route.getPointAtLength(Math.min(len,s+1.5));
   const angle=Math.atan2(after.y-before.y,after.x-before.x)*180/Math.PI+90;
   jet.setAttribute('transform','translate('+pt.x+' '+pt.y+') rotate('+angle+')');
 }
 function trackFlight(){if(near&&!scheduled)scheduled=requestAnimationFrame(fly)}
 new IntersectionObserver(([e])=>{near=e.isIntersecting;trackFlight()},{rootMargin:'60px'}).observe(svg);
 window.addEventListener('scroll',trackFlight,{passive:true});
 window.addEventListener('resize',trackFlight);
 reduce.addEventListener('change',trackFlight);
})();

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
  el('open').setAttribute('aria-label',guest+'. Открыть приглашение');
}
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
