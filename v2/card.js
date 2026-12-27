'use strict';
(function(){
 const doc=document,root=doc.documentElement,gate=doc.getElementById('open'),page=doc.getElementById('invitation');
 const home=doc.getElementById('home'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const anchor=home.querySelector('.anchor'),mail=home.querySelector('.mail'),lid=mail.querySelector('.lid');
 let busy=false,timeout=0;
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 // The pocket always lives in its final collage slot. Only the starting
 // transform is measured. Neither the pocket nor its artwork is swapped.
 function frame(){
   if(busy||!root.classList.contains('shut'))return;
   const a=anchor.getBoundingClientRect(),g=gate.getBoundingClientRect();
   if(!a.width||!g.width)return;
   const x=g.left+g.width/2-(a.left+a.width/2);
   const y=g.top+g.height/2-(a.top+a.height*.73);
   const scale=Math.max(g.width*1.06/a.width,g.height*1.935/a.height);
   mail.style.setProperty('--start','translate3d('+x+'px,'+y+'px,0) scale('+scale+')');
   gate.style.setProperty('--end','translate3d('+(-x)+'px,'+(-y)+'px,0) scale('+(1/scale)+')');
 }
 page.hidden=false;
 frame();
 if('ResizeObserver' in window){
   const size=new ResizeObserver(frame);
   size.observe(anchor);size.observe(gate);
 }else window.addEventListener('resize',frame);
 const prime=img=>img.decode?.().catch(()=>{});
 for(const img of doc.querySelectorAll('#open img,.mail img,.seal img'))prime(img);
 // Prepare the decorations outside the first interaction, without decoding
 // the rest of the page in the same task.
 const pieces=[...home.querySelectorAll('.arrive img')];
 const idle=window.requestIdleCallback||((f)=>setTimeout(f,44));
 function prepare(){
   const next=pieces.shift();
   if(!next)return;
   prime(next);
   if(pieces.length)idle(prepare,{timeout:190});
 }
 idle(prepare,{timeout:100});
 function finish(){
   if(!busy)return;
   clearTimeout(timeout);
   gate.hidden=true;
   root.classList.remove('shut');
   page.removeAttribute('inert');
   home.focus({preventScroll:true});
   busy=false;
   trackFlight();
 }
 lid.addEventListener('animationend',event=>{if(event.animationName==='unfold')finish()});
 gate.addEventListener('click',()=>{
   if(busy||!root.classList.contains('shut'))return;
   busy=true;
   gate.setAttribute('aria-expanded','true');
   root.classList.add('opening');
   if(reduce.matches){root.classList.add('quick');finish();return}
   timeout=setTimeout(finish,1820);
 });
 doc.getElementById('again').addEventListener('click',()=>{
   if(busy)return;
   if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
   window.scrollTo({top:0,behavior:'instant'});
   root.classList.add('shut');
   root.classList.remove('opening','quick');
   page.setAttribute('inert','');
   gate.hidden=false;gate.setAttribute('aria-expanded','false');
   frame();
   gate.focus({preventScroll:true});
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
