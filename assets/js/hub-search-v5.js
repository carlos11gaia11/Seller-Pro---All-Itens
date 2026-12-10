/* HUB 5 • search index of real page resources; typo tolerance and Probot results.
 * Local only. Does not read private seller records, send queries remotely or invent links.
 */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const normalize=value=>String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const stop=new Set(["onde","esta","estao","fica","ficam","como","posso","pode","quero","queria","preciso","gostaria","sobre","me","mostre","mostra","buscar","pesquisar","encontrar","abrir","acessar","entrar","ajuda","para","com","qual","quais","que","isso","aqui","este","esse","essa","favor","tem","do","da","de","dos","das","as","os","um","uma","no","na","nos","nas","site","hub","probot","seller","pro"]);
const synonym={
  faturamento:["faturador","fiscal","notas"],
  faturador:["faturamento","nota","nf"],
  fiscal:["nota","nfe","certificado","xml","faturador"],
  nota:["fiscal","xml","nfe"],
  envio:["fba","remessa","logistica","estoque"],
  remessa:["fba","envio","inventario"],
  inventario:["estoque","fba"],
  atendimento:["ares","chamado","ticket","suporte"],
  chamado:["ares","suporte","ticket"],
  chamados:["ares","tickets","atendimento"],
  propaganda:["ads","campanha","publicidade"],
  publicidade:["ads","campanhas","patrocinados"],
  anuncios:["ads","anuncio","campanha","catalogo"],
  anuncio:["ads","listing","catalogo","publicidade"],
  clientes:["sellers","treinamento","lista"],
  alunos:["sellers","treinamento"],
  materiais:["arquivos","biblioteca","documentos"],
  planilha:["checklist","controle","formulario"],
  agenda:["calendario","reuniao"],
  treinamento:["academy","videos","sellers"],
  telefone:["contatos","terceiros"],
  jogos:["quiz","caminhao","caixa","desafios"],
  perguntas:["quiz","jogos","desafios"]
};
function tokenise(s){return normalize(s).split(/\s+/).filter(w=>w.length>1&&!stop.has(w));}
function editDistance(a,b){
  if(Math.abs(a.length-b.length)>2)return 5;
  let row=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const next=[i];for(let j=1;j<=b.length;j++){
      next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));
    }
    row=next;
  }
  return row[b.length];
}
function tokenHit(word,allWords,full){
  if(allWords.has(word)||full.includes(word))return 1;
  if(word.length>=4&&Array.from(allWords).some(w=>w.startsWith(word)||word.startsWith(w)&&w.length>=4))return .74;
  if((synonym[word]||[]).some(t=>allWords.has(t)||full.includes(t)))return .70;
  if(word.length>4&&Array.from(allWords).some(w=>w.length>4&&editDistance(word,w)<=1))return .49;
  return 0;
}
function matchScore(query,title,description){
  const keys=tokenise(query);if(!keys.length)return 0;
  const t=normalize(title),d=normalize(description),allWords=new Set(tokenise(t+" "+d));
  let points=0,hits=0;
  keys.forEach(w=>{
    const p=tokenHit(w,new Set(tokenise(t)),t)*2+tokenHit(w,allWords,d);
    if(p>0){hits++;points+=p;}
  });
  if(hits===keys.length)points+=keys.length;
  else if(keys.length>1)points-=2*(keys.length-hits);
  if(t.includes(normalize(query))&&normalize(query).length>=3)points+=5;
  return points;
}
let index=[];
document.addEventListener("sellerpro:online-links-changed",()=>{index=[];});
document.addEventListener("sellerpro:ready",()=>{index=[];});
window.addEventListener("storage",event=>{if(event.key?.startsWith("sellerProOnlineLinks:v1:"))index=[];});
window.addEventListener("pageshow",()=>{index=[];});
function getIndex(){
  const seen=new Set(),out=[];
  const add=(label,href,category,desc,view,action)=>{
    label=String(label||"").replace(/\s+/g," ").trim().slice(0,110);
    href=String(href||"");
    if(!label)return;
    if(href&&!/^https?:\/\/|^\.?\.?\/?[\w./-]+\.html(?:[?#][\w%=&-]*)?$|^#(?:cc-[\w-]+|acessos|materiais|sellerproia)$/.test(href))return;
    const key=(view||href)+"|"+label.toLowerCase();if(seen.has(key))return;seen.add(key);
    out.push({label,href,category:category||"Recurso",desc:desc||"",view,action,search:normalize(label+" "+category+" "+desc)});
  };
  $$(".hub-card").forEach(card=>{
    const heading=$("h3",card)?.textContent||"Recurso",desc=$("p",card)?.textContent||"";
    $$("a[href]",card).forEach(a=>{
      const name=a.textContent?.trim()||a.getAttribute("title")||heading;
      add(name,a.getAttribute("href"),heading,desc);
    });
  });
  [{"name":"Clientes Seller Pro","url":"https://docs.google.com/spreadsheets/d/1lWsXD1B11HhbWl_U9exinwW-O2rVfr7F/edit","desc":"GERAL CLIENTES SELLER PRO.xlsx Clientes e Treinamento Cadastro geral de clientes"},{"name":"Status Seller Cont","url":"https://docs.google.com/spreadsheets/d/1qWQ-QthUNvtFzjkrT4ILQE1VHJja4OCw5-I5cnE0Gb8/edit","desc":"Loja pronta/ status Seller Cont Loja Pronta Acompanhe a situação dos CNPJs"},{"name":"Dashboard Loja Pronta","url":"https://docs.google.com/spreadsheets/d/1ST3_mLRNAO3sVd84A63UzO3zpI_Tvq9ha2jUkVr5PsU/edit","desc":"Dashboard Loja Pronta Loja Pronta Visão geral da operação"},{"name":"1 ano de suporte após mentoria","url":"https://docs.google.com/spreadsheets/d/1saYpxTd2zGHkJYZRnzrgLh85mn2QXcIK/edit","desc":"1 ano de suporte - Após mentoria .xlsx Clientes e Treinamento Acompanhamento pós-mentoria"},{"name":"Dezembro/26 • Perguntas","url":"https://forms.gle/wt1vTrtG22PA9HAv8","desc":"Loja Pronta • Dezembro/26 — Perguntas Loja Pronta Formulário mensal de Loja Pronta"},{"name":"Dezembro/26 • Respostas","url":"https://docs.google.com/spreadsheets/d/1NmP-rGbg9NU_KkhloSoW3s-NWGnm0LFcWRE2MYapWp4/edit?resourcekey=&gid=1139758658#gid=1139758658","desc":"Loja Pronta • Dezembro/26 — Respostas Loja Pronta Respostas do formulário mensal"},{"name":"Outubro/26 • Respostas","url":"https://docs.google.com/spreadsheets/d/1XSNgvGZZyYisjEJjwlLWNopXy7ui4B9qlfWiuQfl_VU/edit","desc":"Formulário - Loja Pronta (Outubro/26) (respostas) Loja Pronta Formulário mensal de Loja Pronta"},{"name":"Novembro/26 • Respostas","url":"https://docs.google.com/spreadsheets/d/1y7uF1RoaSLcZoLdmKtuAB_flK6WqaSKPv1m9xoSllEo/edit","desc":"Loja Pronta (Novembro/26) (respostas) Loja Pronta Formulário mensal de Loja Pronta"},{"name":"Lançamento Máquina de Vendas","url":"https://docs.google.com/spreadsheets/d/1dWUSzeLBjMkgR3Whs_irnFh2dL7OU7B2wo-lLWQA2nA/edit","desc":"Lançamento Maquina de Vendas (respostas) Clientes e Treinamento Respostas do lançamento"},{"name":"Controle de alunos e lançamentos","url":"https://docs.google.com/spreadsheets/d/1gaa233VDBMyP90NuJ053Es_0YqxqKqOKAda2PHb58Ps/edit","desc":"Planilha alunos Lançamentos _ controle de Seller Clientes e Treinamento Acompanhamento dos sellers"},{"name":"Comissões Loja Pronta","url":"https://docs.google.com/spreadsheets/d/1o3xUUN7cSD_hTxdzvoYa7w4jeUKYL20Eyd8jNU1b5V8/edit","desc":"Comissões - Loja Pronta(1) Gestão Controle de comissões"},{"name":"Contratos pendentes • Setembro/26","url":"https://docs.google.com/spreadsheets/d/1GAjxgAevpBH2eiV8z-NMaPnhiIqy1JsksdyUknUxsiQ/edit","desc":"Contratos Pendentes - Setembro 2026 Gestão Controle de contratos"},{"name":"Metas do Badge","url":"https://docs.google.com/spreadsheets/d/19x29hRxUJM8_pZTBAxGfyGq1hwShzCV3WR-uYOOXEIU/edit","desc":"Metas do Badge Gestão Acompanhamento de metas"}].forEach(item=>add(item.name,item.url,"Planilhas Online",item.desc));
  try{
    const user=window.SellerProApp?.user;
    const saved=user?.id?JSON.parse(localStorage.getItem("sellerProOnlineLinks:v1:"+user.id)||"[]"):[];
    if(Array.isArray(saved))saved.slice(0,100).forEach(item=>{if(item&&typeof item.name==="string"&&typeof item.url==="string"&&item.url.startsWith("https://"))add(item.name,item.url,"Planilhas Online","Link pessoal");});
  }catch{}
  $$(".sidebar .nav-link[href],.cc-hero-actions a[href],.hero-actions a[href]").forEach(a=>{
    add(a.textContent,a.getAttribute("href"),"Navegação","Acesso rápido de "+a.textContent);
  });
  add("Jogos • Acertar a caixa no caminhão","","Jogos","Caminhão caixa arremessar amazon logística caminhão embarque","games","truck");
  add("Jogos • Perguntas sobre Amazon","","Quiz","FBA FBM DBA ADS Seller Central perguntas respostas conhecimento","games","quiz");
  add("Batalha contra o Probot","","Jogos","lutar batalha combate duelo atacar defender raio arena jogo","games","battle");
  add("Galeria de Skins do Probot","","Personalização","skin skins galeria conquistas missoes missões recompensas visuais aparência desbloquear coleção 20 modelos premium probot","games","skins");
  add("Checklist diário e planilhas","","Minha rotina","Checklist atividades diárias pendentes concluídas","day");
  add("Entrar no escritório virtual 3D","","Área secreta do Probot","Explorar universo 3D corredores salas suporte escritório online multiplayer avatar Probot mundo virtual ambiente tridimensional entrar acessar","", "world");
  add("ARES 3D • Sala de chamados","","Área secreta do Probot","Escritório virtual ARES 3D sala de tickets visualização demonstrativa","","ares3d");
  add("Biblioteca e ferramentas do HUB","","Ferramentas","Pesquisar formulários links manuais materiais recursos","library");
  return out;
}
function getResults(query,max=6,includeSecret=false){
  const text=normalize(query);
  if(text.length<2)return [];
  const words=tokenise(text);if(!words.length)return [];
  const raw=index.length?index:(index=getIndex());
  const ranked=raw.map(v=>({...v,score:matchScore(text,v.label,v.category+" "+v.desc+" "+v.search)}))
    .filter(v=>v.score>=Math.max(1.3,words.length*.7))
    .sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label,"pt-BR"));
  const used=new Set();
  return ranked.filter(v=>includeSecret||(v.view!=="games"&&v.action!=="world"&&v.action!=="ares3d")).filter(v=>{
    const id=v.view?v.view+"-"+v.action:v.href;
    if(used.has(id))return false;used.add(id);return true;
  }).slice(0,max);
}
function fuzzyCard(card,term){
  const keys=tokenise(term);if(!keys.length)return true;
  const name=$("h3",card)?.textContent||"";
  const text=card.textContent||"";
  if(normalize(text).includes(normalize(term)))return true;
  const words=new Set(tokenise(text));
  return keys.every(key=>tokenHit(key,words,normalize(text))>=.48);
}
window.SellerProFuzzyMatch=fuzzyCard;
window.SellerProResourceSearch=getResults;
function activate(item,fromProbot=false){
  if(!item)return;
  if(item.action==="world"||item.action==="ares3d"){
    if(!fromProbot)return;
    document.dispatchEvent(new CustomEvent("sellerpro:probot-open-world",{detail:{room:item.action==="ares3d"?"ares":"hub"}}));
    return;
  }
  if(item.view==="games"){
    if(!fromProbot)return;
    window.SellerProGames?.open?.(item.action||"truck");
    return;
  }
  if(item.view){
    const btn=$(".cc-tab[data-cc-view='"+item.view+"']");btn?.click();
    return;
  }
  if(item.href){
    const href=item.href;
    if(href.startsWith("#")){location.hash=href;return;}
    if(/^https?:\/\//.test(href))window.open(href,"_blank","noopener,noreferrer");
    else location.assign(new URL(href,location.href).href);
  }
}
function init(){
  const search=$("#hubSearch"),wrap=search?.closest(".search");
  if(search&&wrap){
    const suggest=document.createElement("div");suggest.className="fx-search-suggest";suggest.id="fxSearchSuggest";
    suggest.setAttribute("role","listbox");suggest.setAttribute("aria-label","Sugestões de pesquisa do HUB");suggest.hidden=true;
    wrap.append(suggest);
    const render=()=>{
      const term=search.value.trim();suggest.replaceChildren();
      if(term.length<2){suggest.hidden=true;return;}
      const results=getResults(term,6);
      if(!results.length){const empty=document.createElement("div");empty.className="fx-search-empty";empty.textContent="Nenhum recurso correspondente. Tente outra palavra.";suggest.append(empty);}
      else results.forEach((item,i)=>{
        const b=document.createElement("button");b.type="button";b.className="fx-search-result";b.setAttribute("role","option");b.dataset.index=String(i);
        const strong=document.createElement("strong");strong.textContent=item.label;
        const small=document.createElement("span");small.textContent=item.category;
        b.append(strong,small);
        b.addEventListener("click",()=>{search.value="";search.dispatchEvent(new Event("input",{bubbles:true}));suggest.hidden=true;activate(item);});
        suggest.append(b);
      });
      suggest.hidden=false;
    };
    search.addEventListener("input",render);
    search.addEventListener("focus",render);
    search.addEventListener("keydown",e=>{
      if(e.key==="Escape"){suggest.hidden=true;return;}
      if(e.key==="ArrowDown"&&!suggest.hidden){e.preventDefault();suggest.querySelector("button")?.focus();}
      if(e.key==="Enter"&&suggest.querySelector("button")){e.preventDefault();suggest.querySelector("button").click();}
    });
    suggest.addEventListener("keydown",e=>{
      const buttons=$$("button",suggest),i=buttons.indexOf(document.activeElement);
      if(e.key==="ArrowDown"){e.preventDefault();buttons[(i+1)%buttons.length]?.focus();}
      if(e.key==="ArrowUp"){e.preventDefault();(i<=0?search:buttons[i-1])?.focus();}
      if(e.key==="Escape"){suggest.hidden=true;search.focus();}
    });
    document.addEventListener("click",e=>{if(!wrap.contains(e.target))suggest.hidden=true;});
  }
  // Probot: real resource index results with actions; let existing chatbot handle greetings and general discussions.
  const form=$("#ccChatForm");
  if(form)form.addEventListener("submit",e=>{
    const input=$("#ccChatInput"),query=input?.value.trim();
    if(!query)return;
    const normalized=normalize(query);
    const greetings=/^(oi|ola|bom dia|boa tarde|boa noite|obrigad|danc|como vai|tudo bem|voz|som|audio)/.test(normalized);
    if(greetings)return;
    const explicit3d=/\b(3d|tridimensional)\b/.test(normalized)&&/\b(ares|chamados|tickets|sala)\b/.test(normalized);
    const results=explicit3d?getResults("ares 3d",4,true):getResults(query,5,true);
    if(!results.length&&!/\b(jogos?|quiz|caminhao|perguntas?|batalha|skins?|galeria)\b/.test(normalized))return;
    e.preventDefault();e.stopImmediatePropagation();
    input.value="";
    const log=$("#ccChatMessages");
    if(!log)return;
    const message=(who,text)=>{
      const row=document.createElement("div");row.className="cc-chat-message "+who+" fx-bot-result";
      const avatar=document.createElement("span");avatar.className="avatar";avatar.innerHTML=who==="bot"?'<i class="fa-solid fa-robot"></i>':'<i class="fa-solid fa-user"></i>';
      const content=document.createElement("div");const bubble=document.createElement("div");bubble.className="bubble";bubble.textContent=text;content.append(bubble);row.append(avatar,content);log.append(row);log.scrollTop=log.scrollHeight;
      return content;
    };
    message("user",query);
    const selected=results.length?results:(getResults("jogos",4,true));
    const content=message("bot",selected.length?"Encontrei estes caminhos reais do HUB. Escolha o que você quer abrir:":"Não encontrei um recurso correspondente. Tente FBA, ADS, estoque, checklist ou jogos.");
    if(selected.length){
      const actions=document.createElement("div");actions.className="fx-bot-action-list";
      selected.forEach(item=>{
        const btn=document.createElement("button");btn.type="button";btn.className="fx-bot-action";
        const name=document.createElement("strong");name.textContent=item.label;
        const category=document.createElement("span");category.textContent=item.category+"  ↗";
        btn.append(name,category);
        btn.addEventListener("click",()=>{activate(item,true);$("#ccCloseAssistant")?.click();});
        actions.append(btn);
      });
      content.append(actions);log.scrollTop=log.scrollHeight;
    }
    $("#ccBotBubble").textContent=selected.length?"Encontrei "+selected.length+" caminhos para você! 🔎":"Vamos tentar outras palavras!";
  },true);
  // Probot's quick topic chips are rebuilt with relevant actions; existing chat remains intact.
  const quick=$("#ccQuickChips");
  if(quick){
    const suggestions=["Escritório 3D","Jogos secretos","Conquistas","Skins do Probot","Batalha"];
    quick.replaceChildren();
    suggestions.forEach(label=>{
      const b=document.createElement("button");b.type="button";b.textContent=label;
      b.addEventListener("click",()=>{
        const target=$("#ccChatInput");if(!target)return;
        target.value=label==="Buscar recursos"?"procurar ferramentas":label;
        $("#ccChatForm")?.requestSubmit();
      });
      quick.append(b);
    });
  }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();