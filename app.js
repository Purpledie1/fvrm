const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
const sets = [
  {id:1, hero:'Drow Ranger', name:'Ravencloak', rarity:2, chest:'II', tone:'102,155,242', desc:'Мантия из вороньих перьев, ледяная корона и лук с голубыми кристаллами. В комплект входит насмешка для Drow Ranger.'},
  {id:2, hero:'Bloodseeker', name:'Blood Raven', rarity:0, chest:'I', tone:'226,69,55', desc:'Под алым капюшоном скрывается тёмная маска с вороньим клювом. У изогнутых клинков светятся кромки.'},
  {id:7, hero:'Wraith King', name:'Crown of the Condor', rarity:1, chest:'I', tone:'36,182,133', desc:'Золотые крылья кондора украшают корону и наплечники короля. По граням меча разливается изумрудное свечение.'},
  {id:5, hero:'Silencer', name:'Whispering Wings', rarity:1, chest:'I', tone:'159,90,241', desc:'Доспехи с лиловыми вставками. По обе стороны от героя раскрываются полупрозрачные крылья.'},
  {id:6, hero:'Ursa', name:'Owly Bear', rarity:3, chest:'II', tone:'207,79,148', desc:'Совиная маска с алыми глазами, синие перья и массивные когти. Ультраредкая награда второй сокровищницы Crownfall.'},
  {id:9, hero:'Hoodwink', name:'Birdfeed Bandit', rarity:1, chest:'II', tone:'68,120,240', desc:'Птичья маска с синим хохолком и арбалет с ярким оперением. На спине у Hoodwink — колчан с перьями.'}
];
const services = {
  steam:{hero:'Steam',name:'Пополнение Steam',desc:'Рубли на баланс кошелька Steam.',tone:'65,135,237',img:'steam'},
  stars:{hero:'Stars',name:'Звёзды Telegram',desc:'Для подарков, реакций и платного контента.',tone:'250,178,38',img:'star'}
};
const rarity=['Обычный','Редкий','Очень редкий','Ультраредкий'];
const gems=['#81868b','#3385ea','#9856de','#ef4761'];
const shop=$('#shop'), art=$('.art'), motion=$('.motion'), gallery=$('#gallery'), inspect=$('#inspect');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let current=0, page='sets', paused=reduce.matches||!!navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType), model, item, timer, video, token=0;
const two=n=>String(n).padStart(2,'0');
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const metadata=(s,details=false)=>'<div class="meta"><i style="--gem:'+gems[s.rarity]+'"></i>'+rarity[s.rarity]+'<b></b>'+(details?'Crownfall '+s.chest:s.hero)+'</div>';
function build(){
  sets.forEach((s,i)=>{
    const btn=document.createElement('button');
    btn.style.setProperty('--color',s.tone);
    btn.innerHTML='<img draggable="false" alt="" src="assets/p'+s.id+'.webp">';
    btn.setAttribute('aria-label',s.hero+' — '+s.name);
    btn.title=s.hero+' — '+s.name;
    const card=btn.cloneNode();
    card.innerHTML='<img loading="lazy" src="assets/t'+s.id+'.webp" alt=""><strong>'+s.name+'</strong><span>'+s.hero+'</span>';
    btn.onclick=()=>choose(i);
    card.onclick=()=>{gallery.close();choose(i)};
    $('.portraits').append(btn); $('.gallery-grid').append(card)
  });
  for(let i=0;i<32;i++){
    const dot=document.createElement('i');
    dot.style.cssText='left:'+(50+(i%2?1:-1)*(8+Math.random()*23))+'%;top:'+(13+Math.random()*75)+'%;--s:'+(1+Math.random()*3.5)+'px;--o:'+(Math.random()*.54+.12)+';--d:-'+Math.random()*4+'s;--t:'+(2+Math.random()*4)+'s';
    $('.sparkles').append(dot)
  }
}
function layout(){
  const tab=$('nav [aria-pressed=true]'),nav=$('nav');
  nav.style.setProperty('--tabx',tab.offsetLeft+'px');nav.style.setProperty('--tabw',tab.offsetWidth+'px');
  if(!model)return;
  const w=art.clientWidth,h=art.clientHeight,phone=w<=800 && !matchMedia('(max-height:519px) and (orientation:landscape)').matches;
  const line=$('.headline');
  const target=Math.min(w*(phone?.935:.77),h*(item.hero.length<=5?1.8:2.55));
  const sx=target/line.offsetWidth,sy=Math.min(h*(phone?.41:.52)/200,sx*(phone?1.64:1.26));
  line.style.setProperty('--sx',sx);line.style.setProperty('--sy',sy);
  const height=Math.min(h*(page==='sets'?1.11:.99), w*(page==='sets'?[1.32,1.14,1.35,1.07,1.01,1.24][current]:1.03));
  model.style.height=height+'px';
  model.style.top=Math.max(0,(h-height*(page==='sets'?.89:1.04))*.61)+'px';
  $('.type').style.top=phone?Math.max(h*.215,(h-height*.89)*.56+height*.19)+'px':'44%';
}
function effect(el,frames,duration=630,delay=0){
  if(reduce.matches)return;
  el.animate(frames,{duration,delay,easing:'cubic-bezier(.18,.8,.24,1)',fill:'backwards'})
}
function choose(i){
  if(i===current && page==='sets')return;
  const dir=i>current?1:-1;
  current=(i+sets.length)%sets.length;
  render(dir)
}
// Safari uses a side-by-side H.264 frame with colour on the left and opacity on the right.
let compositor;
function makeCompositor(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=640;
  const gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});
  if(!gl)return;
  const program=gl.createProgram();
  const shader=(type,source)=>{
    const part=gl.createShader(type);
    gl.shaderSource(part,source);gl.compileShader(part);gl.attachShader(program,part)
  };
  shader(gl.VERTEX_SHADER,'attribute vec2 p; varying vec2 uv; void main(){ uv=vec2(.25+.25*p.x,.5-.5*p.y); gl_Position=vec4(p,0.,1.); }');
  shader(gl.FRAGMENT_SHADER,'precision highp float; varying vec2 uv; uniform sampler2D frame; void main(){vec3 c=texture2D(frame,uv).rgb; float a=texture2D(frame,uv+vec2(.5,0.)).r;gl_FragColor=vec4(c,a<.02?0.:a);}');
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position=gl.getAttribLocation(program,'p');
  gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  return {canvas,draw(v){
    if(gl.isContextLost())return false;
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,v);
    gl.drawArrays(gl.TRIANGLES,0,3);return true
  }}
}
function paintAlpha(v,id){
  const tick=()=>{
    if(id!==token||v.paused)return;
    try{
      if(v.readyState>=2 && compositor.draw(v)){
        model.classList.add('composited')
      }
    }catch{model.classList.remove('composited');v.pause();return}
    if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(tick);
    else requestAnimationFrame(tick)
  };
  tick()
}
function animation(){
  const stopped=paused||document.hidden||gallery.open||inspect.open;
  shop.classList.toggle('frozen',stopped);
  motion.innerHTML=icon(paused?'play':'pause');
  motion.title=paused?'Включить анимацию':'Поставить анимацию на паузу';
  motion.setAttribute('aria-label',motion.title);
  if(stopped){clearTimeout(timer);video?.pause();return}
  if(page!=='sets')return;
  if(video){video.play().catch(()=>{});return}
  const id=token;
  clearTimeout(timer);
  timer=setTimeout(async()=>{
    if(id!==token||paused||!model||document.hidden||inspect.open||gallery.open)return;
    const v=document.createElement('video');
    const alpha=navigator.vendor==='Apple Computer, Inc.' || /iPhone|iPad|iPod/.test(navigator.userAgent) || !v.canPlayType('video/webm; codecs="vp9"');
    if(alpha){
      if(!v.canPlayType('video/mp4'))return;
      compositor??=makeCompositor();
      if(!compositor)return;
      model.append(compositor.canvas)
    }
    video=v;
    v.muted=true;v.playsInline=true;v.loop=true;v.disablePictureInPicture=true;
    v.setAttribute('aria-hidden','true');
    const compact = !alpha && matchMedia('(max-width: 700px), (max-height: 520px)').matches;
    v.src='assets/'+(compact?'mobile/':'')+'t'+item.id+(alpha?'.mp4':'.webm');
    model.append(v);
    if(alpha)v.onplaying=()=>paintAlpha(v,id);
    else v.addEventListener('playing',()=>{
      const reveal=()=>{if(token===id && v.readyState>=2) model.classList.add('playing')};
      if(v.requestVideoFrameCallback)v.requestVideoFrameCallback(reveal);else requestAnimationFrame(reveal)
    },{once:true});
    v.onerror=()=>{if(token===id)model.classList.remove('playing','composited')};
    try{await v.play()}catch(error){
      if(id===token && error.name==='NotAllowedError'){paused=true;animation()}
    }
  },450)
}
function render(dir=1){
  const first=!model;
  token++; clearTimeout(timer);
  if(video){video.pause();video.removeAttribute('src');video.load();video.remove();video=null}
  item=page==='sets'?sets[current]:services[page];
  const s=item;
  shop.dataset.page=page;
  shop.style.setProperty('--tone',s.tone);
  shop.style.setProperty('--progress',100*(current+1)/sets.length+'%');
  $$('.portraits button').forEach((el,i)=>el.setAttribute('aria-pressed',i===current));
  $$('nav button').forEach(el=>el.setAttribute('aria-pressed',el.dataset.tab===page));
  $('.counter b').textContent=two(current+1);
  $('.counter span').textContent=two(sets.length);
  $('.type').innerHTML='<div class="headline">'+s.hero.split('').map(a=>a===' '?' ':'<span>'+a+'</span>').join('')+'</div>';
  if(model){
    const old=model;old.classList.remove('playing','composited');$('.hit',old)?.remove();
    if(reduce.matches)old.remove();
    else old.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX('+(-85*dir)+'px) scale(.93)'}],{duration:225,easing:'ease-in',fill:'forwards'}).finished.then(()=>old.remove())
  }
  model=document.createElement('div');model.className='model';
  model.innerHTML=page==='sets'?'<img class="poster" alt="'+s.hero+' — '+s.name+'" draggable="false" src="assets/t'+s.id+'.webp"><div class="hit"></div>':'<img class="object" alt="" draggable="false" src="assets/'+s.img+'.webp">';
  $('.product').append(model);
  if(page==='sets')$('.hit',model).onclick=openDetail;
  $('.copy').innerHTML='<h1>'+(page==='sets'?'<span class="sr">'+s.hero+' — </span>':'')+s.name+'</h1>'+(page==='sets'?metadata(s):'<p class="subtitle">'+s.desc+'</p>');
  layout();
  effect(model,[{opacity:0,transform:first?'translateY(25px) scale(.93)':'translateX('+(dir*110)+'px) scale(.94)'},{opacity:1,transform:'none'}],730);
  $$('.headline span').forEach((letter,i,all)=>effect(letter,[{opacity:0,transform:'translateY(32%)'},{opacity:1,transform:'none'}],500,24*(dir===1?i:all.length-i)));
  effect($('.copy'),[{opacity:0,transform:'translateY(13px)'},{opacity:1,transform:'none'}],450,60);
  effect($('.light'),[{opacity:0},{opacity:1}],840);
  animation()
}
function route(){
  const next=location.hash.slice(1);
  const old=page;
  page=Object.hasOwn(services,next)?next:'sets';
  if(!model||page!==old)render(['sets','steam','stars'].indexOf(page)>['sets','steam','stars'].indexOf(old)?1:-1)
}
$$('nav button').forEach(btn=>btn.onclick=()=>{location.hash=btn.dataset.tab});
$('.wordmark').onclick=()=>{if(page==='sets')choose(0);else current=0};
$('.prev').onclick=()=>choose(current-1);
$('.next').onclick=()=>choose(current+1);
motion.onclick=()=>{paused=!paused;animation()};
$('.all').onclick=()=>{gallery.showModal();gallery.scrollTop=0;animation()};
function openDetail(){
  if(page!=='sets'||inspect.open)return;
  inspect.style.setProperty('--tone',item.tone);
  $('.large').classList.remove('detail');
  $('.large img').src='assets/t'+item.id+'.webp';
  $('.large img').alt=item.hero+' — '+item.name;
  $('.eyebrow').textContent=item.hero;
  $('#fullTitle').textContent=item.name;
  $('.details p').textContent=item.desc;
  $('.details .meta').outerHTML=metadata(item,true);
  inspect.showModal();inspect.scrollTop=0;animation()
}
$('.zoom').onclick=openDetail;
$('.large').onclick=e=>{
  const r=$('.large img').getBoundingClientRect();
  if(!$('.large').classList.contains('detail'))$('.large img').style.setProperty('--origin',100*(e.clientX-r.left)/r.width+'% '+100*(e.clientY-r.top)/r.height+'%');
  $('.large').classList.toggle('detail')
};
$$('dialog').forEach(d=>{
  $('.close',d).onclick=()=>d.close();
  d.onclose=animation;
  d.onclick=e=>{if(e.target!==d)return;const b=d.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)d.close()}
});
let touch,block=false;
const stage=$('.stage');
stage.addEventListener('touchcancel',()=>{touch=null;block=false},{passive:true});
stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null;block=false},{passive:true});
stage.addEventListener('touchend',e=>{
  if(!touch||page!=='sets')return;
  const end=e.changedTouches[0],x=end.clientX-touch.clientX,y=end.clientY-touch.clientY;touch=null;
  if(Math.abs(x)>39&&Math.abs(x)>1.3*Math.abs(y)){block=true;choose(current+(x<0?1:-1));setTimeout(()=>block=false,380)}
},{passive:true});
stage.addEventListener('click',e=>{if(block){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{
  if(page!=='sets'||gallery.open||inspect.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();choose(current+(e.key==='ArrowRight'?1:-1))}
});
stage.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'||paused||reduce.matches)return;
  shop.style.setProperty('--x',((e.clientX/innerWidth-.5)*18)+'px');
  shop.style.setProperty('--y',((e.clientY/innerHeight-.5)*10)+'px')
});
stage.addEventListener('pointerleave',()=>{shop.style.setProperty('--x','0px');shop.style.setProperty('--y','0px')});
document.addEventListener('visibilitychange',animation);
reduce.addEventListener('change',()=>{paused=reduce.matches;animation()});
window.addEventListener('hashchange',route);
build();route();
new ResizeObserver(layout).observe(art);
document.fonts.ready.then(layout);
