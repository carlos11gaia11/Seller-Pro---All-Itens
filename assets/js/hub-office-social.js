/* Seller Pro 3D Office social layer: multiplayer avatars, live chat, room map.
   Office presence and chat are Firebase RTDB only. No Supabase database reads. */
export function createOfficeSocial(THREE,{root,scene,rooms,getPose,getSkin,goRoom}){
  const $=(s,r=root)=>r.querySelector(s);
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const peers=new Map(),resources=[];
  let service=null,active=false,connecting=false,localEmote="idle";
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
  const mat=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.62,metalness:.12});
  function avatar(name,color){
    const shell=mat(color),face=mat(0xffdebd),dark=mat(0x18364a);
    const group=new THREE.Group();
    const cyl=(r1,r2,h,material,x,y,z)=>{
      const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,10),material);m.position.set(x,y,z);group.add(m);return m;
    };
    const sph=(r,material,x,y,z)=>{
      const m=new THREE.Mesh(new THREE.SphereGeometry(r,10,8),material);m.position.set(x,y,z);group.add(m);return m;
    };
    cyl(.44,.50,.87,shell,0,1.2,0);sph(.41,face,0,2.00,0);
    for(const sign of [-1,1]){
      cyl(.15,.15,.76,shell,sign*.54,1.21,0);
      cyl(.18,.18,.72,dark,sign*.21,.43,0);
      sph(.075,dark,sign*.17,2.07,.36);
    }
    const cvs=document.createElement("canvas");cvs.width=512;cvs.height=128;const ctx=cvs.getContext("2d");
    ctx.fillStyle="rgba(13,33,52,.9)";ctx.beginPath();ctx.roundRect(4,4,504,120,30);ctx.fill();
    ctx.fillStyle="#ffffff";ctx.font="bold 37px system-ui";ctx.textAlign="center";ctx.fillText(name.slice(0,22),256,79,475);
    const tex=new THREE.CanvasTexture(cvs);tex.colorSpace=THREE.SRGBColorSpace;resources.push(tex);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.7),new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.DoubleSide,depthWrite:false}));
    label.position.y=3.02;group.add(label);scene.add(group);
    return {group,label,shell,name,color,target:new THREE.Vector3(),emote:"idle",phase:Math.random()*6.28,goYaw:0};
  }
  const me=avatar(currentName(),getSkin?.()?.accent||"#ffae63");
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
      av.target.set(p.x,0,p.z);av.emote=p.emote||"idle";av.goYaw=p.yaw||0;
      const button=document.createElement("button");button.type="button";button.className="fx-office-person";
      button.textContent=p.name;button.title="Visitar "+(rooms.rooms[p.room]?.title||"o escritório");
      button.addEventListener("click",()=>goRoom(rooms.rooms[p.room]?p.room:"hub"));list.append(button);
    });
    for(const [id,av] of peers){if(!ids.has(id)){scene.remove(av.group);peers.delete(id);}}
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
  online.querySelectorAll("[data-office-emote]").forEach(b=>b.addEventListener("click",()=>{
    localEmote=b.dataset.officeEmote;service?.emote?.();
    setTimeout(()=>{localEmote="idle";service?.emote?.();},2700);
  }));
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
    active=false;mobileKeys.clear();me.group.visible=false;
    const live=service;service=null;
    if(live)await live.dispose();
    for(const av of peers.values())scene.remove(av.group);
    peers.clear();$("#fxOfficeCount").textContent="Modo individual";
    $("#fxOfficeMessageInput").disabled=true;$("#fxOfficeSend").disabled=true;
  }
  function tick(t,dt,camera){
    const p=getPose();me.group.position.set(p.x||0,.1,p.z||0);me.group.rotation.y=p.yaw||0;
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches){
      if(localEmote==="dance")me.group.rotation.y+=Math.sin(t*6)*.4;
      if(localEmote==="wave")me.group.position.y+=Math.sin(t*7)*.07;
    }
    me.label.quaternion.copy(camera.quaternion);
    for(const av of peers.values()){
      av.group.position.lerp(av.target,Math.min(1,dt*5.4));
      av.group.rotation.y+=(av.goYaw-av.group.rotation.y)*Math.min(1,dt*6);
      if(av.emote==="dance")av.group.rotation.y+=dt*3;
      av.label.quaternion.copy(camera.quaternion);
    }
    if(active)service?.sendPosition?.();
    const room=rooms.rooms[p.room]||rooms.rooms.hub;
    $("#fxOfficeRoom").textContent=room.title;
    root.querySelectorAll("[data-office-room]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.officeRoom===p.room)));
  }
  function dispose(){
    void stop();
    [nav,map,online,hint,controls].forEach(x=>x.remove());
    scene.remove(me.group);for(const a of peers.values())scene.remove(a.group);
    resources.forEach(t=>t.dispose());
  }
  return {start,stop,tick,dispose,mobileKeys,hint,get hasPeers(){return peers.size>0;}};
}
