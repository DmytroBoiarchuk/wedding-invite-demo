'use strict';
(function(){
 const doc=document, root=doc.documentElement, gate=doc.getElementById('open'), page=doc.getElementById('invitation');
 const cover=gate.querySelector('.outer'), closed=gate.querySelector('.closed');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let busy=false;
 if ('scrollRestoration' in history)history.scrollRestoration='manual';
 function finish(){
  gate.hidden=true;
  root.classList.remove('shut');
  page.removeAttribute('inert');
  doc.getElementById('home').focus({preventScroll:true});
  busy=false;
 }
 gate.addEventListener('click',async()=>{
  if(busy||!root.classList.contains('shut'))return;
  busy=true;
  gate.setAttribute('aria-expanded','true');
  page.hidden=false;
  window.scrollTo({top:0,behavior:'instant'});
  const dest=page.querySelector('.front').getBoundingClientRect();
  const src=closed.getBoundingClientRect();
  const ratio=dest.width/src.width;
  const x=dest.left+dest.width/2-(src.left+src.width/2);
  const y=dest.bottom-(src.top+src.height/2)-src.height*ratio/2;
  root.classList.add('opening');
  if(reduce.matches||!cover.animate){root.classList.add('quick');finish();return}
  const anim=cover.animate([
    {transform:'translate(0,0) scale(1)'},
    {transform:'translate('+x+'px,'+y+'px) scale('+ratio+')'}
  ],{duration:1050,easing:'cubic-bezier(.67,.02,.17,1)',fill:'forwards'});
  try{await anim.finished;await gate.animate([{opacity:1},{opacity:0}],{duration:410,fill:'forwards'}).finished}finally{finish()}
 });
 doc.getElementById('again').addEventListener('click',()=>{
  if(busy)return;
  root.classList.add('shut');
  root.classList.remove('opening','quick');
  page.hidden=true;page.setAttribute('inert','');
  gate.getAnimations({subtree:true}).forEach(a=>a.cancel());
  gate.hidden=false;
  gate.setAttribute('aria-expanded','false');
  window.scrollTo({top:0,behavior:'instant'});
  gate.focus({preventScroll:true});
  if(location.hash)try{history.replaceState(null,'',location.pathname+location.search)}catch{}
 });
 const modal=doc.getElementById('reading');
 doc.querySelector('.magnify').addEventListener('click',()=>{
  const note=doc.querySelector('.writing').cloneNode(true);
  note.querySelector('h2').removeAttribute('id');
  modal.querySelector('.bigletter').replaceChildren(note);
  modal.showModal();
 });
 modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
 const clock=doc.getElementById('clock'), counts=clock.querySelectorAll('b');
 const vows=Date.parse('2027-09-23T16:00:00+02:00');
 const tick=()=>{
  const seconds=Math.max(0,Math.floor((vows-Date.now())/1000));
  [86400,3600,60,1].forEach((step,i)=>counts[i].textContent=String(Math.floor(seconds/step)%[1e6,24,60,60][i]).padStart(2,'0'));
 };
 tick();setInterval(tick,1000);
})();

"use strict";
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const guest = (params.get('guest') || params.get('names') || params.get('name') || '').trim().slice(0,120);
const form = el('answer'), f = form.elements;
if (guest) {
  const greeting = {f:'Дорогая',m:'Дорогой'}[params.get('to')] || 'Дорогие';
  el('dear').textContent = greeting + ' ' + guest + '!';
  f.names.value = guest;
  el("dear").classList.add("personal");
}
const materials=[
  ['Женский',3,4,'Пудровый, ванильный, голубой, оливковый, персиковый, сиреневый','Шёлк, атлас, шифон, органза, креп, кружево'],
  ['Мужской',2,5,'Песочный, тёплый серый, оливковый, голубой, пыльно-розовый','Лён, смесовый лён, тонкая шерсть, хлопок, фактурное плетение']
];
materials.forEach(([name,cols,rows,...sets],j)=>{
  const block=document.createElement('div');
  block.className='group '+(j?'man':'woman');
  block.innerHTML=[document.querySelector('#womanTitle').innerHTML,document.querySelector('#manTitle').innerHTML][j];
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
    caption.append(set?"Ткани":"Цвета"); if(set){const names=document.createElement("span");names.className="fabric-names";names.textContent=text.split(", ").join(" · ");caption.append(names)}else{sr.textContent=text;caption.append(sr)}row.append(samples,caption);block.append(row);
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
  const lines=['Олеся и Андрис · 23 сентября 2027',data.get('names').trim(),yes?'Да, с радостью!':'К сожалению, не получится прийти.'];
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
  f.names.focus({preventScroll:true});
});
