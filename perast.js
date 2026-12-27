"use strict";
const el = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const guest = (params.get('guest') || params.get('names') || params.get('name') || '').trim().slice(0,120);
const form = el('answer'), f = form.elements;
if (guest) {
  const greeting = {f:'Дорогая',m:'Дорогой'}[params.get('to')] || 'Дорогие';
  el('dear').textContent = greeting + ' ' + guest + '!';
  f.names.value = guest;
}
function setupFilm(){
  const intro=el('home'), scene=intro.querySelector('.scene'), clip=el('film');
  const hint=intro.querySelector('.scroll');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');

  const sea=intro.querySelector('canvas');
  const ctx=sea?.getContext?.('2d',{alpha:false});
  function backdrop(){
    if(!ctx || clip.readyState<2 || !clip.videoWidth || !sea.offsetWidth) return;
    const w=clip.videoWidth,h=clip.videoHeight;
    ctx.drawImage(clip,0,0,w*.17,h,0,0,52,90);
    ctx.drawImage(clip,w*.83,0,w*.17,h,52,0,60,90);
  }
  clip.addEventListener('loadeddata',backdrop);
  clip.addEventListener('seeked',backdrop);
  addEventListener('resize',backdrop);
  backdrop();
  let frameId=0, target=0, end=0;
  // One browser seek at a time. On a fast swipe, skip obsolete positions.
  function render(){
    if(motion.matches || !end || clip.seeking || clip.readyState<1) return;
    if(Math.abs(target-clip.currentTime)>1/120) clip.currentTime=target;
  }
  function draw(){
    frameId=0;
    const rect=intro.getBoundingClientRect();
    const range=Math.max(1,rect.height-scene.clientHeight);
    const p=Math.max(0,Math.min(1,-rect.top/range));
    target=end*p;
    hint.style.opacity=Math.max(0,1-p*6);
    hint.style.pointerEvents=p>.16?'none':'auto';
    render();
  }
  function requestFrame(){
    if(!frameId) frameId=requestAnimationFrame(draw);
  }
  function configure(){
    clip.pause();
    clip.controls=motion.matches;
    if(!motion.matches && Number.isFinite(clip.duration)) end=Math.max(0,clip.duration-.033);
    else end=0;
    requestFrame();
  }
  function unavailable(){
    intro.classList.add('unavailable');clip.removeAttribute('src');
    document.querySelector('footer a[href="#home"]').href='#letter';
  }
  clip.addEventListener('loadedmetadata',configure);
  clip.addEventListener('loadeddata',requestFrame);
  clip.addEventListener('seeked',render);
  clip.addEventListener('error',unavailable);
  addEventListener('scroll',requestFrame,{passive:true});
  addEventListener('resize',requestFrame);
  addEventListener('pageshow',requestFrame);
  motion.addEventListener('change',configure);
  if(clip.error)unavailable();
  else configure();
}
setupFilm();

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
