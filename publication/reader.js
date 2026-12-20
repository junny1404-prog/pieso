(() => {
  'use strict';
  // PDF: one front cover, 31 paired spreads, one back cover (64 physical pages).
  const pages = [{file:1,side:'full'}];
  for(let s=2;s<=32;s++) pages.push({file:s,side:'left'},{file:s,side:'right'});
  pages.push({file:33,side:'full'});
  const TOTAL=pages.length, LAST=TOTAL-1, HOLO=new Set([0,1]);
  const $=s=>document.querySelector(s), book=$('.book'), stage=$('.stage'), left=$('.leaf.left'), right=$('.leaf.right'), curl=$('.curl'), reader=$('.reader');
  const prev=$('.stage-arrow.prev'), next=$('.stage-arrow.next'), counter=$('#page-count'), range=$('#page-range'), fs=$('#fullscreen'), hint=$('.hint');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const media=matchMedia('(max-width: 680px)');
  let single=media.matches, index=0, turn=null, drag=null, raf=0;
  const imageCache=new Map();
  const url=i=>`publication/spread-${String(pages[i].file).padStart(2,'0')}.jpg`;
  function cache(i){if(i==null||!pages[i])return Promise.resolve();const src=url(i);if(!imageCache.has(src)){imageCache.set(src,new Promise(resolve=>{const img=new Image(); img.onload=()=>resolve(true);img.onerror=()=>{imageCache.delete(src);resolve(false)};img.src=src;}))}return imageCache.get(src)}
  function pair(i){return single?[null,i]:i===0?[null,0]:i===LAST?[LAST,null]:[i,i+1]}
  function target(dir){if(single)return index+dir>=0&&index+dir<=LAST?index+dir:null;if(dir===1)return index===LAST?null:index===0?1:Math.min(LAST,index+2);return index===0?null:index===1?0:index===LAST?LAST-2:index-2;}
  function canonical(i){return single||i===0||i===LAST?i:i%2===0?i-1:i}
  const shift=i=>single?0:i===0?-25:i===LAST?25:0;
  function art(el,i){el.className='page-art';el.style.backgroundImage=i==null?'none':`url("${url(i)}")`;if(i!=null){if(pages[i].side!=='full')el.classList.add('half-'+pages[i].side);if(HOLO.has(i)){el.classList.add('holo');if(i===1)el.classList.add('holo-inner')}}}
  function paint(el,i){el.hidden=i==null;el.dataset.page=i==null?'':String(i+1);el.setAttribute('aria-label',i==null?'':i===0?'Front cover':i===LAST?'Back cover':`Page ${i+1}`);art(el.firstElementChild,i);}
  function binding(i,a,b){const l=single?(i===LAST||i%2===1):b==null;const r=single?!l:a==null;book.classList.toggle('binding-right',l);book.classList.toggle('binding-left',r)}
  function show(i){const [a,b]=pair(i);paint(left,a);paint(right,b);book.classList.toggle('closed',a==null||b==null);binding(i,a,b);book.style.setProperty('--shift',`${shift(i)}%`)}
  function update(){const [a,b]=pair(index);const visible=[a,b].filter(i=>i!==null).map(i=>String(i+1).padStart(2,'0'));counter.textContent=`${visible.join('–')} / ${TOTAL}`;const step=single?index:index===0?0:index===LAST?32:(index+1)/2;range.max=single?LAST:32;range.value=step;range.style.setProperty('--progress',`${100*step/Number(range.max)}%`);range.setAttribute('aria-valuetext',visible.join(' to ')+' of '+TOTAL);prev.disabled=target(-1)==null;next.disabled=target(1)==null;hint.textContent=single?'Swipe or tap a page edge to turn':'Drag a page edge, click, or use the arrow keys';book.setAttribute('aria-label',`PIESO lookbook, ${visible.join(' to ')} of ${TOTAL}. Use the arrow keys to turn pages.`);}
  function prefetch(){for(const dir of [-1,0,1]){let i=dir===0?index:target(dir);if(i!==null)pair(i).forEach(cache)}const n=target(1);if(n!==null&&n+2<=LAST)pair(canonical(n+2)).forEach(cache);}
  function idleLight(){book.style.setProperty('--light-x','45%');book.style.setProperty('--light-y','40%');book.style.setProperty('--tilt','110deg');book.style.setProperty('--gloss','.08');book.style.setProperty('--holo','.29');book.style.setProperty('--spectrum-x','46%');book.style.setProperty('--turn-shadow','0')}
  function light(x,y,intensity=1){x=Math.max(0,Math.min(1,x));y=Math.max(0,Math.min(1,y));book.style.setProperty('--light-x',`${12+x*80}%`);book.style.setProperty('--light-y',`${12+y*80}%`);book.style.setProperty('--tilt',`${75+x*100-y*28}deg`);book.style.setProperty('--gloss',String(.10+.19*intensity));book.style.setProperty('--holo',String(.30+.30*intensity));book.style.setProperty('--spectrum-x',`${8+x*88}%`);}
  function reset(){cancelAnimationFrame(raf);raf=0;turn=null;drag=null;curl.replaceChildren();book.classList.remove('dragging');show(index);update();idleLight();prefetch()}
  function jump(i){index=canonical(Math.max(0,Math.min(LAST,i)));reset()}
  function setMode(value){if(single===value)return;single=value;stage.classList.toggle('single',single);book.classList.toggle('single',single);jump(index)}
  function face(i,offset,W,sw,back){const f=document.createElement('div');f.className='strip-face'+(back?' back':'');const p=document.createElement('div');art(p,i);p.style.width=`${W}px`;p.style.left=`${-offset*sw}px`;f.append(p);return f}
  function prepare(dir){const to=target(dir);if(to==null||turn)return false;const [oldL,oldR]=pair(index),[newL,newR]=pair(to);const front=single?index:dir===1?oldR:oldL,back=single?to:dir===1?newL:newR;
    if(front==null||back==null)return false;
    const W=(single?book.clientWidth:book.clientWidth/2),N=40,sw=W/N;
    // Unturned pages remain still; only the turning leaf is bent in 3D.
    if(single){paint(left,null);paint(right,to)}else if(dir===1){paint(left,oldL);paint(right,newR)}else{paint(left,newL);paint(right,oldR)}
    book.classList.toggle('closed',single||oldL==null||oldR==null||newL==null||newR==null);
    if(!single){book.classList.toggle('binding-left',oldL==null&&newL==null);book.classList.toggle('binding-right',oldR==null&&newR==null)}
    const strips=[];for(let k=0;k<N;k++){const strip=document.createElement('div');strip.className='strip';strip.style.width=`${sw+.45}px`;strip.style.left=single?(dir===1?'0px':`${W-sw}px`):(dir===1?`${W}px`:`${W-sw}px`);strip.style.transformOrigin=dir===1?'left center':'right center';strip.append(face(front,dir===1?k:N-1-k,W,sw,false),face(back,dir===1?N-1-k:k,W,sw,true));curl.append(strip);strips.push(strip)}
    turn={dir,to,from:index,strips,W,N,sw,p:0};draw(0);return true;
  }
  function draw(p){if(!turn)return;const t=turn;t.p=Math.max(0,Math.min(1,p));p=t.p;const {dir,W,N,sw}=t;let x=0,z=0;const arc=Math.sin(Math.PI*p),base=Math.PI*p;
    const ease=(a,b,v)=>{const u=Math.max(0,Math.min(1,(v-a)/(b-a)));return u*u*(3-2*u)};
    // The free tip leads the hinged edge; the changing tangent controls the foil reflection.
    const root=Math.PI*p-.54*arc,tip=Math.PI*p+.71*arc;
    for(let k=0;k<N;k++){const frac=(k+.5)/N;const blend=.65*ease(0,1,frac)+.35*frac;const theta=Math.max(0,Math.min(Math.PI,root+(tip-root)*blend));const strip=t.strips[k];const lift=-W*.038*arc*Math.pow(k/N,1.7),nextLift=-W*.038*arc*Math.pow((k+1)/N,1.7),slope=Math.atan((nextLift-lift)/(dir*sw));strip.style.transform=`translate3d(${dir*x}px,${lift}px,${z+0.15}px) rotateY(${-dir*theta}rad) skewY(${slope}rad)`;const reflected=Math.min(theta,Math.PI-theta);const glint=Math.exp(-Math.pow((reflected-.65)/.21,2))*arc;strip.style.setProperty('--shade',String(.035*arc+.12*arc*Math.abs(Math.sin(theta))*(1-frac)));strip.style.setProperty('--fold-glint',String(.085*glint));strip.style.setProperty('--foil-glint',String(.48*glint));strip.style.setProperty('--foil-tone',`${((reflected*180/Math.PI)*4+70*p+22*frac)%360}deg`);x+=sw*Math.cos(theta);z+=sw*Math.sin(theta)}
    const shiftNow=shift(t.from)+(shift(t.to)-shift(t.from))*p;book.style.setProperty('--turn-shadow',String(.10*arc));book.style.setProperty('--shift',`${shiftNow}%`);light(dir===1?1-p:p,.28+.27*arc,Math.min(1,arc+.3));
  }
  function animateTo(end){if(!turn)return;cancelAnimationFrame(raf);const from=turn.p,start=performance.now(),dur=reduced.matches?0:Math.max(190,850*Math.pow(Math.abs(end-from),.86));function frame(now){if(!turn)return;const f=dur?Math.min(1,(now-start)/dur):1,e=f*f*(3-2*f);draw(from+(end-from)*e);if(f<1){raf=requestAnimationFrame(frame);return}if(end===1)index=turn.to;reset()}raf=requestAnimationFrame(frame)}
  async function go(dir){if(turn||drag||target(dir)==null)return;const dest=target(dir);if(reduced.matches){jump(dest);return}const origin=index;await Promise.all(pair(dest).map(cache));if(turn||drag||index!==origin||target(dir)!==dest)return;if(prepare(dir))animateTo(1);}
  book.addEventListener('pointerdown',e=>{if(e.button!==0||turn||drag)return;const r=book.getBoundingClientRect();drag={id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),xLocal:e.clientX-r.left, width:r.width,dir:0,moved:false};book.setPointerCapture(e.pointerId);});
  book.addEventListener('pointermove',e=>{const r=book.getBoundingClientRect();if(!drag){if(!turn&&e.pointerType==='mouse'&&!reduced.matches)light((e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);return}if(drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.dir&&Math.abs(dx)>9&&Math.abs(dx)>Math.abs(dy)){const dir=dx<0?1:-1;if(target(dir)==null)return;drag.dir=dir;drag.moved=true;if(!reduced.matches&&prepare(dir))book.classList.add('dragging')}
    if(turn&&drag.moved){draw(Math.max(0,Math.min(.98,-dx*drag.dir/(turn.W*1.1))));}
  });
  function release(e,cancelled){if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;if(book.hasPointerCapture(e.pointerId))book.releasePointerCapture(e.pointerId);book.classList.remove('dragging');const dx=e.clientX-d.x;if(turn){const commit=!cancelled&&(turn.p>.2||(Math.abs(dx)>24&&performance.now()-d.time<420));animateTo(commit?1:0);return}if(cancelled)return;if(d.moved){go(d.dir);return}if(Math.abs(dx)<12&&Math.abs(e.clientY-d.y)<12){const dir=index===0?1:index===LAST?-1:d.xLocal<d.width/2?-1:1;go(dir)}}
  book.addEventListener('pointerup',e=>release(e,false));book.addEventListener('pointercancel',e=>release(e,true));book.addEventListener('pointerleave',()=>{if(!turn&&!drag)idleLight()});
  prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));range.addEventListener('input',()=>{const n=Number(range.value);jump(single?n:n===0?0:n===32?LAST:n*2-1)});
  media.addEventListener('change',e=>setMode(e.matches));let resizeTimer;addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(turn||drag)reset()},120)});
  document.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select'))return;if(e.key==='ArrowRight'||e.key==='PageDown'){e.preventDefault();go(1)}else if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();go(-1)}else if(e.key==='Home'){e.preventDefault();jump(0)}else if(e.key==='End'){e.preventDefault();jump(LAST)}else if(e.key==='Escape'&&reader.classList.contains('fullscreen')){reader.classList.remove('fullscreen');fs.textContent='Full screen'}});
  fs.addEventListener('click',async()=>{if(document.fullscreenElement){await document.exitFullscreen();return}if(reader.classList.contains('fullscreen')){reader.classList.remove('fullscreen');fs.textContent='Full screen';return}if(reader.requestFullscreen){try{await reader.requestFullscreen();return}catch(e){}}reader.classList.add('fullscreen');fs.textContent='Exit full screen'});document.addEventListener('fullscreenchange',()=>{fs.textContent=document.fullscreenElement?'Exit full screen':'Full screen';if(turn||drag)reset()});
  document.querySelectorAll('.ddp').forEach(a=>a.addEventListener('click',e=>{if(matchMedia('(hover:none)').matches){e.preventDefault();const open=a.parentElement.classList.toggle('open');a.setAttribute('aria-expanded',String(open))}}));document.addEventListener('click',e=>{document.querySelectorAll('.dd.open').forEach(d=>{if(!d.contains(e.target))d.classList.remove('open')})});
  stage.classList.toggle('single',single);book.classList.toggle('single',single);reset();
})();
