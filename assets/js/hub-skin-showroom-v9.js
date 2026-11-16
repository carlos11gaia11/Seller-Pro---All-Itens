/* Lazy single-avatar 3D showroom. Premium rigs may be inspected before unlocking,
 * but only owned/earned/admin-authorized skins can be equipped.
 */
(function(){
"use strict";
let THREE=null,rigModule=null,renderer=null,scene=null,camera=null,rig=null,frame=0,skin=null,last=0,yaw=0,action="idle",drag=null,opener=null;
const $=(s)=>document.querySelector(s);
const panel=()=>$("#fxSkinShowroom");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const status=(t)=>{const el=$("#fxShowroomStatus");if(el)el.textContent=t;};
const halt=()=>{
  if(frame)cancelAnimationFrame(frame);frame=0;last=0;
  rig?.dispose();rig=null;
  if(renderer){renderer.dispose();renderer.domElement.remove();renderer=null;}
  if(scene){scene.traverse(o=>{if(o!==rig?.group&&o.geometry)o.geometry.dispose?.();});scene=null;}
};
async function prepare(){
  if(THREE&&rigModule)return;
  const [t,r]=await Promise.all([
    import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js"),
    import("./hub-office-probot-rig.js?v=20261116-9")
  ]);
  THREE=t;rigModule=r;
}
function draw(t){
  if(!renderer||!rig||panel()?.hidden)return;
  const dt=Math.min(.06,(t-last)/1000||.016);last=t;
  if(!drag&&!reduced.matches)yaw+=dt*.21;
  rig.group.rotation.y=yaw;
  rig.animate(t/1000,{walking:action==="walk",emote:action==="dance"?"dance":"idle",reduced:reduced.matches});
  renderer.render(scene,camera);
  frame=requestAnimationFrame(draw);
}
function resize(){
  if(!renderer||!camera)return;
  const target=$("#fxShowroomCanvas");if(!target)return;
  const w=Math.max(150,target.clientWidth),h=Math.max(250,target.clientHeight);
  renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
async function open(id){
  const entry=window.SellerProSkins?.catalog?.()?.find(s=>s.id===id);
  if(!entry)return;
  opener=document.activeElement;
  skin=entry;halt();yaw=-.22;action="idle";
  const p=panel();p.hidden=false;
  $("#fxShowroomTitle").textContent=entry.name;
  $("#fxShowroomSubtitle").textContent=entry.theme||entry.rarity||"Probot";
  $("#fxShowroomRequirement").textContent=entry.free?"Skin gratuita":entry.unlockRequirement?.description||"Visual especial";
  $("#fxShowroomUnlockState").textContent=entry.unlocked?"Disponível para equipar":(entry.free?"Gratuita":"🔒 Bloqueada • R$ 4,99 ilustrativos");
  $("#fxShowroomEquip").hidden=!entry.unlocked;
  $("#fxShowroomEquip").disabled=!entry.unlocked;
  $("#fxShowroomEquip").textContent=entry.id===window.SellerProSkins?.active?.()?.id?"✓ Equipada":"Equipar skin";
  document.body.classList.add("fx-showroom-open");
  p.querySelector("#fxShowroomClose")?.focus();
  status("Carregando prévia 3D...");
  try{
    await prepare();
    if(p.hidden||skin?.id!==id)return;
    const target=$("#fxShowroomCanvas");
    scene=new THREE.Scene();scene.background=new THREE.Color(entry.bg||"#13283b");
    camera=new THREE.PerspectiveCamera(36,1,.1,45);
    camera.position.set(3.0,2.85,6.2);camera.lookAt(0,1.42,0);
    scene.add(new THREE.HemisphereLight(0xe5efff,0x6d7898,3.1));
    const key=new THREE.DirectionalLight(0xffdfaf,3.2);key.position.set(3,6,5);scene.add(key);
    const rim=new THREE.DirectionalLight(new THREE.Color(entry.accent||"#ffb257"),2.6);rim.position.set(-5,3,-3);scene.add(rim);
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.27;
    target.replaceChildren(renderer.domElement);renderer.domElement.className="fx-showroom-three";
    rig=rigModule.createOfficeProbot(THREE,{scene,name:"",skin:entry});
    resize();last=performance.now();frame=requestAnimationFrame(draw);
    status("Arraste o robô para girar • escolha uma animação abaixo.");
  }catch(err){
    halt();
    status("Prévia WebGL indisponível neste navegador. Confira a miniatura e a descrição do modelo.");
  }
}
function close(){
  const p=panel();if(!p||p.hidden)return;
  p.hidden=true;document.body.classList.remove("fx-showroom-open");
  halt();skin=null;
  $("#fxShowroomCanvas")?.replaceChildren();
  if(opener?.isConnected&&typeof opener.focus==="function")opener.focus();
  opener=null;
}
function init(){
  if(!panel())return;
  $("#fxShowroomClose").addEventListener("click",close);
  panel().addEventListener("click",e=>{if(e.target===panel())close();});
  document.addEventListener("keydown",e=>{
    if(panel()?.hidden)return;
    if(e.key==="Escape"){e.preventDefault();close();return;}
    if(e.key==="Tab"){
      const focusables=Array.from(panel().querySelectorAll("button:not([hidden]):not([disabled])"));
      if(!focusables.length)return;
      const first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
    }
  });
  const viewport=$("#fxShowroomCanvas");
  viewport.addEventListener("pointerdown",e=>{drag={x:e.clientX,yaw};viewport.setPointerCapture?.(e.pointerId);});
  viewport.addEventListener("pointermove",e=>{if(drag){yaw=drag.yaw+(e.clientX-drag.x)*.012;}});
  for(const evt of ["pointerup","pointercancel","lostpointercapture"])viewport.addEventListener(evt,()=>{drag=null;});
  panel().querySelectorAll("[data-showroom-pose]").forEach(b=>b.addEventListener("click",()=>{
    action=b.dataset.showroomPose;
    panel().querySelectorAll("[data-showroom-pose]").forEach(n=>n.setAttribute("aria-pressed",String(n===b)));
  }));
  $("#fxShowroomEquip").addEventListener("click",()=>{
    if(skin?.unlocked&&window.SellerProSkins?.equip?.(skin.id))close();
  });
  window.addEventListener("resize",resize,{passive:true});
}
window.SellerProShowroomV9={open,close};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
