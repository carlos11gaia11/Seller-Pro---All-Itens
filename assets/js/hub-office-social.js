/* Seller Pro 3D Office social layer: multiplayer avatars, live chat, room map.
   Office presence and chat are Firebase RTDB only. No Supabase database reads. */
export function createOfficeSocial(THREE,{root,scene,rooms,getPose,getSkin,goRoom,createProbotRig,createVoice}){
  const $=(s,r=root)=>r.querySelector(s);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const peers=new Map(),resources=[];const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let service=null,active=false,connecting=false,localEmote="idle",emoteTimer=0;
  const worldIds=["hub","control","meeting","academy","lojas","stock","ads","ares","support"];
  const extra={
    "hub":["fa-house","Recepção"],"control":["fa-gauge-high","Controle Geral"],
    "meeting":["fa-calendar-days","Reuniões"],"academy":["fa-graduation-cap","Academy"],
    "lojas":["fa-store","Loja Pronta"],"stock":["fa-boxes-stacked","Armazém"],
    "ads":["fa-chart-line","ADS"],"ares":["fa-headset","ARES"],"support":["fa-users","Suportes"]
  };
  const currentName=()=>String(window.SellerProApp?.profile?.nome||window.SellerProApp?.user?.email?.split("@")[0]||"Você").trim().slice(0,22);
  function createUi(tag,cls,parent=root){const n=document.createElement(tag);n.className=cls;parent.append(n);return n;}
  const nav=createUi("nav","fx-office-room-nav");nav.setAttribute("aria-label","Salas do escritório Seller Pro");
  const map=createUi("aside","fx-office-map");
  map.innerHTML='<div class="fx-office-map-head"><strong><i class="fa-solid fa-building"></i> MAPA DO ESCRITÓRIO</strong><span id="fxOfficeRoom">RECEPÇÃO</span></div><div id="fxOfficeMapTiles" class="fx-office-map-tiles"></div><small class="fx-office-map-tip">Clique em uma sala para visitá-la</small>';
  const entries=worldIds.filter(id=>rooms.rooms[id]);
  for(const id of entries){
    const [icon,label]=extra[id],b=document.createElement("button");
    b.type="button";b.dataset.officeRoom=id;b.innerHTML='<i class="fa-solid '+icon+'"></i><span>'+label+'</span>';
    b.addEventListener("click",()=>goRoom(id));nav.append(b);
    const tile=document.createElement("button");tile.type="button";tile.dataset.officeRoom=id;
    tile.innerHTML='<i class="fa-solid '+icon+'"></i><span>'+label+'</span>';
    tile.setAttribute("aria-label","Ir para "+label);
    tile.addEventListener("click",()=>goRoom(id));map.querySelector("#fxOfficeMapTiles").append(tile);
  }
  const online=createUi("aside","fx-office-online");
  online.innerHTML='<div class="fx-office-online-head"><div><strong><i class="fa-solid fa-users"></i> EQUIPE NO ESCRITÓRIO</strong><small id="fxOfficeStatus">Conectando ao Firebase…</small></div><span id="fxOfficeCount">Modo individual</span><button type="button" id="fxOfficeMinimize" aria-label="Minimizar chat"><i class="fa-solid fa-chevron-down"></i></button></div><div class="fx-office-people" id="fxOfficePeople"></div><div class="fx-office-chatlog" id="fxOfficeChatLog" role="log" aria-label="Mensagens do escritório"></div><form class="fx-office-message" id="fxOfficeMessageForm"><label for="fxOfficeMessageInput" class="fx-office-sr">Mensagem para a equipe</label><input id="fxOfficeMessageInput" maxlength="210" placeholder="Converse com os suportes…" autocomplete="off" disabled><button id="fxOfficeSend" type="submit" disabled aria-label="Enviar mensagem"><i class="fa-solid fa-paper-plane"></i></button></form><div class="fx-office-emotes"><button type="button" data-office-emote="wave">👋 Acenar</button><button type="button" data-office-emote="dance">🕺 Dançar</button><button type="button" data-office-emote="coffee">☕ Café</button></div><div class="fx-office-privacy">Acesso experimental via Firebase anônimo. Nomes não verificados; não compartilhe dados de sellers.</div>';
  // Explicit microphone controls: voice never starts on page load.
  const voiceUi=createUi("section","fx-office-voice");
  voiceUi.innerHTML='<div class="fx-office-voice-title"><strong><i class="fa-solid fa-headset"></i> CHAT DE VOZ</strong><span id="fxOfficeVoiceStatus" role="status">Microfone desligado • áudio não gravado</span></div><div class="fx-office-voice-buttons"><button type="button" id="fxVoiceJoin"><i class="fa-solid fa-microphone"></i> Entrar na voz</button><button type="button" id="fxVoiceMute" hidden><i class="fa-solid fa-microphone-slash"></i> Silenciar</button><button type="button" id="fxVoiceListen" hidden><i class="fa-solid fa-volume-high"></i> Ouvir colegas</button><button type="button" id="fxVoiceLeave" hidden><i class="fa-solid fa-phone-slash"></i> Sair</button></div><div id="fxOfficeVoiceRoster" class="fx-office-voice-roster" aria-live="polite"></div><p>Áudio WebRTC ponto a ponto. Precisa de permissão do microfone, Firebase e HTTPS. Até 5 pessoas; STUN pode falhar sem TURN.</p>';
  const skinToggle=createUi("button","fx-office-skin-toggle");
  skinToggle.type="button";skinToggle.innerHTML='<i class="fa-solid fa-palette"></i> Trocar skin do Probot';
  skinToggle.setAttribute("aria-expanded","false");
  const skinPanel=createUi("aside","fx-office-skin-panel");skinPanel.hidden=true;
  skinPanel.innerHTML='<div class="fx-office-skin-head"><strong><i class="fa-solid fa-robot"></i> 28 SKINS DO PROBOT</strong><button type="button" id="fxOfficeSkinClose" aria-label="Fechar galeria">×</button></div><p>8 gratuitas e 20 modelos 3D especiais, cada um com uma conquista própria.</p><div class="fx-office-skin-list" id="fxOfficeSkinList"></div><small>Skins especiais são liberadas por conquistas locais ou pelo ADM. Preço R$ 4,99 é ilustrativo.</small>';
  const labelSkin=()=>skinToggle.setAttribute("aria-label","Trocar skin do Probot no escritório 3D");
  labelSkin();
  function renderSkins(){
    const list=skinPanel.querySelector("#fxOfficeSkinList");list.replaceChildren();
    const catalog=window.SellerProSkins?.catalog?.()||[];
    const current=window.SellerProSkins?.active?.()?.id;
    catalog.forEach(skin=>{
      const card=document.createElement("button");card.type="button";card.className="fx-office-skin-card";
      card.style.setProperty("--skin-color",skin.accent||"#ffa95b");
      if(skin.id===current)card.classList.add("is-current");
      const icon=document.createElement("span");icon.textContent=skin.icon||"🤖";
      const name=document.createElement("strong");name.textContent=skin.name;
      const state=document.createElement("small");
      const goal=window.SellerProAchievementsV9?.progressFor?.(skin.id);
      state.textContent=skin.id===current?"Equipada":skin.unlocked?"Disponível":goal?"🔒 "+goal.progress+"/"+goal.total+" • "+goal.title:"🔒 R$ 4,99";
      card.append(icon,name,state);
      card.disabled=false;
      if(!skin.unlocked)card.title="Visualizar modelo 3D e sua conquista";
      card.addEventListener("click",()=>{
        if(!skin.unlocked){window.SellerProShowroomV9?.open?.(skin.id);return;}
        if(window.SellerProSkins?.equip?.(skin.id)){
          const full=window.SellerProSkins?.active?.();
          me.rig.applySkin(full);me.color=full?.accent||me.color;renderSkins();
          skinPanel.hidden=true;skinToggle.setAttribute("aria-expanded","false");
          if(service?.connected)service.emote();
        }
      });list.append(card);
    });
  }
  skinToggle.addEventListener("click",()=>{skinPanel.hidden=!skinPanel.hidden;skinToggle.setAttribute("aria-expanded",String(!skinPanel.hidden));if(!skinPanel.hidden)renderSkins();});
  skinPanel.querySelector("#fxOfficeSkinClose").addEventListener("click",()=>{skinPanel.hidden=true;skinToggle.setAttribute("aria-expanded","false");skinToggle.focus();});
  const voice=createVoice({getName:currentName,
    onStatus:({text,active:mic,muted,state})=>{
      const status=voiceUi.querySelector("#fxOfficeVoiceStatus");status.textContent=text;
      voiceUi.classList.toggle("is-speaking",mic&&state!=="warning");
      voiceUi.querySelector("#fxVoiceJoin").hidden=mic;
      voiceUi.querySelector("#fxVoiceMute").hidden=!mic;
      voiceUi.querySelector("#fxVoiceLeave").hidden=!mic;
      voiceUi.querySelector("#fxVoiceListen").hidden=!mic;
      voiceUi.querySelector("#fxVoiceMute").innerHTML=muted?'<i class="fa-solid fa-microphone"></i> Ativar microfone':'<i class="fa-solid fa-microphone-slash"></i> Silenciar';
    },
    onRoster:roster=>{
      const target=voiceUi.querySelector("#fxOfficeVoiceRoster");target.replaceChildren();
      roster.forEach(x=>{const chip=document.createElement("span");chip.textContent="🎧 "+x.name+(x.self?" (você)":"");target.append(chip);});
    }
  });
  voiceUi.querySelector("#fxVoiceJoin").addEventListener("click",()=>{
    if(!service?.connected){voiceUi.querySelector("#fxOfficeVoiceStatus").textContent="Conecte ao Firebase antes de iniciar a voz.";return;}
    void voice.join();
  });
  voiceUi.querySelector("#fxVoiceMute").addEventListener("click",()=>voice.setMuted(!voice.muted));
  voiceUi.querySelector("#fxVoiceListen").addEventListener("click",()=>voice.resumeAudio());
  voiceUi.querySelector("#fxVoiceLeave").addEventListener("click",()=>{void voice.leave();});
  const hint=createUi("div","fx-office-hint");
  hint.textContent="W A S D: caminhar • Clique em qualquer monitor para abrir o módulo";
  const controls=createUi("div","fx-office-controls");
  controls.innerHTML='<button type="button" data-office-key="w" aria-label="Avançar">▲</button><div><button type="button" data-office-key="a" aria-label="Esquerda">◀</button><button type="button" data-office-key="s" aria-label="Recuar">▼</button><button type="button" data-office-key="d" aria-label="Direita">▶</button></div>';
  const mobileKeys=new Set();
  controls.querySelectorAll("button").forEach(b=>{
    const key=b.dataset.officeKey;
    b.addEventListener("pointerdown",e=>{e.preventDefault();mobileKeys.add(key);b.setPointerCapture?.(e.pointerId);});
    ["pointerup","pointercancel","lostpointercapture"].forEach(type=>b.addEventListener(type,()=>mobileKeys.delete(key)));
  });
  online.querySelector("#fxOfficeMinimize").addEventListener("click",()=>{
    const closed=online.classList.toggle("is-minimized");
    online.querySelector("#fxOfficeMinimize").setAttribute("aria-label",closed?"Abrir chat":"Minimizar chat");
  });
  function avatar(name,color){
    const rig=createProbotRig(THREE,{scene,name,skin:{shell:color,shade:"#d8a887",rim:"#add5e5",face:"#09243b",eyes:"#88fff2",accent:color}});
    const group=rig.group;
    return {group,label:rig.label,rig,name,color,target:new THREE.Vector3(),emote:"idle",phase:Math.random()*6.28,goYaw:0,seat:false};
  }
  const me=avatar(currentName(),getSkin?.()?.accent||"#ffae63");
  me.rig.applySkin(getSkin?.()||{});
  const onSkinChanged=()=>{
    me.rig.applySkin(getSkin?.()||{});
    renderSkins();
    if(service?.connected)service.emote();
  };
  document.addEventListener("sellerpro:skin-changed",onSkinChanged);
  const onAchievementUpdate=()=>{if(!skinPanel.hidden)renderSkins();};
  document.addEventListener("sellerpro:achievements-updated",onAchievementUpdate);
  function playEmote(emote){
    if(emote==="dance")document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"office_dances"}}));
    if(emote==="coffee")document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"coffee"}}));
    localEmote=["wave","dance","coffee","idle"].includes(emote)?emote:"idle";
    if(emoteTimer)clearTimeout(emoteTimer);
    service?.emote?.();
    if(localEmote!=="idle")emoteTimer=setTimeout(()=>{localEmote="idle";service?.emote?.();},localEmote==="dance"?5500:3600);
  }
  function setStatus({message,connected,level}){
    if(!active)return;
    $("#fxOfficeStatus").textContent=message;
    online.classList.toggle("is-online",level==="online");
    const enabled=Boolean(level==="online"&&connected);
    $("#fxOfficeMessageInput").disabled=!enabled;$("#fxOfficeSend").disabled=!enabled;
    if(!enabled)$("#fxOfficeCount").textContent="Modo individual";
  }
  function updatePeople(people){
    if(!active)return;
    const ids=new Set();
    const list=$("#fxOfficePeople");list.replaceChildren();
    const own=document.createElement("span");own.className="fx-office-person is-you";own.textContent=currentName()+" (você)";list.append(own);
    people.slice(0,28).forEach(p=>{
      ids.add(p.id);let av=peers.get(p.id);
      if(!av){av=avatar(p.name,p.color);av.group.position.set(p.x,0,p.z);peers.set(p.id,av);}
      const palette=window.SellerProSkins?.catalog?.().find(s=>s.id===p.skinId);
      if(palette)av.rig.applySkin(palette);
      av.target.set(p.x,0,p.z);av.emote=p.emote||"idle";av.seat=!!p.seat;av.goYaw=p.yaw||0;
      const button=document.createElement("button");button.type="button";button.className="fx-office-person";
      button.textContent=p.name;button.title="Visitar "+(rooms.rooms[p.room]?.title||"o escritório");
      button.addEventListener("click",()=>goRoom(rooms.rooms[p.room]?p.room:"hub"));list.append(button);
    });
    for(const [id,av] of peers){if(!ids.has(id)){av.rig.dispose();peers.delete(id);}}
    $("#fxOfficeCount").textContent=(people.length+1)+" online";
  }
  function updateMessages(messages){
    if(!active)return;
    const log=$("#fxOfficeChatLog");log.replaceChildren();
    messages.forEach(m=>{
      const row=document.createElement("div");row.className="fx-office-chat-line"+(m.own?" is-own":"");
      const name=document.createElement("strong");name.textContent=m.name||"Visitante";
      const txt=document.createElement("span");txt.textContent=m.text;row.append(name,txt);log.append(row);
    });
    log.scrollTop=log.scrollHeight;
  }
  online.querySelector("#fxOfficeMessageForm").addEventListener("submit",async e=>{
    e.preventDefault();const input=$("#fxOfficeMessageInput");
    if(!input.value.trim()||!service?.connected)return;
    const ok=await service.sendMessage(input.value);
    if(ok)input.value="";
  });
  online.querySelectorAll("[data-office-emote]").forEach(b=>b.addEventListener("click",()=>playEmote(b.dataset.officeEmote)));
  async function start(){
    if(active)return;active=true;
    me.group.visible=true;
    if(service||connecting)return;
    connecting=true;setStatus({message:"Conectando ao Firebase RTDB…",level:"info",connected:false});
    try{
      const mod=await import("./hub-office-firebase.js?v=20261116-7");
      if(!active){connecting=false;return;}
      const live=await mod.connectOfficeRealtime({
        onPeople:updatePeople,onMessages:updateMessages,onStatus:setStatus,
        getPose:()=>({...getPose(),emote:localEmote}),
        getSkin
      });
      if(!active){await live.dispose();return;}
      service=live;
    }catch(err){
      setStatus({message:"Firebase indisponível ou sem acesso. Escritório individual ativo.",level:"warning",connected:false});
      console.warn("[Seller Pro Office] Firebase RTDB:",err?.code||err?.message);
    }finally{connecting=false;}
  }
  async function stop(){
    if(!active&&!service)return;
    active=false;mobileKeys.clear();me.group.visible=false;void voice.leave();if(emoteTimer)clearTimeout(emoteTimer);
    const live=service;service=null;
    if(live)await live.dispose();
    for(const av of peers.values())av.rig.dispose();
    peers.clear();$("#fxOfficeCount").textContent="Modo individual";
    $("#fxOfficeMessageInput").disabled=true;$("#fxOfficeSend").disabled=true;
  }
  function tick(t,dt,camera){
    const p=getPose()||{};
    me.group.position.set(p.x||0,.1,p.z||0);
    me.group.rotation.y=p.yaw||0;
    me.rig.animate(t,{walking:!!p.walking,sitting:!!p.sitting,emote:localEmote,reduced:reduced.matches});
    me.label?.quaternion.copy(camera.quaternion);
    for(const av of peers.values()){
      const distance=av.group.position.distanceTo(av.target);
      av.group.position.lerp(av.target,Math.min(1,dt*5.5));
      av.group.rotation.y+=(av.goYaw-av.group.rotation.y)*Math.min(1,dt*6);
      av.rig.animate(t+av.phase,{walking:distance>.06,sitting:av.seat,emote:av.emote,reduced:reduced.matches});
      av.label?.quaternion.copy(camera.quaternion);
    }
    if(active)service?.sendPosition?.();
    const room=rooms.rooms[p.room]||rooms.rooms.hub;
    $("#fxOfficeRoom").textContent=room.title;
    root.querySelectorAll("[data-office-room]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.officeRoom===p.room)));
  }
  function dispose(){
    void stop();
    document.removeEventListener("sellerpro:skin-changed",onSkinChanged);
    document.removeEventListener("sellerpro:achievements-updated",onAchievementUpdate);
    [nav,map,online,hint,controls,voiceUi,skinToggle,skinPanel].forEach(x=>x.remove());
    me.rig.dispose();for(const a of peers.values())a.rig.dispose();
    resources.forEach(t=>t.dispose());
  }
  return {start,stop,tick,dispose,mobileKeys,hint,playEmote,get hasPeers(){return peers.size>0;}};
}
