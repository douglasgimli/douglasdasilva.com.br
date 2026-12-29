{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine=matchMedia('(hover:hover) and (pointer:fine)').matches;
document.documentElement.classList.add('js'); if(!calm) document.documentElement.classList.add('live');
const lock=v=>{document.documentElement.classList.toggle('lock',v); if(lenis) v?lenis.stop():lenis.start();};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=(v,a,b)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const hasG=typeof gsap!=='undefined';
const mouse={x:innerWidth*.7,y:innerHeight*.45,on:false};

/* smooth scroll */
const lenis=!calm&&fine&&typeof Lenis!=='undefined'?new Lenis({lerp:.11}):null;
function go(y){ if(lenis) lenis.scrollTo(y,{duration:1.4}); else scrollTo({top:y,behavior:calm?'auto':'smooth'}); }
const top=el=>el.getBoundingClientRect().top+scrollY;
$$('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
  const id=a.getAttribute('href'), el=$(id); if(!el||id==='#main') return;
  e.preventDefault(); menu(false); go(id==='#top'?0:id==='#rules'?top($('#rules .in'))-90:top(el));
  const h=$('h1,h2',el); if(h){h.tabIndex=-1;h.style.outline='none';h.focus({preventScroll:true})} try{history.pushState(null,'',id)}catch(_){}
}));

/* menu */
const nav=$('#nav'), menuBtn=$('#menu');
function menu(open){ if(open===nav.classList.contains('open')) return; nav.classList.toggle('open',open); menuBtn.setAttribute('aria-expanded',open); lock(open); [$('#main'),$('footer')].forEach(e=>e.inert=open); }
matchMedia('(min-width:901px)').addEventListener('change',e=>e.matches&&menu(false));
menuBtn.addEventListener('click',()=>menu(!nav.classList.contains('open')));
addEventListener('keydown',e=>{ if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);menuBtn.focus()} });

/* letter roll on buttons */
$$('.roll').forEach(r=>{ const t=r.textContent; r.setAttribute('aria-hidden','true'); r.parentNode.setAttribute('aria-label',t);
  r.replaceChildren(...[...t].map((c,i)=>{const s=document.createElement('span');s.textContent=c;s.style.setProperty('--i',i);return s})); });

/* split text into words, keeping <em> */
function words(root){ const out=[];
  (function walk(n){ [...n.childNodes].forEach(c=>{
    if(c.nodeType===3){ const f=document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(w=>{ if(!w.trim()){f.append(w);return} const s=document.createElement('span');s.className='w';s.textContent=w;out.push(s);f.append(s); });
      c.replaceWith(f);
    } else walk(c); }); })(root);
  return out; }

/* ------------------------------------------------ hero: the bust, in WebGL */
const hero=$('.hero'), stage=$('.hero .stage'), headEl=$('.hero .head'), say=$('#say'), sayW=words(say);
const fallback=$('.fallback'), bust=$('#bust'); let gl=null, U={}, scene={cut:calm?0:1,show:calm?1:0,gold:calm?1:.0,base:calm?1:0,torch:0};
const FS=`precision highp float;
uniform sampler2D A,B;uniform vec2 res,ctr,size,mou;uniform float t,cut,show,gold,torch,dim,foot,veil;
float h(float n){return fract(sin(n*91.345)*47453.5453);}
void main(){
 vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
 vec2 uv=(p-ctr)/size+.5;
 float n=30.,b=floor(uv.y*n),f=fract(uv.y*n),r=h(b);
 uv.x+=(r-.5)*cut*.55;
 vec2 m=(mou-ctr)/size+.5;
 if(uv.x<0.||uv.x>1.||uv.y<0.||uv.y>1.){gl_FragColor=vec4(0.);return;}
 float l0=texture2D(A,uv).r;
 uv+=(m-.5)*(l0-.45)*.010*torch;
 vec3 a=texture2D(A,uv).rgb,g=texture2D(B,uv).rgb;
 vec3 d=max(g-a,0.);
 float v=smoothstep(.06,.34,max(max(d.r,d.g),g.r-g.b-.12));
 float dist=distance(uv*vec2(size.x/size.y,1.),m*vec2(size.x/size.y,1.));
 float near=smoothstep(.24,.02,dist)*torch;
 float run=smoothstep(gold+.015,gold-.03,uv.y);
 float lit=max(run,near)*veil;
 float pulse=.86+.14*sin(t*1.7-uv.y*14.);
 vec3 c=vec3(dot(a,vec3(.33)))*vec3(1.,.992,.975);
 c*=mix(.80,1.,run)+.42*smoothstep(.42,0.,dist)*torch;
 c*=dim*mix(1.,smoothstep(res.y,res.y*.62,p.y),foot);
 c=mix(c,g*pulse*1.12*(1.-.75*(1.-dim)*(1.-foot)),v*lit);
 c+=vec3(1.,.72,.32)*v*exp(-abs(uv.y-gold)*26.)*step(.01,gold)*step(gold,.985)*1.4;
 float line=smoothstep(cut*.5,cut*.5+.02,min(f,1.-f)+.0201*step(cut,.004));
 c*=line*smoothstep(r*.75,r*.75+.25,show);
 gl_FragColor=vec4(c,1.);
}`;
async function tex(src,unit){
  const blob=await (await fetch(src)).blob(), bmp=await createImageBitmap(blob);
  gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,bmp);
  [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,...a));
}
let ready=false;
async function initGL(){
  if(calm) return;
  bust.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.documentElement.classList.remove('gl')});
  try{
    gl=bust.getContext('webgl',{alpha:false,antialias:false,powerPreference:'high-performance'}); if(!gl) return;
    const pr=gl.createProgram();
    [[gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[gl.FRAGMENT_SHADER,FS]].forEach(([k,s])=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(pr,o)});
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr,0,'a'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    ['A','B','res','ctr','size','mou','t','cut','show','gold','torch','dim','foot','veil'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));
    await Promise.all([tex('img/bust.webp',0),tex('img/bust-gold.webp',1)]);
    gl.uniform1i(U.A,0); gl.uniform1i(U.B,1);
    ready=true; document.documentElement.classList.add('gl'); intro();
  }catch(err){ ready=false; }
}
function intro(){
  if(calm||!hasG){ Object.assign(scene,{cut:0,show:1,base:1}); return; }
  gsap.timeline()
    .to(scene,{show:1,duration:1.5,ease:'power2.out'},0)
    .to(scene,{cut:0,duration:1.9,ease:'expo.out'},.05)
    .to(scene,{base:.27,duration:2.2,ease:'power2.inOut'},.9);
}
if(hasG&&!calm){
  gsap.from('h1 .ln>*',{yPercent:150,duration:1.5,ease:'expo.out',stagger:.13,delay:.25});
  gsap.from('.sub',{opacity:0,y:18,duration:1.1,ease:'power3.out',delay:.95});
}
let W=0,H=0,V=0,dpr=1,headTop=400;
function layout(p){ // where the bust sits, in css px
  const wide=W>900, q=ease(p,.30,.72);
  const tight=wide&&W*.66<H*1.02;
  let h=wide?(tight?W*.61:H*1.02):Math.min(H*.66,W*1.22,Math.max(270,(headTop-50)*1.16));
  let cx=wide?W*(tight?.76:.735):W*.56, cy=wide?H*.525:58+h*.46;
  h+=((wide?h*1.34:Math.min(H*.86,W*1.6))-h)*q; cx+=(W*.5-cx)*q; cy+=(H*.54-cy)*q; if(!wide) cy+=(H-h*.39-cy)*ease(p,.8,1);
  return {cx,cy,h,w:h*.8};
}
function drawHero(p,time,stageTop){
  const q=ease(p,.12,.34);
  headEl.style.opacity=1-q; headEl.style.transform=`translate3d(0,${-q*90}px,0)`; headEl.style.visibility=q>.99?'hidden':'visible';
  say.style.visibility=p>.36?'visible':'hidden';
  const s=clamp((p-.40)/.42)*(sayW.length+5);
  sayW.forEach((w,i)=>{const k=calm?(p>.36?1:0):clamp((s-i)/5); w.style.opacity=k; w.style.transform=`translateY(${(1-k)*26}px)`;});
  if(!ready){ fallback.style.opacity=1-.72*ease(p,.28,.44); return; }
  const L=layout(p), gold=Math.max(scene.base,calm?1:.27*(scene.base/.27)+ease(p,.02,.8)*.76);
  scene.torch+=((mouse.on&&p<.9?1:0)-scene.torch)*.06;
  gl.uniform2f(U.res,W*dpr,H*dpr); gl.uniform2f(U.ctr,L.cx*dpr,L.cy*dpr); gl.uniform2f(U.size,L.w*dpr,L.h*dpr);
  gl.uniform2f(U.mou,mouse.sx*dpr,(mouse.sy-stageTop)*dpr);
  gl.uniform1f(U.t,time/1000); gl.uniform1f(U.show,scene.show); gl.uniform1f(U.gold,gold); gl.uniform1f(U.torch,scene.torch);
  gl.uniform1f(U.cut,scene.cut+(calm?0:Math.sin(clamp((p-.26)/.2)*Math.PI)*.16));
  gl.uniform1f(U.veil,1-.55*ease(p,.36,.5)*(1-ease(p,.84,.99)));
  gl.uniform1f(U.foot,ease(p,.5,.9));
  gl.uniform1f(U.dim,1-ease(p,.32,.5)*.66);
  gl.drawArrays(gl.TRIANGLES,0,3);
}
/* dust */
const dust=$('#dust'), dx=dust.getContext('2d'), motes=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),r:.5+Math.random()*1.5,s:.2+Math.random()*.8,o:Math.random()*6}));
function drawDust(t){ dx.setTransform(dpr,0,0,dpr,0,0); dx.clearRect(0,0,W,H);
  for(const m of motes){ m.y-=m.s*.00055; if(m.y<-.02){m.y=1.02;m.x=Math.random()}
    const x=m.x*W+Math.sin(t/1900+m.o)*18, y=m.y*H; dx.globalAlpha=(.25+.45*Math.sin(t/900+m.o)**2)*m.s; dx.fillStyle=m.s>.62?'#e2aa4b':'#a9a8a3'; dx.beginPath(); dx.arc(x,y,m.r,0,7); dx.fill(); } }

/* ------------------------------------------------ words that light up */
const big=$('[data-words]'), bigW=words(big);
let litAt=-1;
function lightWords(){ if(calm) return; const r=big.getBoundingClientRect(); if(r.top===litAt||r.bottom<-H||r.top>H*2) return; litAt=r.top; const p=clamp((H*.86-r.top)/(r.height+H*.34))*(bigW.length+6); bigW.forEach((w,i)=>w.style.opacity=.17+.83*clamp((p-i)/6)); }

/* ------------------------------------------------ calculator */
const total=$('#total'), usd=n=>'$'+Math.round(n).toLocaleString('en-US');
function roll(el,str){ // digits are columns; they slide to the new value
  const cur=[...el.children], sig=str.replace(/\d/g,'0');
  if(el.dataset.sig!==sig){ el.dataset.sig=sig; const old=cur.filter(c=>c.classList.contains('n')).map(c=>c.dataset.v).reverse();
    const cells=[...str].map(ch=>{const b=document.createElement('b'); if(/\d/.test(ch)){b.className='n';const s=document.createElement('span');for(let i=0;i<10;i++){const d=document.createElement('i');d.textContent=i;s.append(d)}b.append(s);} else b.textContent=ch; return b});
    el.replaceChildren(...cells); cells.filter(c=>c.className).reverse().forEach((c,i)=>{c.dataset.v=old[i]||0;c.firstChild.style.transform=`translateY(-${c.dataset.v}em)`}); el.offsetWidth; }
  [...str].forEach((ch,i)=>{ if(/\d/.test(ch)){const c=el.children[i]; c.dataset.v=ch; c.firstChild.style.transform=`translateY(-${ch}em)`; c.firstChild.style.transitionDelay=(i*24)+'ms';} });
}
const bars=$('#bars'); for(let i=0;i<12;i++){const b=document.createElement('i');b.style.setProperty('--i',i);bars.append(b)}
let priced=calm, say2;
function price(){
  const v=['people','hours','rate','share'].map(k=>{const f=$('#f-'+k); f.style.setProperty('--p',((f.value-f.min)/(f.max-f.min)*100)+'%'); return +f.value});
  $('#o-people').textContent=v[0]; $('#o-hours').textContent=v[1]; $('#o-rate').textContent='$'+v[2]; $('#o-share').textContent=v[3]+'%';
  const year=v[0]*v[1]*48*v[2]; $('#cap').textContent=usd(year*v[3]/100); $('#m1').textContent=usd(year/12); $('#m12').textContent=usd(year);
  if(!priced) return roll(total,usd(year).replace(/\d/g,'0'));
  roll(total,usd(year)); clearTimeout(say2); say2=setTimeout(()=>$('#total-sr').textContent=usd(year)+' a year',500);
  const scale=[1e3,2.5e3,5e3,1e4,2.5e4,5e4,1e5,2.5e5,5e5,1e6,2.5e6,5e6,1e7,3e7].find(s=>s>=year);
  [...bars.children].forEach((b,i)=>b.style.transform=`scaleY(${Math.max(.012,year*(i+1)/12/scale)})`);
}
$$('.slab input').forEach(f=>f.addEventListener('input',price));
[...bars.children].forEach(b=>b.style.transform='scaleY(.012)'); price();
new IntersectionObserver((e,o)=>{ if(e[0].isIntersecting){priced=true;price();o.disconnect()} },{threshold:.35}).observe($('.answer'));
/* torn stone edge */
{ const pts=[], rnd=i=>{const s=Math.sin(i*127.1)*43758.5453;return s-Math.floor(s)}; const N=34;
  for(let i=0;i<=N;i++) pts.push(`${i/N*100}% ${Math.round(rnd(i)*34)}px`);
  for(let i=N;i>=0;i--) pts.push(`${i/N*100}% calc(100% - ${Math.round(rnd(i+90)*34)}px)`);
  $('.slab').style.clipPath=`polygon(${pts.join(',')})`; }

/* ------------------------------------------------ stepped scenes */
if(!calm) $$('#figs figure').forEach(f=>{ const im=$('img',f), build=()=>{ const N=14; f.classList.add('ok'); for(let i=0;i<N;i++){const s=document.createElement('i');s.className='strip';s.style.cssText=`top:${i/N*100}%;height:${100/N+.12}%;background-image:url(${f.dataset.src});background-position:0 ${i/(N-1)*100}%;--i:${i};--x:${(i%2?1:-1)*(7+(i*37%13))}`; s.style.backgroundSize=`100% ${N*100}%`; f.append(s)}
  const [x,y]=f.dataset.spot.split(','), g=document.createElement('i'); g.className='spot'; g.style.left=x+'%'; g.style.top=y+'%'; f.append(g); }; if(im.complete&&im.naturalWidth) build(); else im.addEventListener('load',build,{once:true}); });
const steps=$$('.steps').map(sec=>({sec,n:+sec.dataset.steps,i:-1,panels:$$('article',sec),btns:$$('button[data-i]',sec),figs:$$('#figs figure',sec)}));
steps.forEach(s=>s.btns.forEach(b=>b.addEventListener('click',()=>go(top(s.sec)+(s.sec.offsetHeight-H)*((+b.dataset.i+.5)/s.n)))));
const carve=$$('#carve img'), chisel=$('#carve .chisel'), ticks=$('#ticks');
carve.forEach(c=>c.addEventListener('error',()=>c.style.visibility='hidden'));
function stepScenes(){ if(calm) return; for(const s of steps){ const r=s.sec.getBoundingClientRect(); if(r.bottom<-H||r.top>H*2) continue;
  const p=clamp(-r.top/(r.height-H)), i=Math.min(s.n-1,Math.floor(p*s.n));
  if(i!==s.i){ s.i=i; [s.panels,s.btns,s.figs].forEach(l=>l.forEach((e,k)=>e.classList.toggle('on',k===i))); s.btns.forEach((b,k)=>b.setAttribute('aria-pressed',k===i)); }
  if(s.sec.id==='path'){ let edge=0, on=0;
    for(let k=1;k<4;k++){ const w=ease(p*4,k-.3,k+.2); carve[k].style.clipPath=`inset(0 0 ${(1-w)*100}% 0)`; if(w>.002&&w<.998){edge=w;on=1} }
    chisel.style.top=edge*100+'%'; chisel.style.opacity=on; ticks.style.setProperty('--p',clamp(p*1.02)); }
} }

/* ------------------------------------------------ rule drawings */
const NS='http://www.w3.org/2000/svg';
{ const d=document.createElementNS(NS,'svg'); d.setAttribute('width',0);d.setAttribute('height',0);d.style.position='absolute';d.innerHTML='<radialGradient id="halo"><stop stop-color="#ffd98f" stop-opacity=".75"/><stop offset="1" stop-color="#e2aa4b" stop-opacity="0"/></radialGradient>'; document.body.append(d); }
const ring=Array.from({length:7},(_,i)=>{const a=i/7*6.2832-1.57;return [160+78*Math.cos(a),100+78*Math.sin(a)]});
const ART={
 owner:{d:[...ring.map(([x,y])=>['l',`M${x-9} ${y}a9 9 0 1 0 18 0a9 9 0 1 0-18 0`]),...ring.map(([x,y])=>['l q',`M${160+(x-160)*.84} ${100+(y-100)*.84}L${160+(x-160)*.30} ${100+(y-100)*.30}`])],go:['l g','M20 186C70 190 96 150 116 128S150 108 160 100']},
 loop:{d:[['l q','M284 164V60l24 10-24 10']],go:['l','M160 26a74 74 0 1 1-.1 0'],loop:true},
 coin:{d:[['l','M224 62h64v64h-64zM240 82h32M240 94h32M240 106h18'],['l g','M197 83l13 11-13 11']],go:['l g','M84 46a48 48 0 1 1-.1 0M132 94h78'],text:['$',84,112]},
 curve:{d:[['l','M40 16V176H300'],['l q','M34 136h12M34 96h12M34 56h12'],['l q','M46 158q24-8 48 0t48 0 48 0 48 0 48-2',1]],go:['l g','M96 158C170 158 220 120 274 34']}
};
const arts=$$('#rules svg').map(svg=>{ const a=ART[svg.dataset.d], mk=(t,at)=>{const e=document.createElementNS(NS,t);for(const k in at)e.setAttribute(k,at[k]);svg.append(e);return e};
  const base=a.d.map(([c,d,dots])=>{const e=mk('path',{class:c,d});if(dots)e.setAttribute('stroke-dasharray','1 8');return dots?null:e}).filter(Boolean), run=mk('path',{class:a.go[0],d:a.go[1]});
  const text=a.text&&mk('text',{x:a.text[1],y:a.text[2]}); if(text) text.textContent=a.text[0];
  const halo=mk('circle',{class:'halo',r:20}), dot=mk('circle',{class:'dot',r:4.5}), len=run.getTotalLength(), S={p:1};
  const put=()=>{const q=run.getPointAtLength(len*S.p);[halo,dot].forEach(c=>{c.setAttribute('cx',q.x);c.setAttribute('cy',q.y)});run.style.strokeDasharray=len;run.style.strokeDashoffset=len*(1-S.p)}; put();
  let tl; const play=()=>{ if(calm||!hasG) return; tl&&tl.kill(); base.forEach(e=>{const l=e.getTotalLength();e.style.strokeDasharray=l;e.style.strokeDashoffset=l}); S.p=0; put();
    tl=gsap.timeline().to(base,{strokeDashoffset:0,duration:.9,stagger:.05,ease:'power2.inOut'});
    if(text) tl.fromTo(text,{opacity:0},{opacity:1,duration:.7},.2);
    if(a.loop){ tl.to(S,{p:1,duration:1.6,ease:'power1.inOut',onUpdate:put},.3); const o={p:0}; tl.to(o,{p:1,duration:3.4,ease:'none',repeat:-1,onUpdate(){const q=run.getPointAtLength(len*o.p);[halo,dot].forEach(c=>{c.setAttribute('cx',q.x);c.setAttribute('cy',q.y)})}}); }
    else tl.to(S,{p:1,duration:1.8,ease:'power3.inOut',onUpdate:put},.55); };
  const li=svg.parentNode; if(fine) li.addEventListener('mouseenter',()=>{ if(tl&&(!tl.isActive()||a.loop)) play(); });
  return {svg,play,pause:v=>tl&&a.loop&&(v?tl.play():tl.pause()),seen:false}; });
const artIO=new IntersectionObserver(es=>es.forEach(e=>{const a=arts.find(x=>x.svg===e.target); if(e.isIntersecting&&!a.seen){a.seen=true;a.play()} else a.pause(e.isIntersecting)}),{threshold:.45});
arts.forEach(a=>artIO.observe(a.svg));

/* headings rise in, only if below the fold when the page loads */
if(hasG&&!calm){ const io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; io.unobserve(e.target); gsap.fromTo(e.target,{y:46,opacity:0},{y:0,opacity:1,duration:1.3,ease:'expo.out',clearProps:'transform'}); }),{rootMargin:'0px 0px -8% 0px'});
  $$('.slab .ask>h2,.slab .ask>p,#rules h2,#rules li p,.aside,#contact h2,#contact .in>p').forEach(e=>io.observe(e)); }

/* ------------------------------------------------ the vein */
const vein=$('#vein'), vx=vein.getContext('2d'); let pts=[], docH=0;
// x where the gold seam of the bust leaves the hero, so the page vein continues it
const SEAM=[[.10,.5],[.27,.345],[.35,.375],[.46,.45],[.6,.495],[.72,.52],[.8,.565],[.88,.6]];
function seamX(){ if(calm) return W*.5; const L=layout(1), v=clamp((H-L.cy)/L.h+.5,.1,.88); let i=1; while(i<SEAM.length-1&&SEAM[i][0]<v) i++; const [a,x]=SEAM[i-1],[b,z]=SEAM[i]; return L.cx+(x+(z-x)*(v-a)/(b-a)-.5)*L.w; }
function buildVein(){
  const at=(s,f=0)=>{const e=$(s);return top(e)+e.offsetHeight*f}, L=Math.min(W*(W>900?.028:.02),40), R=W-L, wide=W>900;
  const hb=at('.hero',1), look=at('#look'), rules=at('#rules'), path=at('#path'), door=$('#door').getBoundingClientRect(), dt=door.top+scrollY;
  const k=[[seamX(),hb],[seamX()+8,hb+H*(wide?.09:.04)],[R,at('#intro')+H*(wide?.24:.15)],[R,at('#price')-H*.16],[L,at('#price')-10],[L,look-H*.26],[R,look-H*.02],[R,rules+H*.03],[L,rules+H*.28],[L,path-H*.24],[R,path-H*.03],[R,at('#contact')+H*.01],[W*.5,dt+door.height*.22],[W*.5,dt+door.height*.6]];
  let s=7; const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647-.5};
  pts=[k[0]];
  for(let i=1;i<k.length;i++){ const [ax,ay]=k[i-1],[bx,by]=k[i], len=Math.hypot(bx-ax,by-ay), n=Math.max(2,Math.round(len/30)), side=Math.abs(bx-ax)<30;
    for(let j=1;j<=n;j++){ const t=j/n, amp=j===n?0:side?13:34, e=side?t:t; pts.push([ax+(bx-ax)*e+rnd()*amp,Math.max(pts[pts.length-1][1]+.5,ay+(by-ay)*t+rnd()*amp*(side?.6:.95))]); } }
}
let headY=0, drawn='';
function drawVein(t){
  const key=scrollY+'|'+Math.round(headY*4)+'|'+W+'|'+V+'|'+docH; if(key===drawn) return; drawn=key;
  vx.setTransform(dpr,0,0,dpr,0,0); vx.clearRect(0,0,W,V+1); if(!pts.length) return;
  const y0=scrollY, end=calm?1e9:headY; let a=0; while(a<pts.length-1&&pts[a+1][1]<y0-60) a++;
  if(pts[a][1]>y0+V+60) return; let z=a; while(z<pts.length-1&&pts[z][1]<y0+V+60) z++;
  vx.lineJoin='round'; vx.lineCap='round';
  vx.beginPath(); for(let i=a;i<=z;i++) vx.lineTo(pts[i][0],pts[i][1]-y0); vx.strokeStyle='rgba(143,142,138,.20)'; vx.lineWidth=1; vx.stroke();
  let hx=null; vx.beginPath(); for(let i=a;i<=z;i++){ const [x,y]=pts[i]; if(y<=end){vx.lineTo(x,y-y0);continue} const p=pts[Math.max(i-1,0)], f=clamp((end-p[1])/(y-p[1]||1)); if(end>=p[1]&&i>0){hx=[p[0]+(x-p[0])*f,end-y0]; vx.lineTo(...hx)} break; }
  vx.strokeStyle='rgba(226,170,75,.13)'; vx.lineWidth=W>900?9:5; vx.stroke(); vx.strokeStyle='#d49a3c'; vx.lineWidth=W>900?2:1.4; vx.stroke();
  if(hx){ const r=(W>900?26:17)+3*Math.sin(t/260), g=vx.createRadialGradient(hx[0],hx[1],0,hx[0],hx[1],r); g.addColorStop(0,'rgba(255,240,205,1)'); g.addColorStop(.13,'rgba(255,214,138,.9)'); g.addColorStop(.3,'rgba(226,170,75,.32)'); g.addColorStop(1,'rgba(226,170,75,0)'); vx.fillStyle=g; vx.beginPath(); vx.arc(hx[0],hx[1],r,0,7); vx.fill(); }
}

/* ------------------------------------------------ pointer */
mouse.sx=mouse.x; mouse.sy=mouse.y; const spark=$('#spark'), door=$('#door');
if(fine&&!calm){ addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;mouse.on=true;spark.style.opacity=1},{passive:true}); document.documentElement.addEventListener('pointerleave',()=>{mouse.on=false;spark.style.opacity=0});
  let over=false; addEventListener('pointerover',e=>{ const o=!!e.target.closest('a,button,input,label'); if(o!==over&&mouse.on){over=o; hasG&&gsap.to(spark,{'--s':o?0:1,opacity:o?0:1,duration:.3});} });
  $$('[data-magnet]').forEach(b=>{ b.addEventListener('pointermove',e=>{const r=b.getBoundingClientRect();hasG&&gsap.to(b,{x:(e.clientX-r.left-r.width/2)*.28,y:(e.clientY-r.top-r.height/2)*.38,duration:.5,ease:'power3.out'})}); b.addEventListener('pointerleave',()=>hasG&&gsap.to(b,{x:0,y:0,duration:.9,ease:'elastic.out(1,.4)'})); }); }

/* ------------------------------------------------ one loop for everything */
function size(){ W=document.documentElement.clientWidth; H=stage.clientHeight||innerHeight; if(calm) H=innerHeight; V=Math.max(vein.clientHeight,innerHeight); dpr=Math.min(devicePixelRatio||1,1.75);
  [bust,dust,vein].forEach(c=>{ const w=Math.round(W*dpr), h=Math.round((c===vein?V:H)*dpr); if(c.width!==w||c.height!==h){c.width=w;c.height=h} }); if(gl) gl.viewport(0,0,bust.width,bust.height); headTop=headEl.offsetTop; drawn=''; docH=document.documentElement.scrollHeight; buildVein(); }
const header=$('#head'), links=$$('#nav a'), secs=links.map(a=>$(a.getAttribute('href'))); let last=scrollY;
function frame(t){
  if(lenis) lenis.raf(t);
  mouse.sx+=(mouse.x-mouse.sx)*.12; mouse.sy+=(mouse.y-mouse.sy)*.12;
  const y=scrollY, hr=hero.getBoundingClientRect();
  if(hr.bottom>0&&!calm){ drawHero(clamp(-hr.top/(hr.height-H)),t,Math.min(Math.max(hr.top,0),hr.bottom-H)); drawDust(t); }
  lightWords(); stepScenes();
  headY+=(y+H*.64-headY)*(Math.abs(y+H*.64-headY)>H*2?1:.14); drawVein(t);
  if(mouse.on) spark.style.transform=`translate3d(${mouse.sx+(mouse.x-mouse.sx)*.5}px,${mouse.sy+(mouse.y-mouse.sy)*.5}px,0)`;
  const d=door.getBoundingClientRect(); if(d.top<H){ const wander=!mouse.on&&!calm, still=calm; door.style.setProperty('--mx',(still?W*.5:wander?W*(.5+.05*Math.sin(t/1600)):mouse.sx)+'px'); door.style.setProperty('--my',(still||wander?d.height*.52:mouse.sy-d.top)+'px'); }
  header.classList.toggle('past',hr.bottom<90); const sl=secs[0].getBoundingClientRect(); header.classList.toggle('light',sl.top<40&&sl.bottom>70);
  if(Math.abs(y-last)>6){ header.classList.toggle('off',y>last&&y>H*.6&&!nav.classList.contains('open')); last=y;
    links.forEach((a,i)=>{const r=secs[i].getBoundingClientRect();a.classList.toggle('on',r.top<H*.5&&r.bottom>H*.5)}); }
  requestAnimationFrame(frame);
}
new ResizeObserver(()=>{ if(document.documentElement.scrollHeight!==docH||document.documentElement.clientWidth!==W) size(); }).observe(document.body);
addEventListener('resize',size); size(); headY=scrollY; document.fonts&&document.fonts.ready.then(size);
initGL(); requestAnimationFrame(frame);
}
