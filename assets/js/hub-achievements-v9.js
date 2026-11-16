/* HUB 9 — local achievement progression.
 * Achievements are entertainment-grade and per browser/account, NOT payment-grade
 * verification. Admin grants remain protected by Supabase RLS.
 * Events originate from genuine UI actions, not merely querying the page.
 */
(function(){
"use strict";
const cat=window.SellerProSkinCatalogV9;
if(!cat||!Array.isArray(cat.paid))return;
const all=cat.paid;
const $=(sel)=>document.querySelector(sel);
const prefix="sellerProAchievementsV9:";
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
const clean=(v,max=85)=>String(v||"").replace(/[^a-zA-Z0-9_:/.#-]/g,"").slice(0,max);
const userId=()=>window.SellerProApp?.user?.id||"local-guest";
let key="",state=null;
function empty(){return {version:9,counts:{coffee:0,battle_wins:0,truck_hits:0,quiz_correct:0,office_dances:0,office_sits:0,office_minutes:0,probot_messages:0},sets:{login_days:[],checklist_days:[],checklist_tasks:[],modules_opened:[],rooms_explored:[]},earned:{}};}
function read(){
  const k=prefix+userId();if(key===k&&state)return;
  key=k;let raw=null;try{raw=JSON.parse(localStorage.getItem(k)||"null");}catch{}
  state=empty();
  if(raw&&raw.version===9){
    for(const name of Object.keys(state.counts))state.counts[name]=Math.min(1000000,Math.max(0,Number(raw.counts?.[name])||0));
    for(const name of Object.keys(state.sets))state.sets[name]=Array.from(new Set((Array.isArray(raw.sets?.[name])?raw.sets[name]:[]).map(x=>clean(x,85)))).slice(-10000);
    for(const s of all)if(raw.earned?.[s.id])state.earned[s.id]=String(raw.earned[s.id]).slice(0,30);
  }
}
function save(){try{localStorage.setItem(key,JSON.stringify(state));}catch{}}
function count(metric){
  read();
  if(metric==="premium_unlocked"){
    return all.filter(s=>s.id!=="hub-legend"&&(Boolean(state.earned[s.id])||window.SellerProSkins?.isAdminUnlocked?.(s.id))).length;
  }
  if(metric in state.counts)return state.counts[metric];
  return state.sets[metric]?.length||0;
}
function milestone(s){
  const requirement=s.unlockRequirement;
  return {id:s.id,metric:requirement?.metric||"",title:requirement?.description||"Skin livre",
    progress:Math.min(requirement?.target||0,count(requirement?.metric)),
    total:requirement?.target||0};
}
function toast(s){
  const node=document.createElement("div");node.className="fx-achievement-toast";node.setAttribute("role","status");
  const icon=document.createElement("span");icon.textContent=s.icon||"🏆";
  const content=document.createElement("div");const title=document.createElement("strong");title.textContent="CONQUISTA DESBLOQUEADA!";
  const line=document.createElement("span");line.textContent="Nova skin: "+s.name;
  content.append(title,line);node.append(icon,content);document.body.append(node);
  setTimeout(()=>node.classList.add("is-out"),4600);setTimeout(()=>node.remove(),5200);
  window.SellerProCinematic?.sound?.("win");
}
function renderOverview(){
  const root=$("#fxAchievementsTrack");if(!root)return;
  root.replaceChildren();
  const metrics=all.map(s=>({...milestone(s),s}));
  const earned=all.filter(s=>state?.earned?.[s.id]).length;
  const total=$("#fxAchievementsTotal");if(total)total.textContent=earned+" / 20";
  const meter=$("#fxAchievementsMeter");if(meter)meter.style.width=(earned/20*100)+"%";
  const sorted=metrics.sort((a,b)=>Number(Boolean(state?.earned?.[b.id]))-Number(Boolean(state?.earned?.[a.id]))||b.progress/b.total-a.progress/a.total);
  sorted.forEach(item=>{
    const done=Boolean(state?.earned?.[item.s.id]);
    const row=document.createElement("article");row.className="fx-achievement-item"+(done?" is-unlocked":"");
    const ico=document.createElement("span");ico.className="fx-achievement-icon";ico.textContent=item.s.icon;
    const info=document.createElement("div");info.className="fx-achievement-info";
    const title=document.createElement("strong");title.textContent=item.s.name;
    const task=document.createElement("small");task.textContent=item.title;info.append(title,task);
    const right=document.createElement("div");right.className="fx-achievement-counter";
    const count=document.createElement("strong");count.textContent=done?"✓":item.progress+"/"+item.total;
    const bar=document.createElement("div");bar.className="fx-achievement-progress";const fill=document.createElement("span");fill.style.width=(item.total?item.progress/item.total*100:0)+"%";bar.append(fill);
    right.append(count,bar);
    row.append(ico,info,right);root.append(row);
  });
}
function updateAwards(notify=true){
  read();
  let changed=false;
  // Ordered and persistent: a reward unlocks only the related skin, never the entire catalog.
  for(const s of all){
    if(state.earned[s.id])continue;
    const goal=s.unlockRequirement;
    if(goal&&count(goal.metric)>=goal.target){
      state.earned[s.id]=today();changed=true;
      if(notify)toast(s);
      document.dispatchEvent(new CustomEvent("sellerpro:achievement-unlocked",{detail:{skinId:s.id,metric:goal.metric,awardedAt:state.earned[s.id]}}));
    }
  }
  if(changed){save();document.dispatchEvent(new Event("sellerpro:achievements-updated"));}
  renderOverview();
  return changed;
}
function emit(type,detail={}){
  read();
  const allowed=new Set(["coffee","battle_wins","truck_hits","quiz_correct","office_dances","office_sits","office_minutes","probot_messages","login_days","checklist_days","checklist_tasks","modules_opened","rooms_explored"]);
  if(!allowed.has(type))return;
  if(Object.hasOwn(state.counts,type)){
    const increment=Math.min(type==="office_minutes"?1:1,Math.max(0,Number(detail.amount)||1));
    state.counts[type]=Math.min(1000000,state.counts[type]+increment);
  }else{
    const value=clean(detail.key||detail.value|| (type==="login_days"||type==="checklist_days"?today():""));
    if(!value||state.sets[type].includes(value))return;
    state.sets[type].push(value);
  }
  save();updateAwards();
  document.dispatchEvent(new Event("sellerpro:achievements-updated"));
}
function checklistScan(){
  const nodes=Array.from(document.querySelectorAll("#dailyChecklistList input[data-check-id]"));
  if(!nodes.length)return;
  const day=today(),allChecked=nodes.every(x=>x.checked);
  for(const input of nodes){if(input.checked){const id=clean(input.dataset.checkId||input.value||"task");emit("checklist_tasks",{key:day+":"+id});}}
  if(allChecked)emit("checklist_days",{key:day});
}
function start(){
  read();emit("login_days",{key:today()});
  const checklist=$("#dailyChecklistList");
  if(checklist){
    checklist.addEventListener("change",e=>{if(e.target?.matches("input[data-check-id]"))setTimeout(checklistScan,0);});
    const observer=new MutationObserver(()=>{if(!document.hidden)checklistScan();});
    observer.observe(checklist,{childList:true});setTimeout(checklistScan,900);
  }
  document.addEventListener("sellerpro:activity",e=>{
    if(e.detail?.type)emit(e.detail.type,e.detail);
  });
  // Only count a module after the person intentionally clicks a route in the HUB.
  document.addEventListener("click",e=>{
    const target=e.target.closest("a[href],button[data-cc-view]");
    if(!target)return;
    if(target.matches("a[href]")){
      const href=target.getAttribute("href")||"";
      if(!href||href.startsWith("javascript:"))return;
      if(!target.closest(".sidebar,.hub-grid,.cc-home-module,.cc-stat,.cc-hero,.fx-world,.hub-card"))return;
      emit("modules_opened",{key:href.split("?")[0]});
    }else if(target.dataset.ccView&&target.dataset.ccView!=="games"){
      emit("modules_opened",{key:"view:"+target.dataset.ccView});
    }
  },true);
  // Count intentional text messages to Probot, not speech synthesis output.
  const chat=$("#ccChatForm");
  chat?.addEventListener("submit",()=>{
    if($("#ccChatInput")?.value.trim())emit("probot_messages");
  },true);
  document.addEventListener("sellerpro:skin-grants-updated",()=>updateAwards(false));
  document.addEventListener("sellerpro:ready",()=>{const prior=key;read();if(prior!==key){emit("login_days",{key:today()});checklistScan();}},{once:true});
  if(window.SellerProApp?.ready?.then){
    window.SellerProApp.ready.then(()=>{
      const prior=key;read();
      if(prior!==key){emit("login_days",{key:today()});checklistScan();}
      renderOverview();
    }).catch(()=>{});
  }
  window.addEventListener("focus",()=>{read();emit("login_days",{key:today()});});
  updateAwards(false);renderOverview();
}
window.SellerProAchievementsV9={
  emit:(type,detail)=>emit(type,detail||{}),
  progressFor:(skinOrId)=>{
    const s=typeof skinOrId==="string"?all.find(x=>x.id===skinOrId):skinOrId;
    return s?milestone(s):null;
  },
  isEarned:(id)=>{read();return Boolean(state.earned[id]);},
  count:(metric)=>count(metric),
  earnedCount:()=>{read();return Object.keys(state.earned).length;},
  catalog:()=>all.map(s=>({...milestone(s),earned:Boolean(state?.earned?.[s.id])})),
  refresh:()=>updateAwards(false)
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
