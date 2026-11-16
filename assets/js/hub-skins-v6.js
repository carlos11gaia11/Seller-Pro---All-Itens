/* Seller Pro Probot Skins v6 — 20 original skin styles.
 * R$4,99 is a displayed reference price, not a payment flow.
 * Server-side authorization is enforced by Supabase RLS using authenticated app_metadata.
 */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const PAID_PRICE="R$ 4,99";
const skins=[
 {id:"classic",name:"Probot Clássico",rarity:"Essencial",free:true,icon:"🤖",shell:"#fff2df",shade:"#edb887",rim:"#badbef",face:"#0e2c45",eyes:"#92fff0",accent:"#ffae5e",bg:"#152c47",desc:"O visual original da operação."},
 {id:"delivery",name:"Entregador",rarity:"Logística",free:true,icon:"📦",shell:"#ffcb75",shade:"#de8045",rim:"#f8e0a4",face:"#1a3041",eyes:"#ffeab4",accent:"#ffb348",bg:"#26344c",desc:"Pronto para qualquer encomenda."},
 {id:"fba-pilot",name:"Piloto FBA",rarity:"Expedição",free:true,icon:"✈️",shell:"#d9e9f5",shade:"#76a6c7",rim:"#bcdff6",face:"#112f50",eyes:"#7df7ed",accent:"#6fd7ff",bg:"#123556",desc:"Pilote o estoque até a entrega."},
 {id:"ads-analyst",name:"Analista ADS",rarity:"Dados",free:true,icon:"📈",shell:"#baf1e5",shade:"#57b2a6",rim:"#c2fff0",face:"#0b2e31",eyes:"#92ffe9",accent:"#64e9d3",bg:"#103b3c",desc:"Métricas sempre em alta."},
 {id:"ares-guardian",name:"Guardião ARES",rarity:"Suporte",free:true,icon:"🛡️",shell:"#d9cdf8",shade:"#8b79be",rim:"#decfff",face:"#251c44",eyes:"#cec2ff",accent:"#b8a1ff",bg:"#201c44",desc:"Proteja todos os chamados."},
 {id:"orange-turbo",name:"Turbo Laranja",rarity:"Aceleração",free:true,icon:"⚡",shell:"#ffdfab",shade:"#fa8642",rim:"#ffd18b",face:"#412216",eyes:"#fff1ab",accent:"#ff9c4a",bg:"#42251b",desc:"Modo produtividade ligado."},
 {id:"warehouse-neon",name:"Neon de Armazém",rarity:"Noite",free:true,icon:"🏭",shell:"#a7eed8",shade:"#36a89b",rim:"#85d4c2",face:"#092e36",eyes:"#6cfff0",accent:"#59ebcf",bg:"#0b353a",desc:"Ilumine os corredores de estoque."},
 {id:"sky-blue",name:"Azul Operacional",rarity:"Clássico",free:true,icon:"🌤️",shell:"#ddf3ff",shade:"#70bcf0",rim:"#d0eaff",face:"#0a284d",eyes:"#abf1ff",accent:"#83c8ff",bg:"#1d345c",desc:"Calma para resolver problemas."},
 {id:"galaxy",name:"Galáxia",rarity:"Cósmico",free:false,icon:"🌌",shell:"#c7b2ff",shade:"#6d50c2",rim:"#dec7ff",face:"#150e35",eyes:"#f0b6ff",accent:"#bc8cff",bg:"#24134e",desc:"Explore o universo de operações."},
 {id:"hologram",name:"Holograma",rarity:"Tecnologia",free:false,icon:"💠",shell:"#a3fff5",shade:"#40b9e2",rim:"#c6ffff",face:"#052b48",eyes:"#b7fff9",accent:"#70ebf2",bg:"#0a4057",desc:"Projeções futuristas em cada ação."},
 {id:"diamond",name:"Diamante",rarity:"Luxo",free:false,icon:"💎",shell:"#ebfaff",shade:"#a0c7e9",rim:"#e5ffff",face:"#2d5374",eyes:"#fff8e4",accent:"#bdeaff",bg:"#194466",desc:"Raridade e brilho cristalino."},
 {id:"cyber-ninja",name:"Cyber Ninja",rarity:"Cibernético",free:false,icon:"🥷",shell:"#9c8bff",shade:"#423b8a",rim:"#afa8ff",face:"#0c1136",eyes:"#ff5bbb",accent:"#ff77d6",bg:"#271140",desc:"Operações silenciosas e velozes."},
 {id:"golden",name:"Ouro Supremo",rarity:"Lendário",free:false,icon:"👑",shell:"#ffe7aa",shade:"#d79a28",rim:"#fff2c7",face:"#513411",eyes:"#fff4b5",accent:"#ffd15a",bg:"#443017",desc:"Uma coroa para o rei da rotina."},
 {id:"ice-crystal",name:"Cristal de Gelo",rarity:"Elemental",free:false,icon:"❄️",shell:"#d3f4ff",shade:"#64afd3",rim:"#c6faff",face:"#113d62",eyes:"#a6fffb",accent:"#89d9ff",bg:"#0d4065",desc:"Precisão gelada em cada processo."},
 {id:"dragon",name:"Dragão de Carga",rarity:"Místico",free:false,icon:"🐲",shell:"#aaf0ba",shade:"#3c9d70",rim:"#b8f3c9",face:"#0e3c2d",eyes:"#f8ff8a",accent:"#80e69d",bg:"#123b2b",desc:"Poder de fogo nas entregas."},
 {id:"lightning",name:"Tempestade",rarity:"Elétrico",free:false,icon:"🌩️",shell:"#e4ebff",shade:"#747de7",rim:"#e5eaff",face:"#20254a",eyes:"#ffe57e",accent:"#c0aaff",bg:"#262b5a",desc:"Uma tempestade de ideias."},
 {id:"astronaut",name:"Astronauta",rarity:"Explorador",free:false,icon:"🚀",shell:"#fffaf2",shade:"#d2b8a8",rim:"#e4f0ff",face:"#233d5e",eyes:"#a0f7f0",accent:"#ffad8c",bg:"#173657",desc:"Novas galáxias, novas metas."},
 {id:"samurai",name:"Samurai Digital",rarity:"Guerreiro",free:false,icon:"⚔️",shell:"#eaacaa",shade:"#a74250",rim:"#ffbfc7",face:"#391726",eyes:"#ffadad",accent:"#ed6d82",bg:"#44152e",desc:"Honra em cada atendimento."},
 {id:"hub-legend",name:"Lenda do HUB",rarity:"Ícone",free:false,icon:"🏆",shell:"#ffcbaa",shade:"#e77c4a",rim:"#ffe4bc",face:"#3a2231",eyes:"#fdf18f",accent:"#ffb374",bg:"#512d34",desc:"O ícone máximo da Seller Pro."},
 {id:"phoenix",name:"Fênix",rarity:"Supremo",free:false,icon:"🔥",shell:"#ffc8a4",shade:"#e34840",rim:"#ffe0ae",face:"#4a1421",eyes:"#ffe57a",accent:"#ff7952",bg:"#521b26",desc:"Sempre renascendo mais forte."}
];
const byId=Object.fromEntries(skins.map(s=>[s.id,s]));
const KEY="sellerProProbotSkinV6";
let client=null,user=null,admin=false,grants=[],filter="all",selected="classic",staff=[],loadingGrants=true,busy=false;
const OWN=()=>grants.filter(g=>g.user_id===null||g.user_id===user?.id);
const isUnlocked=(s)=>Boolean(s.free||(!loadingGrants&&OWN().some(g=>g.skin_id===s.id)));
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
 document.dispatchEvent(new CustomEvent("sellerpro:skin-changed",{detail:{id:s.id,shell:s.shell,eyes:s.eyes,accent:s.accent,icon:s.icon}}));
 const label=$("#fxCurrentSkinName");if(label)label.textContent=s.name;
 renderCards();
 return true;
}
function previewMarkup(s){
 const figure=document.createElement("div");figure.className="fx-skin-display";
 const text=document.createElement("div");
 text.className="fx-skin-badge"+(s.free?" is-free":"");
 const isFree=isUnlocked(s);
 text.textContent=s.free?"LIVRE":isFree?"LIBERADA":"🔒 "+PAID_PRICE;
 const robot=document.createElement("div");robot.className="fx-mini-robot";
 robot.innerHTML='<span class="fx-mini-crown"></span><span class="fx-mini-antenna"></span><span class="fx-mini-face"><span class="fx-mini-screen"><span class="fx-mini-eye left"></span><span class="fx-mini-eye right"></span><span class="fx-mini-mouth"></span></span></span><span class="fx-mini-arm left"></span><span class="fx-mini-arm right"></span><span class="fx-mini-torso"></span><span class="fx-mini-trail"></span>';
 $(".fx-mini-crown",robot).textContent=s.icon;
 figure.append(text,robot);
 return figure;
}
function renderCards(){
 const grid=$("#fxSkinsGrid");if(!grid)return;
 grid.replaceChildren();
 const visible=skins.filter(s=>filter==="owned"?isUnlocked(s):filter==="premium"?!s.free:true);
 visible.forEach(s=>{
   const unlocked=isUnlocked(s),active=selected===s.id;
   const card=document.createElement("article");
   card.className="fx-skin-card"+(active?" is-active":"")+(unlocked?"":" is-locked");
   card.dataset.skin=s.id;applyPalette(card,s);
   const preview=previewMarkup(s);
   const details=document.createElement("div");details.className="fx-skin-card-info";
   const label=document.createElement("span");label.className="fx-skin-card-kicker";
   label.textContent=s.rarity.toUpperCase();
   const title=document.createElement("h4");title.textContent=s.name;
   const desc=document.createElement("p");desc.textContent=s.desc;
   const button=document.createElement("button");button.type="button";
   button.className="fx-skin-action"+(active?" is-equipped":"")+(unlocked?"":" is-locked");
   button.innerHTML=active?'<i class="fa-solid fa-check"></i> Equipada':unlocked?'<i class="fa-solid fa-shirt"></i> Equipar':'<i class="fa-solid fa-lock"></i> R$ 4,99';
   button.setAttribute("aria-label",unlocked?(active?"Skin "+s.name+" equipada":"Equipar skin "+s.name):"Skin "+s.name+" bloqueada. Preço exibido R$ 4,99; liberação pelo administrador.");
   button.addEventListener("click",()=>{
     if(unlocked){equipSkin(s.id);return;}
     status("🔒 "+s.name+": R$ 4,99. Não há cobrança online; peça ao administrador para liberar esta skin.");
   });
   details.append(label,title,desc,button);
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
   if(!byId[selected]?.free)equipSkin("classic",false);
   renderCards();renderAdmin();return;
 }
 grants=Array.isArray(data)?data:[];loadingGrants=false;
 if(!isUnlocked(byId[selected])){selected="classic";storeSkin("classic");}
 equipSkin(selected,false);
 status("Coleção sincronizada com sua conta.");
 renderCards();renderAdmin();
}
async function updateGrant(skinId,target,revoke){
 if(!client||!admin||busy)return;
 busy=true;renderAdmin();
 const scope=target==="all"?"toda a equipe":($("#fxSkinTarget").selectedOptions[0]?.textContent||"o usuário");
 notice((revoke?"Revogando":"Liberando")+" "+byId[skinId].name+" para "+scope+"…");
 let result;
 if(revoke){
   let query=client.from("hub_probot_skin_grants").delete().eq("skin_id",skinId);
   query=target==="all"?query.is("user_id",null):query.eq("user_id",target);
   result=await query;
 }else{
   result=await client.from("hub_probot_skin_grants").insert({skin_id:skinId,user_id:target==="all"?null:target,granted_by:user.id});
 }
 busy=false;
 if(result.error){notice("Não foi possível alterar o acesso: "+result.error.message,true);}
 else notice((revoke?"Skin revogada":"Skin liberada")+" para "+scope+".");
 await refreshGrants();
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
 $$("[data-skin-filter]").forEach(b=>b.addEventListener("click",()=>{
   filter=b.dataset.skinFilter;
   $$("[data-skin-filter]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
   renderCards();
 }));
 syncProfile();
}
window.SellerProSkins={catalog:()=>skins.map(s=>({...s,unlocked:isUnlocked(s)})),active:()=>byId[selected]||byId.classic,equip:id=>equipSkin(id),refresh:refreshGrants};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();