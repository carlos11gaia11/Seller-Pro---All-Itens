/* Seller Pro Probot Skins v6 — 20 original skin styles.
 * R$4,99 is a displayed reference price, not a payment flow.
 * Server-side authorization is enforced by Supabase RLS using authenticated app_metadata.
 */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const PAID_PRICE="R$ 4,99";
const catalog=window.SellerProSkinCatalogV9;
if(!catalog||!Array.isArray(catalog.paid)||catalog.paid.length!==20)return;
const skins=[...catalog.free,...catalog.paid];
const byId=Object.fromEntries(skins.map(s=>[s.id,s]));
const KEY="sellerProProbotSkinV6";
let client=null,user=null,admin=false,grants=[],filter="all",selected="classic",staff=[],loadingGrants=true,busy=false;
const OWN=()=>grants.filter(g=>g.user_id===null||g.user_id===user?.id);
const isAdminUnlocked=id=>Boolean(!loadingGrants&&OWN().some(g=>g.skin_id===id));
const isUnlocked=(s)=>Boolean(s&&(s.free||isAdminUnlocked(s.id)||window.SellerProAchievementsV9?.isEarned?.(s.id)));
const isAdmin=(u)=>{
 const v=String(u?.app_metadata?.cargo||u?.app_metadata?.role||"").toLowerCase();
 return /admin|gestor|lider|líder/.test(v);
};
function savedSkin(){
 try{return localStorage.getItem(KEY+":"+(user?.id||"anonymous"))||"classic";}catch{return "classic";}
}
function storeSkin(id){
 try{localStorage.setItem(KEY+":"+(user?.id||"anonymous"),id);}catch{}
}
function status(message){
 const n=$("#fxSkinSyncStatus");if(n)n.textContent=message;
}
function notice(message,isError=false){
 const n=$("#fxSkinsAdminStatus");if(n){n.textContent=message;n.style.color=isError?"#ff9e89":"var(--orange-2)";}
 status(message);
}
function vars(s){
 return {"--skin-shell":s.shell,"--skin-shade":s.shade,"--skin-rim":s.rim,"--skin-face":s.face,
  "--skin-eyes":s.eyes,"--skin-accent":s.accent,"--skin-bg":s.bg,"--skin-glow":s.accent+"55"};
}
function applyPalette(element,s){
 if(!element)return;
 Object.entries(vars(s)).forEach(([key,value])=>element.style.setProperty(key,value));
}
function equipSkin(id,persist=true){
 const s=byId[id];if(!s||!isUnlocked(s))return false;
 selected=s.id;
 const actor=$("#ccBotActor");
 if(actor){
   actor.classList.add("fx-skin-applied");
   applyPalette(actor,s);
   actor.dataset.skin=s.id;
   const old=$(".fx-hero-skin-icon",actor);if(old)old.remove();
   const badge=document.createElement("span");
   badge.className="fx-hero-skin-icon";badge.setAttribute("aria-hidden","true");badge.textContent=s.icon;
   actor.append(badge);
   actor.setAttribute("aria-label","Conversar com o Probot — skin "+s.name);
 }
 const opponent=$("#fxOpponent .fx-fighter-emoji");
 if(opponent){opponent.textContent="🤖"+(s.icon==="🤖"?"":s.icon);opponent.style.filter="drop-shadow(0 0 13px "+s.accent+"77)";}
 if(persist)storeSkin(id);
 document.dispatchEvent(new CustomEvent("sellerpro:skin-changed",{detail:{...s}}));
 const label=$("#fxCurrentSkinName");if(label)label.textContent=s.name;
 renderCards();
 return true;
}
function previewMarkup(s){
 const figure=document.createElement("div");figure.className="fx-skin-display";
 const text=document.createElement("div");
 text.className="fx-skin-badge"+(s.free?" is-free":"");
 const isFree=isUnlocked(s);
 text.textContent=s.free?"GRÁTIS":isFree?"DESBLOQUEADA":"🔒 "+PAID_PRICE;
 const robot=document.createElement("div");robot.className="fx-mini-robot";robot.dataset.model=s.modelType||"classic";
 robot.innerHTML='<span class="fx-mini-crown"></span><span class="fx-mini-antenna"></span><span class="fx-mini-face"><span class="fx-mini-screen"><span class="fx-mini-eye left"></span><span class="fx-mini-eye right"></span><span class="fx-mini-mouth"></span></span></span><span class="fx-mini-arm left"></span><span class="fx-mini-arm right"></span><span class="fx-mini-torso"></span><span class="fx-mini-trail"></span>';
 $(".fx-mini-crown",robot).textContent=s.free?s.icon:"";
 if(!s.free){
   const mask=document.createElement("span");mask.className="fx-mini-mask";mask.setAttribute("aria-hidden","true");
   const shape=document.createElement("span");shape.className="fx-mini-theme";shape.setAttribute("aria-hidden","true");
   const emblem=document.createElement("span");emblem.className="fx-mini-emblem";emblem.setAttribute("aria-hidden","true");emblem.textContent=s.icon;
   robot.append(mask,shape,emblem);
 }
 figure.append(text,robot);
 return figure;
}
function renderCards(){
 const grid=$("#fxSkinsGrid");if(!grid)return;
 grid.replaceChildren();
 const visible=skins.filter(s=>{
   if(filter==="owned")return isUnlocked(s);
   if(filter==="free")return s.free;
   if(filter==="premium"||filter==="quests")return !s.free;
   if(filter==="epic")return s.rarity==="Épica";
   if(filter==="legendary")return s.rarity==="Lendária"||s.rarity==="Mítica";
   return true;
 });
 visible.forEach(s=>{
   const unlocked=isUnlocked(s),active=selected===s.id;
   const card=document.createElement("article");
   card.className="fx-skin-card"+(active?" is-active":"")+(unlocked?"":" is-locked");
   card.dataset.skin=s.id;applyPalette(card,s);
   const preview=previewMarkup(s);
   const details=document.createElement("div");details.className="fx-skin-card-info";
   card.dataset.model=s.modelType||"classic";
   const label=document.createElement("span");label.className="fx-skin-card-kicker";
   label.textContent=(s.free?"GRATUITA":s.rarity.toUpperCase())+" • "+(s.free?"RECOLOR":s.theme);
   const title=document.createElement("h4");title.textContent=s.name;
   const desc=document.createElement("p");desc.textContent=s.desc;
   if(!s.free){
     const mission=window.SellerProAchievementsV9?.progressFor?.(s.id);
     const p=document.createElement("div");p.className="fx-skin-quest";
     const missionTitle=document.createElement("span");missionTitle.className="fx-skin-mission";missionTitle.textContent=mission?.title||"Conquista especial";
     const line=document.createElement("div");line.className="fx-skin-quest-row";
     const progress=document.createElement("div");progress.className="fx-skin-quest-track";
     const bar=document.createElement("span");bar.style.width=(mission?.total?Math.min(100,Math.round(mission.progress/mission.total*100)):0)+"%";progress.append(bar);
     const counter=document.createElement("strong");counter.textContent=(mission?.progress||0)+" / "+(mission?.total||0);
     line.append(progress,counter);p.append(missionTitle,line);details.append(p);
   }
   const button=document.createElement("button");button.type="button";
   button.className="fx-skin-action"+(active?" is-equipped":"")+(unlocked?"":" is-locked");
   button.innerHTML=active?'<i class="fa-solid fa-check"></i> Equipada':unlocked?'<i class="fa-solid fa-shirt"></i> Equipar':'<i class="fa-solid fa-lock"></i> Conquistar ou liberar';
   button.setAttribute("aria-label",unlocked?(active?"Skin "+s.name+" equipada":"Equipar skin "+s.name):"Skin "+s.name+" bloqueada: "+(s.unlockRequirement?.description||"Conquista")+". Também pode ser liberada pelo administrador.");
   button.addEventListener("click",()=>{
     if(unlocked){equipSkin(s.id);return;}
     status("🔒 "+s.name+": "+(s.unlockRequirement?.description||"Complete a conquista")+". Também é possível solicitar liberação ao ADM. Não há checkout.");
   });
   const previewBtn=document.createElement("button");previewBtn.type="button";previewBtn.className="fx-skin-preview-button";
   previewBtn.innerHTML='<i class="fa-solid fa-cube"></i> Explorar modelo 3D';
   previewBtn.setAttribute("data-preview-skin",s.id);
   previewBtn.setAttribute("aria-label","Visualizar em 3D o modelo "+s.name);
   previewBtn.addEventListener("click",()=>window.SellerProShowroomV9?.open?.(s.id));
   details.append(label,title,desc,previewBtn,button);
   card.append(preview,details);grid.append(card);
 });
 $("#fxSkinsOwnedCount").textContent=skins.filter(isUnlocked).length;
}
function grantIsActive(id,target){
 return grants.some(g=>g.skin_id===id && (target==="all"?g.user_id===null:g.user_id===target));
}
function renderAdmin(){
 const container=$("#fxSkinsAdminList");if(!container||!admin)return;
 container.replaceChildren();
 const target=$("#fxSkinTarget").value;
 const query=String($("#fxSkinAdminSearch").value||"").toLowerCase();
 skins.filter(s=>!s.free&&(!query||(s.name+" "+s.rarity).toLowerCase().includes(query))).forEach(s=>{
   const item=document.createElement("div");item.className="fx-skin-admin-item";
   const name=document.createElement("span");const icon=document.createElement("i");
   icon.className="fa-solid fa-shield-halved";
   const label=document.createElement("strong");label.textContent=s.name;name.append(icon,label);
   const isGranted=grantIsActive(s.id,target);
   const b=document.createElement("button");b.type="button";b.className=isGranted?"is-granted":"";
   b.textContent=isGranted?"Revogar":"Liberar";
   b.disabled=busy||!client||loadingGrants;
   b.setAttribute("aria-label",(isGranted?"Revogar":"Liberar")+" "+s.name+" para "+$("#fxSkinTarget").selectedOptions[0].textContent);
   b.addEventListener("click",()=>updateGrant(s.id,target,isGranted));
   item.append(name,b);container.append(item);
 });
}
async function refreshGrants(){
 if(!client||!user)return;
 loadingGrants=true;status("Sincronizando sua coleção…");renderCards();
 const {data,error}=await client.from("hub_probot_skin_grants").select("id,skin_id,user_id,granted_at").order("granted_at",{ascending:false});
 if(error){
   grants=[];loadingGrants=false;status("As skins premium estão temporariamente indisponíveis. Tente recarregar.");
   if(!isUnlocked(byId[selected]))equipSkin("classic",false);
   renderCards();renderAdmin();return;
 }
 grants=Array.isArray(data)?data:[];loadingGrants=false;
 if(!isUnlocked(byId[selected])){selected="classic";storeSkin("classic");}
 equipSkin(selected,false);
 status("Coleção sincronizada. Conquistas locais ou concessões do ADM liberam skins individualmente.");
 document.dispatchEvent(new Event("sellerpro:skin-grants-updated"));
 renderCards();renderAdmin();
}
async function ensureFreshAdminSession(){
 // Supabase RLS authorizes using app_metadata in the access JWT, not the
 // possibly newer user object. A newly promoted ADM may have an old JWT.
 const before=user?.id;
 let authResult;
 try{authResult=await client.auth.refreshSession();}
 catch(err){
   notice("Não foi possível renovar a sessão: "+(err?.message||"erro de conexão")+". Saia do HUB e entre novamente.",true);
   return false;
 }
 const session=authResult?.data?.session;
 const refreshed=authResult?.data?.user||session?.user;
 if(authResult?.error||!session||!refreshed?.id){
   notice("Sua sessão expirou ou não pôde ser atualizada. Saia do HUB e entre novamente antes de liberar skins.",true);
   return false;
 }
 if(refreshed.id!==before||!isAdmin(refreshed)){
   notice("Esta sessão não possui o cargo ADM atualizado. Saia do HUB e entre novamente com a conta administradora.",true);
   return false;
 }
 user=refreshed;
 return true;
}
async function updateGrant(skinId,target,revoke){
 if(!client||!admin||busy||!byId[skinId]||byId[skinId].free)return;
 busy=true;renderAdmin();
 const scope=target==="all"?"toda a equipe":($("#fxSkinTarget").selectedOptions[0]?.textContent||"o usuário");
 notice("Atualizando permissão ADM e "+(revoke?"revogando ":"liberando ")+byId[skinId].name+"…");
 try{
   if(!await ensureFreshAdminSession())return;
   notice((revoke?"Revogando":"Liberando")+" "+byId[skinId].name+" para "+scope+"…");
   let result;
   if(revoke){
     let query=client.from("hub_probot_skin_grants").delete().eq("skin_id",skinId);
     query=target==="all"?query.is("user_id",null):query.eq("user_id",target);
     result=await query;
   }else{
     result=await client.from("hub_probot_skin_grants").insert({
       skin_id:skinId,user_id:target==="all"?null:target,granted_by:user.id
     });
   }
   if(result.error){
     const denied=result.error.code==="42501"||/row.level.security|permission.denied/i.test(result.error.message||"");
     const msg=denied
       ?"O Supabase ainda não reconheceu a permissão ADM neste token. Saia do HUB e entre novamente; se persistir, procure o suporte."
       :result.error.code==="23505"
         ?"Esta skin já está liberada para o destinatário selecionado."
         :"Não foi possível alterar o acesso: "+result.error.message;
     notice(msg,true);
     return;
   }
   await refreshGrants();
   notice((revoke?"Skin revogada":"Skin liberada")+" para "+scope+".");
 }catch(err){
   notice("Não foi possível alterar o acesso: "+(err?.message||"erro inesperado")+". Verifique a conexão.",true);
 }finally{
   busy=false;renderAdmin();
 }
}
async function loadStaff(){
 if(!admin||!client)return;
 const select=$("#fxSkinTarget");
 if(!select)return;
 const choice=document.createElement("option");choice.value=user.id;choice.textContent="Minha conta (ADM)";
 select.append(choice);
 const {data,error}=await client.from("support_profiles").select("user_id,nome,email").not("user_id","is",null).order("nome");
 if(!error&&Array.isArray(data)){
   const seen=new Set([user.id]);
   data.forEach(row=>{
     if(!row.user_id||seen.has(row.user_id))return;
     seen.add(row.user_id);
     const item=document.createElement("option");item.value=row.user_id;
     item.textContent=(row.nome||row.email||"Membro da equipe").slice(0,80);
     select.append(item);
   });
 }
 select.addEventListener("change",renderAdmin);
 $("#fxSkinAdminSearch")?.addEventListener("input",renderAdmin);
}
async function syncProfile(){
 const app=window.SellerProApp;
 if(!app)return;
 try{await app.ready;}catch{return;}
 user=app.user;client=app.supabase;
 if(!user?.id||!client){status("Faça login para sincronizar suas skins.");return;}
 admin=isAdmin(user);
 const panel=$("#fxSkinsAdmin");
 if(panel)panel.hidden=!admin;
 selected=savedSkin();if(!byId[selected])selected="classic";
 if(admin)await loadStaff();
 await refreshGrants();
}
function init(){
 const grid=$("#fxSkinsGrid");if(!grid)return;
 filter="all";renderCards();equipSkin("classic",false);
 document.addEventListener("sellerpro:achievements-updated",renderCards);
 document.addEventListener("sellerpro:achievement-unlocked",e=>{
   renderCards();status("🏆 Conquista concluída! A skin "+(byId[e.detail?.skinId]?.name||"nova")+" foi desbloqueada.");
 });
 $$("[data-skin-filter]").forEach(b=>b.addEventListener("click",()=>{
   filter=b.dataset.skinFilter;
   $$("[data-skin-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
   renderCards();
 }));
 syncProfile();
}
window.SellerProSkins={
  catalog:()=>skins.map(s=>({...s,unlocked:isUnlocked(s),adminUnlocked:isAdminUnlocked(s.id),earned:!!window.SellerProAchievementsV9?.isEarned?.(s.id)})),
  active:()=>byId[selected]||byId.classic,
  equip:id=>equipSkin(id),
  isAdminUnlocked,
  refresh:refreshGrants
};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();