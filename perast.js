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
  frontName.parentElement.setAttribute('aria-label',guest+'. Читать приглашение');
}
function setupFilm(){
  const intro=el('home'), scene=intro.querySelector('.scene'), hint=intro.querySelector('.scroll');
  const still=el('preview'), sea=el('ocean'), title=el('words'), film=el('film');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'), play=el('watch');
  const ctx=film.getContext('2d',{alpha:true});
  const atlases=[[[0,0,616,537.41],[208,0,616,479.90],[416,0,584,451.08],[624,0,552,423.00],[832,0,520,396.03],[1040,0,488,370.98],[1248,0,464,347.58],[1456,0,436,326.02],[1456,436,416,307.82],[1248,464,396,289.59],[1040,488,376,271.59],[832,520,356,254.11],[624,552,336,238.37],[416,584,320,222.04],[0,616,304,206.80],[208,616,288,193.10],[1456,852,272,179.16],[1248,860,256,163.92],[1040,864,240,151.44],[832,876,228,138.85],[624,888,212,126.11],[208,904,200,114.44],[416,904,192,105.96],[0,920,184,99.04]],[[0,0,616,526.67],[208,0,616,494.99],[416,0,600,465.53],[624,0,568,436.57],[832,0,532,409.18],[1040,0,504,383.38],[1248,0,476,358.53],[1456,0,448,336.55],[1456,448,432,319.96],[1248,476,408,298.72],[1040,504,384,280.48],[832,532,364,262.89],[624,568,348,246.29],[416,600,328,230.56],[0,616,312,214.58],[208,616,296,200.76],[1456,880,280,185.41],[1248,884,264,171.58],[1040,888,248,157.12],[832,896,236,145.15],[208,912,220,132.25],[624,916,208,120.37],[0,928,196,110.22],[416,928,188,103.02]],[[0,0,616,515.64],[208,0,616,483.05],[416,0,588,456.62],[624,0,556,428.39],[832,0,524,401.23],[1040,0,496,375.76],[1248,0,468,352.41],[1456,0,444,330.48],[1456,444,420,309.79],[1248,468,400,292.12],[1040,496,376,273.03],[832,524,356,255.39],[624,556,340,241.72],[416,588,324,225.44],[0,616,304,209.82],[208,616,292,195.98],[1456,864,276,181.66],[1248,868,260,167.12],[1040,872,244,153.06],[832,880,228,140.10],[624,896,216,127.18],[208,908,204,115.96],[416,912,196,108.22],[0,920,184,100.64]],[[0,0,616,529.50],[208,0,616,499.11],[416,0,608,472.29],[624,0,572,442.69],[832,0,540,414.62],[1040,0,508,388.28],[1248,0,480,364.00],[1456,0,456,340.85],[1456,456,432,319.96],[1248,480,408,300.61],[1040,508,388,282.05],[832,540,368,264.74],[624,572,352,249.72],[416,608,332,233.68],[0,616,316,218.43],[208,616,300,203.63],[1248,888,284,188.89],[1456,888,268,174.84],[1040,896,252,160.21],[832,908,236,145.70],[208,916,224,134.39],[624,924,208,122.00],[0,932,196,111.77],[416,940,188,104.43]],[[0,0,616,519.65],[208,0,616,489.00],[416,0,592,459.75],[624,0,560,431.00],[832,0,528,403.96],[1040,0,500,380.92],[1248,0,472,357.22],[1456,0,448,334.48],[1456,448,420,309.79],[1248,472,400,294.86],[1040,500,380,276.92],[832,528,360,259.45],[624,560,344,243.05],[416,592,324,227.21],[0,616,308,211.74],[208,616,296,199.42],[1456,868,276,184.51],[1248,872,264,170.55],[1040,880,248,155.88],[832,888,232,142.30],[624,904,216,130.08],[208,912,204,118.56],[416,916,196,108.22],[0,924,188,101.80]],[[0,0,616,510.44],[208,0,616,503.86],[416,0,612,474.05],[624,0,576,445.43],[832,0,544,417.00],[1040,0,512,390.92],[1248,0,488,368.56],[1456,0,460,345.41],[1456,460,436,324.02],[1248,488,412,304.33],[1040,512,392,285.54],[832,544,372,268.19],[624,576,352,250.37],[416,612,332,235.03],[0,616,316,219.89],[208,616,300,204.78],[1456,896,284,191.30],[1248,900,272,177.80],[1040,904,252,162.82],[208,916,240,148.71],[832,916,224,135.97],[624,928,212,124.42],[0,932,200,112.98],[416,944,188,104.43]]];
  const frames=[], order=[0,3,1,4,2,5];
  let frame=0,live=true,started=false,playing=false,last=0,range=1,goal=0,progress=0;
  let water,dirty=true,measured=false;
  const clamp=x=>Math.max(0,Math.min(1,x));
  // A single continuous water surface. Move the wave mesh rather than
  // decoding an ultrawide movie on every scroll tick.
  function initWater(){
    const gl=sea.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power',failIfMajorPerformanceCaveat:true});
    if(!gl)return;
    const program=gl.createProgram();
    function shader(type,src){
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src);gl.compileShader(sh);gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec2 pos;
      uniform float p,aspect;
      varying highp vec2 uv;
      varying vec3 shade;
      void main(){
        gl_Position=vec4(pos.x*2.-1.,1.-pos.y*2.,0.,1.);
        float x=(pos.x-.5)*aspect;
        vec2 s=vec2(900.+x*min(735.,1750./aspect),207.+pos.y*585.-p*191.);
        vec4 phase=s.x*vec4(.026,-.053,.112,-.204)+s.y*vec4(.055,.061,.083,.172)-p*vec4(11.,16.,22.,34.);
        vec4 a=sin(phase), b=cos(phase);
        vec2 delta=vec2(dot(b,vec4(1.9,-1.16,.66,-.37)),dot(a,vec4(1.87,.92,.65,.39)));
        uv=(s+delta)/vec2(1942.,809.);
        float glints=dot(a,vec4(.22,.27,.35,.39))+dot(b,vec4(.19,.15,.08,.09));
        shade.x=.85+dot(a,vec4(.042,.061,.07,.06));
        shade.y=clamp((1.+glints)*(1.-.61*p),.23,1.82);
        shade.z=.42+.58*smoothstep(.018,.22,abs(x));
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform sampler2D photo;
      varying vec2 uv;
      varying vec3 shade;
      void main(){
        vec3 rgb=texture2D(photo,uv).rgb;
        // Bring out the finer crests at higher pixel densities using the same wave directions.
        vec2 fine=vec2(1.)-abs(mod(uv*2.38+vec2(.17,.28),2.)-1.);
        vec3 ripple=texture2D(photo,fine).rgb;
        float crest=smoothstep(.045,.39,ripple.g);
        rgb*=.975+.21*crest;
        rgb+=vec3(.014,.022,.024)*crest*smoothstep(.04,.18,rgb.b);
        float k=smoothstep(.12,.56,rgb.r);
        gl_FragColor=vec4(rgb*mix(shade.x,shade.y,k)*shade.z,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
    gl.useProgram(program);
    const cols=180,rows=88,mesh=new Float32Array((cols+1)*rows*4);
    let n=0;
    for(let j=0;j<rows;j++)for(let k=0;k<=cols;k++){
      const i=j%2?cols-k:k;
      mesh[n++]=i/cols;mesh[n++]=j/rows;
      mesh[n++]=i/cols;mesh[n++]=(j+1)/rows;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    const attr=gl.getAttribLocation(program,'pos');
    gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
    const pos=gl.getUniformLocation(program,'p'),aspect=gl.getUniformLocation(program,'aspect');
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const mode of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,mode,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,still);
    return function(p){
      gl.viewport(0,0,sea.width,sea.height);
      gl.uniform1f(pos,p);gl.uniform1f(aspect,sea.width/sea.height);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,n/2);
    };
  }
  function prepareWater(){
    try{water=initWater()}catch{water=null}
    dirty=true;request();
  }
  sea.addEventListener('webglcontextlost',e=>{e.preventDefault();water=null;sea.style.visibility='hidden';dirty=true;request()});
  sea.addEventListener('webglcontextrestored',prepareWater);
  // Arc-length measured from the canopy, in original source pixels. This
  // avoids the five-frame discontinuity when the bow passes over the names.
  const knots=[99.04,111.4,128.8,148.7,171.6,194.2,218.4,243.1,270,298.7,330.5,366.2,406.4,451,498.9,537.41];
  function position(p){
    const t=p*236/16;
    if(t>=14)return 498.9+(537.41-498.9)*(t-14)/.75;
    const i=Math.floor(t),v=t-i;
    const a=knots[i],b=knots[i+1],m=(b-(knots[i-1]??87))/2;
    const n=i===13?50:(knots[i+2]-a)/2;
    return a+v*(m+v*(3*(b-a)-2*m-n+v*(2*(a-b)+m+n)));
  }
  function layer(item,b,weight){
    if(weight<.001)return;
    const [x,y,h,anchor,img]=item;
    // Pin the moving boat under the canopy. Only the trailing spray
    // changes length between neighbouring source frames.
    const offset=b-anchor, srcH=h-14, cut=Math.round(anchor-49);
    const split=Math.round((cut+offset)*2*pixelScale)/pixelScale;
    ctx.globalAlpha=weight;
    ctx.drawImage(img,x,y+12,208,cut,0,0,416,split);
    ctx.drawImage(img,x,y+12+cut,208,srcH-cut,0,split,416,Math.max(2,(srcH+offset)*2-split));
  }
  // Registered, multi-frame deck detail. A small independent surface preserves
  // subpixel motion of the hull without increasing the resolution of every wake.
  const positions=[99.0374,105.9616,114.4449,126.1115,138.8496,151.4388,167.1209,181.6624,195.9775,209.8240,225.4432,241.7211,257.6660,275.9355,293.1939,319.9615,340.8474,363.9994,390.9174,417.0044,445.4263,474.0493,503.8632,537.4140];
  const hull=new Image();
  const cell=document.createElement('canvas');
  cell.width=224;cell.height=608;
  const blend=cell.getContext('2d',{alpha:true});
  let highDetail=false,pixelScale=1;
  function drawDeck(anchor){
    if(!highDetail)return;
    let i=0;
    while(i<positions.length-2&&positions[i+1]<anchor)i++;
    const t=clamp((anchor-positions[i])/(positions[i+1]-positions[i]));
    const d=anchor-99;
    const sx=1+.00078*d+.00000047*d*d,sy=1+.00161*d+.0000008*d*d;
    blend.globalCompositeOperation='source-over';
    blend.clearRect(0,0,224,608);
    for(let j=i;j<=i+1;j++){
      blend.globalAlpha=j===i?1-t:t;
      if(blend.globalAlpha>0)blend.drawImage(hull,j%6*224,Math.floor(j/6)*608,224,608,0,0,224,608);
      blend.globalCompositeOperation='lighter';
    }
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(cell,2*(103.68+.00095*d-28*sx),2*(anchor+.5-82*sy),112*sx,304*sy);
  }
  let previous=-1;
  const prow=el('prow');
  function paint(p){
    if(previous===p&&!dirty)return;
    if(water){water(p);sea.style.visibility='visible'}
    else still.style.transform='translate3d(-46.34%,'+(-25.59+23.61*p)+'%,0)';
    if((frames.length||prow.naturalWidth)&&title.naturalWidth){
      const anchor=position(p),d=anchor-99,bow=anchor+67+.083*d+.000145*d*d;
      let lo=0,hi=frames.length-1;
      while(hi-lo>1){const mid=(hi+lo)>>1;if(frames[mid][3]<=anchor)lo=mid;else hi=mid}
      const a=frames[lo],b=frames[hi];
      const mix=a?clamp((anchor-a[3])/(b[3]-a[3]||1)):0;
      ctx.clearRect(0,0,416,1196);
      ctx.globalCompositeOperation='source-over';
      if(a)layer(a,anchor,1-mix);
      else{
        const y=(anchor-99.04)*2;
        ctx.drawImage(prow,0,0,208,36,0,0,416,y+72);
        ctx.drawImage(prow,0,36,208,136,0,y+72,416,272);
      }
      ctx.globalCompositeOperation='lighter';
      layer(b,anchor,mix);
      ctx.globalAlpha=1;
      drawDeck(anchor);
      // The lettering is a stationary layer, never interpolated with the hull.
      ctx.globalCompositeOperation='destination-over';
      const y=Math.max(170,Math.floor(bow-30));
      if(y<530)ctx.drawImage(title,0,(y-170)*4,336,(530-y)*4,124,y*2,168,(530-y)*2);
      if(!started){scene.classList.add('ready');started=true}
    }
    hint.style.opacity=clamp(1-p*6);
    hint.style.pointerEvents=p>.16?'none':'auto';
    previous=p;dirty=false;
  }
  function request(){if(live&&!frame&&!document.hidden)frame=requestAnimationFrame(update)}
  function update(now){
    frame=0;
    if(!live)return;
    const dt=last?Math.min(48,now-last):16;
    last=now;
    if(playing){
      progress=clamp(progress+dt/10000);
      if(progress===1)toggle(false);
    }else if(!motion.matches){
      goal=clamp(window.scrollY/range);
      const diff=goal-progress;
      progress+=diff*(1-Math.exp(-dt/39));
      if(Math.abs(diff)<.00025||Math.abs(diff)>.91)progress=goal;
    }
    paint(progress);
    if(playing||(!motion.matches&&goal!==progress))request();
    else last=0;
  }
  function size(){
    const h=scene.clientHeight,w=scene.clientWidth;
    range=Math.max(1,intro.offsetHeight-h);
    // Use finer pixels only in the narrow centre strip. Keep the water canvas bounded.
    const ratio=devicePixelRatio||1;
    const next=Math.min(2,Math.max(1,Math.ceil(h*ratio/598)*.5));
    if(next!==pixelScale){
      pixelScale=next;film.width=416*next;film.height=1196*next;
      ctx.setTransform(next,0,0,next,0,0);
    }
    const limit=matchMedia('(pointer:coarse)').matches?2300000:3840000;
    const scale=Math.min(ratio,2.5,Math.sqrt(limit/(w*h)));
    const W=Math.round(w*scale),H=Math.round(h*scale);
    if(sea.width!==W||sea.height!==H){sea.width=W;sea.height=H}
    if(!measured&&!motion.matches)progress=clamp(window.scrollY/range);
    measured=dirty=true;request();
  }
  function toggle(on){
    playing=on;last=0;
    if(playing&&progress===1)progress=0;
    play.textContent=on?'Пауза':'Смотреть ролик';request();
  }
  play.onclick=()=>toggle(!playing);
  motion.addEventListener('change',()=>{toggle(false);progress=0;size()});
  const vis=new IntersectionObserver(([entry])=>{live=entry.isIntersecting;last=0;if(live)request()},{rootMargin:'120px 0px'});
  vis.observe(intro);
  document.addEventListener('visibilitychange',()=>{last=0;request()});
  new ResizeObserver(size).observe(scene);
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('pageshow',size);
  size();
  function decoded(img){return img.decode?img.decode():new Promise((resolve,reject)=>{if(img.naturalWidth)resolve();else{img.onload=resolve;img.onerror=reject}})}
  decoded(still).then(prepareWater,()=>{});
  if(blend){
    hull.decoding='async';hull.src='deck.webp';
    decoded(hull).then(()=>{highDetail=true;dirty=true;request()},()=>{});
  }
  async function load(){
    await decoded(title);
    decoded(prow).then(()=>{dirty=true;request()},()=>{});
    for(let i=0;i<order.length;i++){
      const img=new Image();img.decoding='async';img.fetchPriority=i?'low':'high';img.src='spray'+order[i]+'.webp';
      try{await decoded(img)}catch{continue}
      for(const rect of atlases[i]){
        if(!frames.some(f=>f[3]===rect[3]))frames.push([...rect,img]);
      }
      frames.sort((a,b)=>a[3]-b[3]);dirty=true;request();
      if(navigator.connection?.saveData&&frames.length>=24)break;
    }
    if(!frames.length)intro.classList.add('unavailable');
  }
  load().catch(()=>intro.classList.add('unavailable'));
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
