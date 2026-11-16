/* HUB 4 — Cinematic OS.
 * Progressive enhancement: existing authentication, resources and task data are not modified.
 * Sound is opt-in, battle is a self-contained game, and 3D loads only when requested.
 */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer=window.matchMedia("(pointer:fine)");
const K="sellerpro.hub.cinematic.v4";
const A="sellerpro.hub.achievements.v4";
const palettes={
  original:{name:"Original",accent:"#ff9900",bg:"#081321"},
  amazon:{name:"Operação Laranja",accent:"#ff9900",bg:"#090f18"},
  polar:{name:"Azul Ártico",accent:"#44caff",bg:"#07192c"},
  cyber:{name:"Cyber Roxo",accent:"#b79bff",bg:"#100d28"},
  mint:{name:"Armazém Menta",accent:"#68e3b6",bg:"#081d1c"},
  magma:{name:"Pôr do Sol",accent:"#ff7050",bg:"#220e1b"},
  bright:{name:"Branco Premium",accent:"#ef8b2f",bg:"#edf4fb"}
};
const defaultPrefs={palette:"original",accent:"#ff9900",bg:"#081321",intensity:"intense",sound:false,volume:32,companion:false,glow:70,particle:true,start3d:false};
const achievements={
  explorer:{icon:"fa-compass",title:"Explorador",detail:"Visitou o universo 3D",xp:60},
  navigator:{icon:"fa-wand-magic-sparkles",title:"Viagem Estelar",detail:"Usou um portal entre módulos",xp:35},
  custom:{icon:"fa-palette",title:"Sua identidade",detail:"Personalizou as cores do HUB",xp:40},
  battle:{icon:"fa-trophy",title:"Campeão Probot",detail:"Venceu uma batalha amistosa",xp:100},
  buddy:{icon:"fa-robot",title:"Dupla Dinâmica",detail:"Conversou com o mascote",xp:20},
  halfway:{icon:"fa-list-check",title:"Meia missão",detail:"Concluiu metade da rotina",xp:65},
  daily:{icon:"fa-crown",title:"Lenda da Operação",detail:"Concluiu toda a rotina",xp:120},
  secret:{icon:"fa-star",title:"Código Secreto",detail:"Descobriu o easter egg",xp:90}
};
function load(key,def){try{const raw=localStorage.getItem(key),v=raw?JSON.parse(raw):null;return v&&typeof v==="object"?v:def;}catch{return def;}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v));}catch{}}
let prefs={...defaultPrefs,...load(K,{})};
let earned=load(A,{});
let busy=false;
let portal=null, settings=null, backdrop=null, battle=null, world=null, companion=null, companionTalk=null;
let worldAPI=null, worldLoading=false, worldOpen=false, announcerTimer=0, companionTimer=0;
let ac=null, sparks=[],sparksRaf=0,fxCanvas=null,fxCtx=null,playerX=0,playerY=0;
let soundEnabled=false;
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const isReduced=()=>reduced.matches||prefs.intensity==="off";
const activeFX=()=>!isReduced()&&document.visibilityState==="visible";
const html=(s)=>String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function toast(message,icon="fa-sparkles"){
  const stack=$("#fxToastStack");if(!stack)return;
  const t=el("div","fx-toast");
  const i=el("i","fa-solid "+icon);i.setAttribute("aria-hidden","true");
  t.append(i,el("span","",message));stack.append(t);
  setTimeout(()=>{t.style.opacity="0";t.style.transition="opacity .25s";setTimeout(()=>t.remove(),270);},3500);
}
function xpScore(){return Object.keys(achievements).reduce((sum,k)=>sum+(earned[k]?achievements[k].xp:0),0);}
function paintXp(){
  const score=xpScore(),level=1+Math.floor(score/200),inLevel=score%200;
  const text=$("#fxXpLabel"),track=$("#fxXpFill"),meta=$("#fxXpMeta"),count=$("#fxAchievementsCount");
  if(text)text.textContent="NÍVEL "+level+" • "+score+" XP";
  if(track)track.style.setProperty("--fx-xp",(inLevel/200*100)+"%");
  if(meta)meta.textContent="Próximo nível: "+(200-inLevel)+" XP";
  if(count)count.textContent=Object.keys(achievements).filter(k=>earned[k]).length+"/"+Object.keys(achievements).length;
  if(world)world.dispatchEvent(new CustomEvent("fx:xp",{detail:{score,level}}));
}
function unlock(id){
  const data=achievements[id];if(!data||earned[id])return;
  earned[id]=Date.now();save(A,earned);paintXp();
  toast("Conquista desbloqueada: "+data.title+" • +"+data.xp+" XP","fa-trophy");
  if(activeFX())burst(innerWidth/2,Math.min(100,innerHeight/3),30,["#ffad50","#fff0b7","#70e1df"]);
  sound("win");
}
function sound(kind){
  if(!prefs.sound)return;
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!ac)ac=new Audio();
    if(ac.state==="suspended")ac.resume();
    const now=ac.currentTime;
    const sequences={
      click:[[610,.05],[860,.08]],
      portal:[[230,.12],[390,.13],[690,.18]],
      blast:[[94,.14],[160,.13],[270,.09]],
      win:[[450,.11],[660,.12],[880,.13],[1180,.21]],
      damage:[[260,.12],[190,.2]],
      robot:[[740,.065],[960,.09]]
    };
    const seq=sequences[kind]||sequences.click;
    seq.forEach(([hz,length],index)=>{
      const osc=ac.createOscillator(),gain=ac.createGain(),start=now+index*(kind==="portal"?.1:.065);
      osc.type=kind==="blast"?"sawtooth":kind==="damage"?"triangle":"sine";
      osc.frequency.setValueAtTime(hz,start);
      if(kind==="blast")osc.frequency.exponentialRampToValueAtTime(Math.max(28,hz/2),start+length);
      const volume=(prefs.volume/100)*.055;
      gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.009);
      gain.gain.exponentialRampToValueAtTime(.0001,start+length);
      osc.connect(gain);gain.connect(ac.destination);osc.start(start);osc.stop(start+length+.01);
    });
  }catch{} // graceful fallback, no audio needed for function
}
function hexToRgb(v){
  const h=/^#[0-9a-fA-F]{6}$/.test(v)?v:"#ff9900";
  return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
}
function mix(a,b,ratio){const ca=hexToRgb(a),cb=hexToRgb(b);return "#"+ca.map((x,i)=>Math.round(x*(1-ratio)+cb[i]*ratio).toString(16).padStart(2,"0")).join("");}
function bright(v){const [r,g,b]=hexToRgb(v);return .2126*r+.7152*g+.0722*b>169;}
function applyPrefs(){
  document.body.classList.remove("fx-off","fx-low","fx-intense");
  document.body.classList.add(prefs.intensity==="off"?"fx-off":prefs.intensity==="low"?"fx-low":"fx-intense");
  const on=prefs.palette!=="original";
  const keys=["--orange","--orange-2","--orange-soft","--bg","--bg-2","--surface","--surface-2","--surface-3","--text","--muted","--soft","--border","--border-strong"];
  keys.forEach(k=>document.body.style.removeProperty(k));
  const accent=/^#[0-9a-f]{6}$/i.test(prefs.accent)?prefs.accent:"#ff9900";
  const bg=/^#[0-9a-f]{6}$/i.test(prefs.bg)?prefs.bg:"#081321";
  const light=bright(bg);
  if(on){
    const base=(k,val)=>document.body.style.setProperty(k,val);
    base("--orange",accent);
    base("--orange-2",light?mix(accent,"#4d2710",.20):mix(accent,"#ffffff",.36));
    base("--orange-soft","rgba("+hexToRgb(accent).join(",")+",.13)");
    base("--bg",bg);
    base("--bg-2",mix(bg,light?"#c5d5e8":"#1d3957",.14));
    base("--surface",mix(bg,light?"#ffffff":"#304b66",light?.88:.24));
    base("--surface-2",mix(bg,light?"#ffffff":"#365775",light?.6:.35));
    base("--surface-3",mix(bg,light?"#ffffff":"#50708d",light?.4:.45));
    base("--text",light?"#122239":"#f6f8ff");
    base("--muted",light?"#52667f":"#a7b8ca");
    base("--soft",light?"#6c8196":"#7891a9");
    base("--border",light?"rgba(41,64,93,.16)":"rgba(161,194,221,.15)");
    base("--border-strong","rgba("+hexToRgb(accent).join(",")+",.43)");
  }
  document.documentElement.style.setProperty("--fx-primary",accent);
  document.documentElement.style.setProperty("--fx-glow",String(clamp(prefs.glow/100,0,1)));
  if(companion)companion.classList.toggle("is-hidden",!prefs.companion||worldOpen);
  const s=$("#fxFxSound");if(s)s.checked=Boolean(prefs.sound);
  prefs.companion=false;
  const gl=$("#fxGlow");if(gl)gl.value=String(prefs.glow);
  const co=$("#fxFxConfetti");if(co)co.checked=Boolean(prefs.particle);
  const st=$("#fxStart3d");if(st)st.checked=Boolean(prefs.start3d);
  const vol=$("#fxVolume");if(vol)vol.value=String(prefs.volume);
  const lvl=$("#fxIntensity");if(lvl)lvl.value=prefs.intensity;
  const accentEl=$("#fxAccent"),bgEl=$("#fxBg");
  if(accentEl)accentEl.value=accent;
  if(bgEl)bgEl.value=bg;
  $$(".fx-preset").forEach(p=>p.setAttribute("aria-pressed",String(p.dataset.palette===prefs.palette)));
  window.dispatchEvent(new CustomEvent("sellerpro:fx-theme",{detail:{accent,bg,light,glow:prefs.glow}}));
}
function persist(){save(K,prefs);applyPrefs();}
function initShell(){
  const top=$(".topbar");
  const topTarget=$("#ccOpenAssistantTop")||$("#openWhatsNew");
  if(top&&topTarget){
    const bar=el("div","fx-top-actions");
    bar.innerHTML='<button class="fx-top-button fx-world-cta" id="fxEnterWorld" type="button" title="Entrar no escritório 3D"><i class="fa-solid fa-cube"></i><span>Explorar 3D</span><span class="fx-tiny">NOVO</span></button>'+

      '<button class="fx-top-button" id="fxPersonalize" type="button" title="Personalizar HUB"><i class="fa-solid fa-sliders"></i><span>Personalizar</span></button>';
    top.insertBefore(bar,topTarget);
  }
  const xp=el("div","fx-xp-line");
  xp.innerHTML='<span class="fx-xp-label"><i class="fa-solid fa-bolt"></i><strong id="fxXpLabel">NÍVEL 1 • 0 XP</strong></span>'+
    '<div class="fx-xp-track" aria-label="Progresso até o próximo nível"><span id="fxXpFill"></span></div>'+
    '<span class="fx-xp-meta" id="fxXpMeta">Complete missões para ganhar XP</span>'+
    '<button type="button" class="fx-achievements" id="fxAchievementsBtn"><i class="fa-solid fa-trophy"></i><span id="fxAchievementsCount">0/8</span> conquistas</button>';
  const home=$("#cc-home");
  if(home)home.prepend(xp);
  const atmo=el("div","fx-atmosphere fx-decorative");
  atmo.setAttribute("aria-hidden","true");
  for(let i=0;i<18;i++){
    const s=el("span","fx-star"+(i%4===0?" orange":""));
    s.style.left=(6+(i*37)%90)+"%";s.style.top=(5+(i*43)%85)+"%";s.style.animationDelay=(i*.59)+"s";s.style.setProperty("--dur",(3+i%7)+"s");
    atmo.append(s);
  }
  document.body.prepend(atmo);
  const label=el("div","fx-orbit-label","SELLER PRO • COMANDO OPERACIONAL • FX 4.0");
  document.body.append(label);
  const layer=el("div","fx-portal");layer.id="fxPortal";layer.setAttribute("aria-hidden","true");
  layer.innerHTML='<div class="fx-portal-grid"></div><div class="fx-portal-vortex"><div class="fx-portal-core"></div></div>'+
    '<div class="fx-portal-flight"><span class="fx-portal-face"></span></div>'+
    '<div class="fx-wipe"><div class="fx-wipe-panel left"></div><div class="fx-wipe-panel right"></div><div class="fx-wipe-scanline"></div></div>'+
    '<div class="fx-portal-text"><small>SELLER PRO • TRANSIÇÃO DE MÓDULO</small><strong id="fxPortalTitle">ABRINDO MÓDULO...</strong></div>'+
    '<div class="fx-wipe-label">OPERAÇÃO CONECTADA</div>'+
    '<div class="fx-portal-chart">'+[35,67,52,88,60,97,76].map((v,i)=>'<i style="--h:'+v+'px;--d:'+i*.055+'s"></i>').join("")+'</div>'+
    '<div class="fx-portal-tickets">'+Array.from({length:7},(_,i)=>'<div class="fx-ticket" style="--x:'+(8+i*13)+'%;--y:'+(17+(i*29)%58)+'%;--d:'+(i*.06)+'s;--rot:'+(i%2?'-14':'12')+'deg"><i class="fa-regular fa-file-lines"></i> Ticket #'+(1200+i*73)+'</div>').join("")+'</div>';
  document.body.append(layer);portal=layer;
  const toastStack=el("div","fx-toast-stack");toastStack.id="fxToastStack";toastStack.setAttribute("role","status");document.body.append(toastStack);
  const c=el("canvas");c.id="fxParticles";c.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:9992;pointer-events:none";document.body.append(c);fxCanvas=c;fxCtx=c.getContext("2d");
}
function canvasResize(){
  if(!fxCanvas||!fxCtx)return;
  const dpr=Math.min(devicePixelRatio||1,1.7);
  fxCanvas.width=Math.round(innerWidth*dpr);fxCanvas.height=Math.round(innerHeight*dpr);
  fxCtx.setTransform(dpr,0,0,dpr,0,0);
}
function burst(x,y,count=28,colors=["#ffad3d","#ff7045","#ffffff"]){
  if(!activeFX()||!prefs.particle||!fxCtx)return;
  const limit=innerWidth<650?Math.floor(count*.6):count;
  for(let i=0;i<limit;i++){
    const angle=Math.PI*2*i/limit+Math.random()*.34,vel=2+Math.random()*7;
    sparks.push({x,y,vx:Math.cos(angle)*vel,vy:Math.sin(angle)*vel-1.5,alpha:1,age:0,max:32+Math.random()*24,size:2+Math.random()*4,col:colors[i%colors.length]});
  }
  if(!sparksRaf)sparksRaf=requestAnimationFrame(drawSparks);
}
function drawSparks(){
  sparksRaf=0;if(!fxCtx)return;
  fxCtx.clearRect(0,0,innerWidth,innerHeight);
  sparks=sparks.filter(s=>s.age++<s.max);
  for(const s of sparks){
    s.x+=s.vx;s.y+=s.vy;s.vy+=.12;s.vx*=.992;s.alpha=Math.max(0,1-s.age/s.max);
    fxCtx.globalAlpha=s.alpha;fxCtx.fillStyle=s.col;fxCtx.fillRect(s.x,s.y,s.size,s.size);fxCtx.globalAlpha=1;
  }
  if(sparks.length&&activeFX())sparksRaf=requestAnimationFrame(drawSparks);
  else {sparks=[];fxCtx.clearRect(0,0,innerWidth,innerHeight);}
}
function kinetic(){
  if(isReduced())return;
  const nodes=Array.from(document.querySelectorAll(".cc-intro h1 span"));
  nodes.forEach(node=>{
    if(node.dataset.fxKinetic)return;
    const str=node.textContent;
    node.dataset.fxKinetic="1";node.setAttribute("aria-label",str);node.textContent="";
    Array.from(str).forEach((ch,i)=>{
      const s=el("span","fx-kinetic-letter",ch===" "?"\u00a0":ch);
      s.setAttribute("aria-hidden","true");s.style.setProperty("--delay",(i*.055)+"s");
      node.append(s);
    });
  });
}
function moduleKind(target){
  const link=target.closest("a[href]");
  const href=(link?link.getAttribute("href"):"")||"";
  const text=(target.closest(".hub-card")?.querySelector("h3")?.textContent||target.dataset?.fxModule||target.textContent||"").toLowerCase();
  if(/ads|campanha|publicidade/.test(href+" "+text))return {kind:"ads",label:"ADS • Análises e gráficos"};
  if(/ares|chamad|ticket/.test(href+" "+text))return {kind:"ares",label:"ARES • Central de chamados"};
  if(/estoque|fba/.test(href+" "+text))return {kind:"stock",label:"Logística • Estoque"};
  if(/seller|treinamento|alunos/.test(href+" "+text))return {kind:"sellers",label:"Sellers • Ecossistema"};
  if(/day|checklist|rotina/.test(href+" "+text)||target.dataset.ccView==="day")return {kind:"day",label:"Checklist • Missões do dia"};
  return {kind:"general",label:"Conectando seu próximo módulo"};
}
function runPortal(target,done){
  if(busy){return;}
  if(isReduced()){done();return;}
  busy=true;
  const {kind,label}=moduleKind(target||document.body);
  portal.className="fx-portal is-active type-"+kind;
  $("#fxPortalTitle").textContent=label;
  sound("portal");
  const button=target?.getBoundingClientRect();
  /* Transição discreta sem elementos cobrindo o HUB. */
  if(activeFX())burst(innerWidth/2,innerHeight/2,55,kind==="ads"?["#6fffea","#f9c45a","#79caff"]:["#ffa841","#8ed5ff","#e4bdff"]);
  setTimeout(()=>{
    try{done();}finally{
      setTimeout(()=>{
        portal.className="fx-portal";
        busy=false;
        if(!worldOpen&&prefs.companion)respawnCompanion();
      },180);
    }
  },760);
}
function navigateWithPortal(target,handler){
  if(busy||!target)return false;
  if(isReduced()){handler();return true;}
  runPortal(target,handler);
  return true;
}
function bindNavigation(){
  const bypass=new WeakSet();
  // Capturing allows the portal to finish before legacy navigation handlers run.
  document.addEventListener("click",event=>{
    const origin=event.target.closest(".cc-tab,[data-cc-view],.cc-chat-message .cc-text-action,a[href]");
    if(origin&&bypass.has(origin)){bypass.delete(origin);return;}
    if(!event.isTrusted||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.defaultPrevented||busy||worldOpen)return;
    if(!origin||origin.closest(".brand"))return;
    if(origin.closest(".fx-settings,.fx-battle,.fx-world,.fx-panel-backdrop"))return;
    if(origin.closest(".cc-assistant-panel")&&!origin.matches(".cc-text-action"))return;
    // Keep external new tabs immediate, to preserve the user's click gesture.
    if(origin.tagName==="A"){
      const href=origin.getAttribute("href")||"";
      if(origin.target==="_blank"||href.startsWith("http")||href.startsWith("mailto:")||href.startsWith("tel:")||origin.hasAttribute("download"))return;
      if(href.startsWith("#")&&!["#topo","#acessos","#materiais","#sellerproia","#cc-day","#cc-library","#cc-home","#cc-games"].includes(href))return;
    }
    const isView=origin.classList.contains("cc-tab")||origin.hasAttribute("data-cc-view")||origin.matches("a[href^='#']");
    const isInternalLink=origin.tagName==="A" && /\.html(?:[?#].*)?$/i.test(origin.getAttribute("href")||"");
    const chatAction=Boolean(origin.closest(".cc-chat-message")&&origin.matches(".cc-text-action"));
    if(!(isView||isInternalLink||chatAction))return;
    event.preventDefault();event.stopImmediatePropagation();
    const finish=()=>{
      if(isInternalLink){
        const href=origin.getAttribute("href");
        window.location.assign(new URL(href,location.href).href);
      }else{
        bypass.add(origin);
        origin.click();
      }
    };
    navigateWithPortal(origin,finish);
    unlock("navigator");
  },true);
  // Decorative sparks on real button clicks, except when portals are busy.
  document.addEventListener("pointerdown",e=>{
    if(e.button!==0||isReduced()||worldOpen||busy)return;
    const control=e.target.closest("button,.chip,.nav-link,.hub-card a,.link");
    if(!control||control.closest(".fx-battle-backdrop,.fx-world"))return;
    const ripple=el("span","fx-ripple");ripple.style.left=e.clientX+"px";ripple.style.top=e.clientY+"px";document.body.append(ripple);
    setTimeout(()=>ripple.remove(),850);
    if(Math.random()<.12&&prefs.particle)burst(e.clientX,e.clientY,12);
  },{passive:true});
}
function physics(){
  if(!finePointer.matches)return;
  $$(".hub-card,.cc-home-module,.cc-stat").forEach(card=>{
    let frame=0;card.addEventListener("pointermove",e=>{
      if(!activeFX()||prefs.intensity==="low"||frame)return;
      const x=e.clientX,y=e.clientY;
      frame=requestAnimationFrame(()=>{
        frame=0;
        const r=card.getBoundingClientRect(),dx=clamp((x-r.left)/r.width*2-1,-1,1),dy=clamp((y-r.top)/r.height*2-1,-1,1);
        card.style.transform="perspective(900px) rotateX("+(-dy*5).toFixed(2)+"deg) rotateY("+(dx*5).toFixed(2)+"deg) translateY(-5px)";
        card.style.setProperty("--cc-card-x",((dx+1)*50)+"%");card.style.setProperty("--cc-card-y",((dy+1)*50)+"%");
      });
    },{passive:true});
    card.addEventListener("pointerleave",()=>{card.style.removeProperty("transform");});
    card.addEventListener("focusin",()=>{card.style.removeProperty("transform");});
  });
}
function initCompanion(){
  const heroActor=$("#ccBotActor");if(!heroActor)return;
  const shell=el("div","fx-companion is-left");shell.id="fxCompanion";
  const bot=heroActor.cloneNode(true);bot.removeAttribute("id");
  bot.classList.add("fx-companion-actor");bot.setAttribute("aria-label","Conversar com Probot companheiro");
  const sp=el("div","fx-companion-speech","Vamos explorar juntos?");
  shell.append(bot,sp);document.body.append(shell);companion=shell;companionTalk=sp;
  let x=18,y=innerHeight*.7;let previousX=x;
  function place(px,py){
    if(!companion||worldOpen)return;
    x=clamp(px,6,innerWidth-104);y=clamp(py,65,innerHeight-134);
    shell.style.left=x+"px";shell.style.top=y+"px";
    shell.classList.toggle("is-right",x>innerWidth*.57);
    shell.classList.toggle("is-left",x<=innerWidth*.57);
  }
  place(x,y);
  function takeStep(){
    if(!prefs.companion||worldOpen||busy||!activeFX()||document.querySelector(".fx-battle-backdrop.is-open"))return;
    const w=innerWidth,h=innerHeight;
    const drift=Math.round(Math.random()*170-85);
    const toward=(Math.random()<.25&&playerX)?playerX-75:x+drift;
    const targetY=Math.random()<.6?y+(Math.random()-.5)*100:h*.62+Math.random()*h*.17;
    place(toward,targetY);
  }
  companionTimer=setInterval(takeStep,3100);
  bot.addEventListener("click",()=>{
    const chat=$("#ccAssistantPanel"),fab=$("#ccAssistantFab");
    if(chat&&!chat.classList.contains("is-open")&&fab)fab.click();
    sayCompanion("Ei! Eu estou aqui quando precisar.",3000);
    unlock("buddy");sound("robot");
    if(activeFX())burst(x+35,y+35,15);
  });
  if(finePointer.matches){
    document.addEventListener("pointermove",event=>{
      playerX=event.clientX;playerY=event.clientY;
      if(!prefs.companion||worldOpen)return;
      const dx=clamp((playerX-(x+35))/240,-1,1),dy=clamp((playerY-(y+34))/150,-1,1);
      bot.style.setProperty("--cc-eye-x",(dx*4).toFixed(1)+"px");
      bot.style.setProperty("--cc-eye-y",(dy*2.3).toFixed(1)+"px");
    },{passive:true});
  }
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden)shell.classList.remove("is-flying");
  });
}
function sayCompanion(message,duration=3500){
  if(!companionTalk||!prefs.companion||worldOpen)return;
  companionTalk.textContent=message;companionTalk.classList.add("is-visible");
  clearTimeout(announcerTimer);
  announcerTimer=setTimeout(()=>companionTalk?.classList.remove("is-visible"),duration);
}
function flyCompanion(toX,toY,exit){
  if(!companion||!prefs.companion||isReduced())return;
  companion.classList.add("is-flying");
  companion.style.left=clamp(toX-40,0,innerWidth-85)+"px";
  companion.style.top=clamp(toY-40,0,innerHeight-100)+"px";
  if(exit)setTimeout(()=>{
    if(!companion)return;
    companion.style.left=(innerWidth+120)+"px";companion.style.top="-150px";
    companion.classList.add("is-hidden");
  },360);
}
function respawnCompanion(){
  if(!companion||!prefs.companion||worldOpen)return;
  companion.classList.remove("is-flying","is-hidden");
  companion.style.left="-90px";
  companion.style.top=clamp(innerHeight*.63,85,innerHeight-120)+"px";
  requestAnimationFrame(()=>setTimeout(()=>{
    if(!companion)return;companion.style.left="20px";sayCompanion("Voltei pelo portal! ✨",2000);
  },80));
}
function initPanels(){
  backdrop=el("div","fx-panel-backdrop");backdrop.id="fxPrefsBackdrop";document.body.append(backdrop);
  settings=el("aside","fx-settings");settings.id="fxSettings";
  settings.setAttribute("aria-label","Personalizar centro de comando");settings.setAttribute("aria-hidden","true");
  settings.setAttribute("inert","");
  const presets=Object.entries(palettes).map(([id,p])=>'<button class="fx-preset" type="button" data-palette="'+id+'" aria-pressed="false"><span class="fx-preset-color" style="--p-bg:'+p.bg+';--p-accent:'+p.accent+'"></span>'+html(p.name)+'</button>').join("");
  const trophy=Object.entries(achievements).map(([id,v])=>'<div class="fx-achievement" data-achievement="'+id+'"><i class="fa-solid '+v.icon+'"></i><div><strong>'+html(v.title)+'</strong><span>'+html(v.detail)+' • '+v.xp+' XP</span></div></div>').join("");
  settings.innerHTML='<div class="fx-panel-heading"><i class="fa-solid fa-palette"></i><div><strong>Seu HUB, suas regras.</strong><span>Identidade, cores e experiências</span></div><button class="fx-dismiss" id="fxSettingsClose" aria-label="Fechar personalização"><i class="fa-solid fa-xmark"></i></button></div>'+
   '<div class="fx-settings-scroll">'+
   '<section class="fx-group"><h3>01 • Temas e identidades</h3><p>Inspirado no universo visual de logística e marketplace: escolha sua combinação.</p><div class="fx-presets">'+presets+'</div></section>'+
   '<section class="fx-group"><h3>02 • Personalize as cores</h3><div class="fx-color-fields"><label class="fx-color-field"><input type="color" id="fxAccent" value="#ff9900"><span>Cor principal</span></label><label class="fx-color-field"><input type="color" id="fxBg" value="#081321"><span>Cor de fundo</span></label></div></section>'+
   '<section class="fx-group"><h3>03 • Movimento e efeitos</h3>'+
   '<label class="fx-setting-row"><span>Intensidade das animações<small>Adapte à potência do seu aparelho</small></span><select id="fxIntensity"><option value="intense">Cinematográfico</option><option value="low">Leve</option><option value="off">Desligado</option></select></label>'+

   '<label class="fx-setting-row"><span>Entrar no Universo 3D ao abrir o HUB<small>Experiência imersiva como tela inicial</small></span><input id="fxStart3d" type="checkbox"></label>'+
   '<label class="fx-setting-row"><span>Partículas e explosões<small>Cliques, portais e vitórias</small></span><input id="fxFxConfetti" type="checkbox" checked></label>'+
   '<label class="fx-setting-row"><span>Brilho do cenário<small>Intensidade das iluminações</small></span><input id="fxGlow" type="range" min="0" max="100" value="70"></label></section>'+
   '<section class="fx-group"><h3>04 • Paisagem sonora</h3><p>Todos os sons são originais, gerados no navegador, e começam somente após sua escolha.</p>'+
   '<label class="fx-setting-row"><span>Efeitos sonoros<small>Portais, cliques, combates e conquistas</small></span><input id="fxFxSound" type="checkbox"></label>'+
   '<label class="fx-setting-row"><span>Volume<small>Do discreto ao imersivo</small></span><input id="fxVolume" type="range" min="0" max="100" value="32"></label></section>'+
   '<section class="fx-group"><h3>05 • Suas conquistas</h3><div class="fx-achievement-list">'+trophy+'</div></section>'+
   '<button type="button" class="fx-reset" id="fxReset"><i class="fa-solid fa-arrow-rotate-left"></i> Restaurar visual original</button></div>';
  document.body.append(settings);
  const close=()=>{
    backdrop.classList.remove("is-open");settings.classList.remove("is-open");
    settings.setAttribute("aria-hidden","true");settings.setAttribute("inert","");
    $("#fxPersonalize")?.focus();
  };
  const open=()=>{
    $$(".fx-achievement").forEach(a=>a.classList.toggle("unlocked",Boolean(earned[a.dataset.achievement])));
    backdrop.classList.add("is-open");settings.classList.add("is-open");
    settings.setAttribute("aria-hidden","false");settings.removeAttribute("inert");
    sound("click");setTimeout(()=>$("#fxSettingsClose")?.focus(),120);
  };
  $("#fxPersonalize")?.addEventListener("click",open);
  $("#fxAchievementsBtn")?.addEventListener("click",open);
  $("#fxSettingsClose").addEventListener("click",close);
  backdrop.addEventListener("click",close);
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&settings.classList.contains("is-open"))close();});
  $$(".fx-preset").forEach(btn=>btn.addEventListener("click",()=>{
    const chosen=palettes[btn.dataset.palette];if(!chosen)return;
    prefs.palette=btn.dataset.palette;prefs.accent=chosen.accent;prefs.bg=chosen.bg;
    persist();sound("click");unlock("custom");
    toast("Tema aplicado: "+chosen.name,"fa-palette");
  }));
  $("#fxAccent").addEventListener("input",e=>{
    prefs.palette="custom";prefs.accent=e.target.value;persist();unlock("custom");
  });
  $("#fxBg").addEventListener("input",e=>{
    prefs.palette="custom";prefs.bg=e.target.value;persist();unlock("custom");
  });
  $("#fxIntensity").addEventListener("change",e=>{prefs.intensity=e.target.value;persist();toast("Animações: "+e.target.selectedOptions[0].textContent);});
  /* Mascote flutuante removido: Probot continua no chat e no universo 3D. */
  $("#fxStart3d").addEventListener("change",e=>{prefs.start3d=e.target.checked;persist();toast(prefs.start3d?"Próxima visita: abertura no Universo 3D":"Início no painel tradicional","fa-cube");});
  $("#fxFxConfetti").addEventListener("change",e=>{prefs.particle=e.target.checked;persist();});
  $("#fxGlow").addEventListener("input",e=>{prefs.glow=Number(e.target.value);persist();});
  $("#fxFxSound").addEventListener("change",e=>{prefs.sound=e.target.checked;persist();if(prefs.sound)sound("win");});
  $("#fxVolume").addEventListener("input",e=>{prefs.volume=Number(e.target.value);persist();});
  $("#fxReset").addEventListener("click",()=>{
    prefs={...defaultPrefs};persist();toast("Personalização restaurada","fa-arrow-rotate-left");
  });
}
function battleMarkup(){
  battle=el("div","fx-battle-backdrop");battle.id="fxBattle";
  battle.innerHTML='<section class="fx-battle" role="region" aria-labelledby="fxBattleTitle">'+
    '<div class="fx-battle-head"><div><span>SELLER PRO ARENA • MODO DIVERTIDO</span><h2 id="fxBattleTitle">Batalha contra o Probot</h2></div><button class="fx-dismiss" id="fxBattleClose" type="button" aria-label="Voltar aos jogos"><i class="fa-solid fa-xmark"></i></button></div>'+
    '<div class="fx-battle-arena"><div class="fx-fighter player" id="fxPlayer"><div class="fx-fighter-emoji" aria-hidden="true">🧑‍🚀</div><strong>Você</strong><small>Guardião do HUB</small></div><span class="fx-versus">VS</span><div class="fx-fighter robot" id="fxOpponent"><div class="fx-fighter-emoji" aria-hidden="true">🤖</div><strong>Probot</strong><small>Mestre das missões</small></div></div>'+
    '<div class="fx-bars"><div class="fx-health"><div class="fx-health-row"><strong>VOCÊ</strong><span id="fxHpUserText">100 / 100</span></div><div class="fx-health-meter"><span id="fxHpUser" style="--hp:100%"></span></div></div><div class="fx-health robot"><div class="fx-health-row"><strong>PROBOT</strong><span id="fxHpBotText">100 / 100</span></div><div class="fx-health-meter"><span id="fxHpBot" style="--hp:100%"></span></div></div></div>'+
    '<div class="fx-battle-log" id="fxBattleLog" aria-live="polite">Escolha uma ação! Derrote o Probot com combos e habilidades.</div>'+
    '<div class="fx-battle-controls"><button type="button" data-fx-action="attack"><i class="fa-solid fa-bolt"></i> Raio [A]</button><button type="button" data-fx-action="defend"><i class="fa-solid fa-shield"></i> Escudo [D]</button><button type="button" data-fx-action="charge"><i class="fa-solid fa-fire-flame-curved"></i> Energia [C]</button></div>'+
    '<button type="button" class="fx-battle-retry" id="fxBattleRestart" hidden><i class="fa-solid fa-arrow-rotate-left"></i> Nova batalha</button>'+
    '<div class="fx-battle-footnote">Minijogo recreativo, sem compras e sem impacto nas tarefas. Teclas A, D e C disponíveis.</div></section>';
  ($("#fxBattleMount")||document.body).append(battle);
}
let game=null;
const battleRandom=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
function battleDraw(){
  if(!game)return;
  const set=(id,v)=>{const node=$("#"+id);if(node)node.textContent=v;};
  set("fxHpUserText",game.user+" / 100");set("fxHpBotText",game.bot+" / 100");
  $("#fxHpUser").style.setProperty("--hp",game.user+"%");
  $("#fxHpBot").style.setProperty("--hp",game.bot+"%");
}
function battleLog(msg){const node=$("#fxBattleLog");node.textContent=msg;}
function fighterMove(which,action){
  const node=which==="user"?$("#fxPlayer"):$("#fxOpponent");if(!node)return;
  node.classList.remove("is-hit","is-attacking","is-defending");
  void node.offsetWidth;node.classList.add(action);
  setTimeout(()=>node.classList.remove(action),520);
  const r=node.getBoundingClientRect();
  burst(r.left+r.width/2,r.top+r.height/2,action==="is-attacking"?35:action==="is-hit"?25:15);
}
function battleControls(on){
  $$("[data-fx-action]",battle).forEach(btn=>btn.disabled=!on);
}
function resetBattle(){
  game={user:100,bot:100,energy:0,guard:false,turn:0,running:true};
  battleDraw();battleControls(true);$("#fxBattleRestart").hidden=true;
  battleLog("Pronto! Use Raio para atacar, Escudo para reduzir dano ou Energia para preparar um golpe poderoso.");
}
function finishBattle(win){
  game.running=false;battleControls(false);$("#fxBattleRestart").hidden=false;
  battleLog(win?"🏆 Vitória épica! Você venceu o Probot! A arena explode em celebração.":"🤖 O Probot venceu desta vez! Ele manda uma dancinha e te desafia para outra rodada.");
  if(win){unlock("battle");document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"battle_wins"}}));sound("win");if(activeFX())burst(innerWidth*.5,innerHeight*.43,90,["#ffd485","#ff933c","#79fff0"]);}
  else sound("damage");
}
function battleTurn(action){
  if(!game||!game.running)return;
  game.turn++;game.guard=false;
  if(action==="attack"){
    const damage=battleRandom(13,21)+(game.energy?game.energy*6:0);
    game.energy=0;game.bot=clamp(game.bot-damage,0,100);
    fighterMove("bot","is-hit");fighterMove("user","is-attacking");sound("blast");
    battleLog("⚡ Seu raio atingiu o Probot! -"+damage+" HP.");
  }else if(action==="defend"){
    game.guard=true;fighterMove("user","is-defending");sound("robot");
    battleLog("🛡️ Escudo ativado! Próximo ataque inimigo terá o dano reduzido.");
  }else if(action==="charge"){
    game.energy=Math.min(3,game.energy+1);fighterMove("user","is-defending");sound("portal");
    battleLog("🔥 Energia acumulada: "+game.energy+"! Seu próximo raio será mais poderoso.");
  }
  battleDraw();
  if(game.bot<=0){finishBattle(true);return;}
  battleControls(false);
  const currentBattle=game;
  setTimeout(()=>{
    if(!game||game!==currentBattle||!game.running||!battle.classList.contains("is-open"))return;
    const dodge=Math.random()<.14;
    const damage=dodge?0:Math.max(1,battleRandom(9,19)-(game.guard?battleRandom(11,17):0));
    game.user=clamp(game.user-damage,0,100);
    fighterMove("user",damage?"is-hit":"is-defending");fighterMove("bot","is-attacking");
    sound(damage?"damage":"robot");
    battleLog(damage?"🤖 Probot contra-atacou! Você sofreu "+damage+" HP. Sua vez!":"✨ Você esquivou! Hora de atacar novamente.");
    battleDraw();
    if(game.user<=0)finishBattle(false);
    else battleControls(true);
  },650);
}
function startBattle(){
  if(!battle||$("#fxBattleScreen")?.hidden)return;
  if(worldOpen)closeWorld();
  game=null;resetBattle();battle.classList.add("is-open");
  document.body.classList.add("fx-battling");
  const activeSkin=window.SellerProSkins?.active?.();
  const opponent=$("#fxOpponent .fx-fighter-emoji");
  if(activeSkin&&opponent)opponent.textContent="🤖"+(activeSkin.icon==="🤖"?"":activeSkin.icon);
  sound("robot");
}
function stopBattle(){
  if(!battle)return;
  battle.classList.remove("is-open");document.body.classList.remove("fx-battling");
  game=null;
}
function closeBattle(){
  stopBattle();
  window.SellerProGames?.show?.("truck");
  $("#fxChooseTruck")?.focus();
}
function initBattle(){
  battleMarkup();
  /* Batalha disponível apenas dentro da aba secreta Jogos. */
  $("#fxBattleClose").addEventListener("click",closeBattle);
  $("#fxBattleRestart").addEventListener("click",resetBattle);
  $$("[data-fx-action]",battle).forEach(btn=>btn.addEventListener("click",()=>battleTurn(btn.dataset.fxAction)));
  document.addEventListener("keydown",e=>{
    if(!battle?.classList.contains("is-open"))return;
    if(e.key==="Escape"){closeBattle();return;}
    if(e.target.closest("input,textarea,select"))return;
    const key=e.key.toLowerCase();
    const action=key==="a"?"attack":key==="d"?"defend":key==="c"?"charge":null;
    if(action){e.preventDefault();battleTurn(action);}
  });
}
function checklistProgress(){
  const items=$$("#dailyChecklistList input[data-check-id]");
  const done=items.filter(el=>el.checked).length;
  return items.length?done/items.length:0;
}
function reactProgress(){
  const p=checklistProgress();
  if(p>=.5)unlock("halfway");
  if(p>=1)unlock("daily");
  const worldLevel=p>=1?4:p>=.75?3:p>=.4?2:1;
  window.dispatchEvent(new CustomEvent("sellerpro:world-progress",{detail:{percent:p,level:worldLevel}}));
}
function initProgress(){
  $("#dailyChecklistList")?.addEventListener("change",()=>{
    setTimeout(()=>{reactProgress();if(activeFX())burst(innerWidth*.45,innerHeight*.36,20,["#80ffcb","#ffcb72"]);sound("win");},50);
  });
  // Check only when checklist records render; no mutation of persisted state.
  const list=$("#dailyChecklistList");
  if(list&&window.MutationObserver){
    const obs=new MutationObserver(reactProgress);obs.observe(list,{childList:true});
  }
  reactProgress();
}
function initKineticEasterEggs(){
  kinetic();
  // Triple-click the brand for secret turbo mode.
  let clicks=0,clickTimer=0;
  $(".brand-mark")?.addEventListener("click",()=>{
    clicks++;clearTimeout(clickTimer);
    clickTimer=setTimeout(()=>clicks=0,700);
    if(clicks>=3){
      clicks=0;unlock("secret");
      sayCompanion("CÓDIGO TURBO ATIVADO! Vou dançar! 🕺",4000);
      const hero=$("#ccBotActor");hero?.classList.add("cc-dancing");setTimeout(()=>hero?.classList.remove("cc-dancing"),3100);
      if(activeFX())burst(innerWidth*.43,innerHeight*.36,90);
    }
  });
  // Additional surprise: Konami code.
  let keys=[];
  document.addEventListener("keydown",event=>{
    if(event.target.closest("input,textarea,[contenteditable]"))return;
    keys.push(event.key);keys=keys.slice(-10);
    if(keys.join(",")==="ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a"){
      unlock("secret");sound("win");toast("Easter egg: Probot entrou no modo lendário!","fa-crown");
      const actor=$("#ccBotActor");actor?.classList.add("cc-dancing");
      setTimeout(()=>actor?.classList.remove("cc-dancing"),4000);
    }
  });
}
function initChatExtras(){
  $("#ccAssistantFab")?.addEventListener("click",()=>unlock("buddy"));
  $("#ccChatForm")?.addEventListener("submit",()=>unlock("buddy"));
  const chat=$("#ccChatMessages");
  if(chat)chat.addEventListener("click",event=>{
    const action=event.target.closest(".cc-text-action");if(!action)return;
    sound("portal");
    sayCompanion("Segura firme! Vou buscar esse módulo.",2400);
  },true);
  // Probot context-aware reactions to tabs.
  $$(".cc-tab").forEach(tab=>tab.addEventListener("click",()=>{
    const names={home:"Estamos de volta à base!",library:"Os painéis estão vivos. Escolha seu módulo!",day:"Missões carregadas! Bora completar o dia!",games:"O arcade está aberto! Boa diversão!"};
    sayCompanion(names[tab.dataset.ccView]||"Aonde vamos agora?",3000);
  }));
}
function initWorld(){
  world=el("div","fx-world");world.id="fxWorld";world.setAttribute("aria-hidden","true");
  const hud=el("div","fx-world-hud");
  hud.innerHTML='<div class="fx-world-top"><div class="fx-world-brand"><i class="fa-solid fa-cubes-stacked"></i><div><strong>Seller Pro • Escritório Online 3D</strong><span>Salas, equipe e módulos conectados</span></div></div>'+
    '<div class="fx-world-actions"><a id="fxAresRealLink" class="fx-world-real-link" href="ares.html" hidden><i class="fa-solid fa-arrow-up-right-from-square"></i> Abrir ARES real</a><button id="fxWorldRecenter" type="button"><i class="fa-solid fa-crosshairs"></i> Voltar à Central</button><button id="fxWorldClose" type="button"><i class="fa-solid fa-arrow-left"></i> Sair do 3D</button></div></div>'+
    '<div class="fx-world-marker" aria-hidden="true"></div>'+
    '<div class="fx-world-bottom"><div class="fx-world-guidance"><strong>Explore o ambiente</strong>WASD para caminhar • clique nos monitores para abrir módulos • equipe conectada pelo Firebase.</div><div class="fx-world-level" id="fxWorldLevel">ESTÁGIO 1 • BASE OPERACIONAL<small>O cenário evolui com seu checklist.</small></div></div>';
  world.append(hud);document.body.append(world);
  $("#fxWorldClose").addEventListener("click",closeWorld);
  $("#fxWorldRecenter").addEventListener("click",()=>worldAPI?.recenter?.());
  document.addEventListener("keydown",e=>{if(worldOpen&&e.key==="Escape")closeWorld();});
  $("#fxEnterWorld")?.addEventListener("click",openWorld);
  window.addEventListener("sellerpro:world-progress",e=>{
    const v=e.detail.level;
    const names=["","BASE OPERACIONAL","CENTRO DE LOGÍSTICA","ESTAÇÃO ORBITAL","COMANDO LENDÁRIO"];
    $("#fxWorldLevel").innerHTML="ESTÁGIO "+v+" • "+names[v]+"<small>"+Math.round(e.detail.percent*100)+"% da rotina completa — cenário evolutivo</small>";
  });
}
const worldStations=[
  {id:"ares",title:"ARES / CHAMADOS",icon:"fa-headset",href:"ares.html",detail:"Tickets e atendimento"},
  {id:"ads",title:"ADS / PUBLICIDADE",icon:"fa-chart-line",href:"ads-informacoes.html",detail:"Gráficos e campanhas"},
  {id:"sellers",title:"SELLERS",icon:"fa-users",href:"lista-treinamento.html",detail:"Sua comunidade"},
  {id:"lojas",title:"LOJA PRONTA",icon:"fa-store",href:"lojas-prontas.html",detail:"Evolução dos projetos"},
  {id:"day",title:"MISSÕES DIÁRIAS",icon:"fa-list-check",view:"day",detail:"Checklist e progresso"},
  {id:"stock",title:"FBA / ESTOQUE",icon:"fa-boxes-stacked",href:"estoque.html",detail:"Logística e inventário"},
  {id:"academy",title:"ACADEMY",icon:"fa-graduation-cap",href:"videos.html",detail:"Treinamentos"}
];
function fallbackWorld(){
  if(world.querySelector(".fx-world-fallback"))return;
  const fb=el("div","fx-world-fallback");
  fb.innerHTML='<div class="fx-fallback-room">'+worldStations.map((s,i)=>'<button type="button" class="fx-fallback-panel" data-station="'+s.id+'" style="--ry:'+(i%2?'-8':'8')+'deg;--depth:'+(i%3*7)+'px"><i class="fa-solid '+s.icon+'"></i><strong>'+html(s.title)+'</strong><small>'+html(s.detail)+'</small></button>').join("")+'</div>';
  world.prepend(fb);
  fb.addEventListener("click",e=>{
    const btn=e.target.closest("[data-station]");if(!btn)return;
    const station=worldStations.find(s=>s.id===btn.dataset.station);
    if(station)travelStation(station,btn);
  });
}
function travelStation(station,target){
  if(!station)return;
  closeWorld();
  const portalTarget=target||$("#fxEnterWorld");
  portalTarget.dataset.fxModule=station.id;
  runPortal(portalTarget,()=>{
    if(station.view){
      const btn=$('.cc-tab[data-cc-view="'+station.view+'"]');if(btn)btn.click();
    }else if(station.href)location.assign(new URL(station.href,location.href).href);
  });
}
async function openWorld(roomOption){
  const destination=typeof roomOption==="string"&&["hub","control","stock","ares","meeting","academy","lojas","ads","support"].includes(roomOption)?roomOption:null;
  if(worldLoading||worldOpen){
    if(destination&&worldAPI)worldAPI.goRoom?.(destination);
    return;
  }
  worldOpen=true;world.classList.add("is-open");world.setAttribute("aria-hidden","false");
  document.body.classList.add("fx-world-active");companion?.classList.add("is-hidden");
  sound("portal");unlock("explorer");
  if(worldAPI){worldAPI.start();if(destination)worldAPI.goRoom?.(destination);return;}
  worldLoading=true;
  const loading=el("div","fx-world-loading");loading.innerHTML='<i class="fa-solid fa-satellite-dish"></i> Abrindo escritório virtual Seller Pro...';
  world.append(loading);
  try{
    const mod=await import("./hub-world-3d.js?v=20261116-8");
    if(!worldOpen){loading.remove();return;}
    worldAPI=await mod.createWorld(world,{stations:worldStations,onSelect:travelStation,getProgress:checklistProgress,onSound:sound});
    loading.remove();
    if(worldAPI&&destination)worldAPI.goRoom?.(destination);
    if(!worldAPI){fallbackWorld();toast("Seu dispositivo está no modo 3D simplificado.","fa-cube");}
  }catch(err){
    loading.remove();if(worldOpen)fallbackWorld();
    toast("Modo 3D leve ativado. A navegação continua disponível.","fa-cube");
  }finally{worldLoading=false;}
}
function closeWorld(){
  if(!worldOpen)return;
  worldOpen=false;world.classList.remove("is-open");world.setAttribute("aria-hidden","true");
  document.body.classList.remove("fx-world-active");worldAPI?.stop?.();
  /* Nenhum mascote flutuante sobre a interface. */
  $("#fxEnterWorld")?.focus();
}
function start(){
  if(!$(".cc-hero")||!$("#ccBotActor")||!$(".topbar"))return;
  initShell();initPanels();battleMarkup(); // Initialize battle view before listeners
  // Wire battle interactions after markup exists; do not recreate the dialog.
  /* Batalha disponível apenas dentro da aba secreta Jogos. */
  $("#fxBattleClose")?.addEventListener("click",closeBattle);
  $("#fxBattleRestart")?.addEventListener("click",resetBattle);
  $$("[data-fx-action]",battle).forEach(btn=>btn.addEventListener("click",()=>battleTurn(btn.dataset.fxAction)));
  document.addEventListener("keydown",e=>{
    if(!battle?.classList.contains("is-open"))return;
    if(e.key==="Escape"){closeBattle();return;}
    if(e.target.closest("input,textarea,select"))return;
    const m={a:"attack",d:"defend",c:"charge"}[e.key.toLowerCase()];if(m){e.preventDefault();battleTurn(m);}
  });
  initWorld();bindNavigation();physics();initKineticEasterEggs();initProgress();initChatExtras();
  const heroActions=$(".cc-hero-actions");
  if(heroActions){
    const enter=el("button","cc-button-primary fx-hero-world");
    enter.type="button";enter.innerHTML='<i class="fa-solid fa-cube"></i><span>Entrar no universo 3D</span><i class="fa-solid fa-arrow-right"></i>';
    enter.addEventListener("click",openWorld);
    heroActions.prepend(enter);
    const ares3d=el("button","cc-button-ghost fx-ares-3d-entry");
    ares3d.type="button";ares3d.innerHTML='<i class="fa-solid fa-headset"></i> ARES 3D <small>opcional</small>';
    ares3d.title="Explorar visualização 3D ilustrativa do ARES, sem alterar o sistema real";
    ares3d.addEventListener("click",()=>openWorld("ares"));
    heroActions.append(ares3d);
  }
  if(prefs.start3d){
    document.addEventListener("sellerpro:ready",()=>setTimeout(()=>{if(document.visibilityState==="visible")openWorld();},550),{once:true});
  }
  applyPrefs();paintXp();canvasResize();
  window.addEventListener("resize",canvasResize,{passive:true});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){if(sparksRaf)cancelAnimationFrame(sparksRaf);sparksRaf=0;sparks=[];fxCtx?.clearRect(0,0,innerWidth,innerHeight);}else if(worldOpen)worldAPI?.start?.();});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&worldOpen)closeWorld();
    if(e.key==="Escape"&&battle?.classList.contains("is-open"))closeBattle();
  });
  // No floating companion: keep the normal HUB fully readable.
  const oldCompanion=document.getElementById("fxCompanion");
  if(oldCompanion)oldCompanion.remove();
  // Decorative companion presence: funny short random messages, gated to idle moments.
  const lines=["Promoção? Não! Só um robozinho voando. 😎","Tenho o mapa dos módulos na cabeça!","Você piscou. Eu ganhei uma nova animação.","Psst... já viu o universo 3D?","Se me desafiar, vou lutar com raios de eficiência!","A produtividade está carregando... 100%!"];
  setInterval(()=>{
    if(!activeFX()||busy||worldOpen||battle?.classList.contains("is-open")||settings?.classList.contains("is-open")||$("#ccAssistantPanel")?.classList.contains("is-open"))return;
    if(Math.random()<.58)sayCompanion(lines[Math.floor(Math.random()*lines.length)],3100);
  },15000);
  window.SellerProCinematic={openWorld,openBattle:()=>window.SellerProGames?.open?.("battle"),beginBattleInGames:startBattle,stopBattle,openSettings:()=>$("#fxPersonalize")?.click(),portal:runPortal,unlock,sound,readPreferences:()=>({...prefs})};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();