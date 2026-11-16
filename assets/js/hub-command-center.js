/* Seller Pro HUB 3.0 — workspace navigation and opt-in talking mascot.
   This is a local navigation guide, not a network-connected generative chatbot.
   Existing auth, storage, checklists, notification workflows remain in menu.html.
*/
(function(){
"use strict";
function init(){
  var q=function(s,root){return (root||document).querySelector(s)};
  var qa=function(s,root){return Array.from((root||document).querySelectorAll(s))};
  var panes={home:q("#cc-home"),library:q("#cc-library"),day:q("#cc-day"),games:q("#cc-games")};
  var tabs=qa(".cc-tab[data-cc-view]:not([hidden])");
  var gamesAuthorized=false;
  document.addEventListener("sellerpro:probot-open-games",function(event){
    gamesAuthorized=true;
    go("games",{setHash:true,scroll:true,announce:true});
  });
  var checklist=q("#dailyChecklist");
  var stage=q("#ccBotStage");
  var actor=q("#ccBotActor");
  var bubble=q("#ccBotBubble");
  var search=q("#hubSearch");
  if(!panes.home||!panes.library||!panes.day||!checklist||!stage||!actor||!bubble) return;
  var reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  var tiny=window.matchMedia("(max-width: 720px)");
  var voiceOn=false;
  var speaking=false;
  var active="home";
  var filter="all";
  var chatOpen=false;
  var bubbleTimer=0;
  var moodTimer=0;
  var tipTimer=0;
  var chatLog=null;
  var quickChips=null;
  var assistantPanel=null;
  var voiceToggle=null;
  var chatInput=null;
  var micBtn=null;
  var lastCompleted=-1;
  var gestureCount=0;
  var autoTips=[
    "Posso te levar ao ARES ou abrir seu checklist!",
    "Digite Ctrl + K para buscar ferramentas.",
    "Toca em mim! Tenho mais animações para mostrar. ✨",
    "As planilhas de rotina estão na aba Meu checklist.",
    "Também posso falar com voz. Ative no meu chat!",
    "Vamos transformar o dia em um ótimo resultado? 🚀"
  ];
  var tipIndex=0;
  var quickTopics=["Escritório 3D","Jogos secretos","Conquistas","Skins do Probot","Meu checklist"];

  function escapeAttr(text){return String(text).replace(/"/g,"&quot;");}
  function motionOK(){return !reduced.matches&&!document.hidden;}
  function setMood(name,ms){
    actor.classList.remove("cc-excited","cc-thinking","cc-speaking","cc-sleepy","cc-dancing");
    window.clearTimeout(moodTimer);
    if(name) actor.classList.add("cc-"+name);
    if(ms) moodTimer=window.setTimeout(function(){
      if(!speaking){actor.classList.remove("cc-"+name);}
    },ms);
  }
  function refreshGreeting(){
    var user=q("#loggedUserName");
    var first=(user&&user.textContent||"").trim().split(/\s+/)[0];
    if(first&&first!=="Usuário"&&first!=="Usuário Seller Pro"){
      q("#ccHeroName").textContent=first+"!";
    }
    var dateEl=q("#ccCurrentDate"),timeEl=q("#ccCurrentTime");
    var now=new Date();
    if(dateEl)dateEl.textContent=new Intl.DateTimeFormat("pt-BR",{weekday:"long",day:"2-digit",month:"long"}).format(now);
    if(timeEl)timeEl.textContent=new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit"}).format(now)+" • horário local";
  }
  refreshGreeting();
  document.addEventListener("sellerpro:ready",refreshGreeting);
  window.setInterval(refreshGreeting,60000);

  function routeFromHash(hash){
    if(/^#cc-day$/i.test(hash))return "day";
    if(/^#cc-games$|^#jogos$/i.test(hash))return gamesAuthorized?"games":"home";
    if(/^#cc-library$|^#acessos$|^#materiais$|^#sellerproia$/i.test(hash))return "library";
    return "home";
  }
  function go(view,options){
    if(!panes[view]||(view==="games"&&!gamesAuthorized))return;
    var opts=options||{};
    active=view;
    Object.keys(panes).forEach(function(key){
      var on=key===view;
      panes[key].hidden=!on;
      panes[key].classList.toggle("cc-view-transition",on);
    });
    tabs.forEach(function(tab){
      var isActive=tab.dataset.ccView===view;
      tab.classList.toggle("active",isActive);
      tab.setAttribute("aria-selected",String(isActive));
      tab.tabIndex=isActive?0:-1;
    });
    qa(".nav-link[href^='#']").forEach(function(link){
      var href=link.getAttribute("href");
      var section=link.dataset.ccGo||routeFromHash(href);
      link.classList.toggle("active",section===view && (view==="home"?href==="#topo":view==="day"?href==="#cc-day":view==="games"?href==="#cc-games":href==="#acessos"));
    });
    if(opts.setHash){
      var hash=opts.hash||("#cc-"+view);
      if(location.hash!==hash) history.replaceState(history.state,"",hash);
    }
    if(opts.scroll!==false){
      var destination=opts.target?document.querySelector(opts.target):null;
      (destination||q(".cc-intro")||q("#topo")).scrollIntoView({
        behavior:reduced.matches?"auto":"smooth",
        block:"start"
      });
    }
    if(opts.announce){
      var message=view==="day"?"Aqui está seu checklist! Eu acompanho seu progresso.":view==="library"?"Aqui ficam as ferramentas e os materiais da sua operação.":view==="games"?"A diversão está na aba Jogos: desafio do caminhão e quiz Amazon!":"Bem-vindo de volta ao painel principal!";
      say(message,false);
    }
  }
  tabs.forEach(function(tab,index){
    tab.addEventListener("click",function(){go(tab.dataset.ccView,{setHash:true,scroll:true,announce:true});});
    tab.addEventListener("keydown",function(event){
      if(event.key!=="ArrowRight"&&event.key!=="ArrowLeft"&&event.key!=="Home"&&event.key!=="End")return;
      event.preventDefault();
      var next=event.key==="Home"?0:event.key==="End"?tabs.length-1:(index+(event.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
      tabs[next].focus();
      go(tabs[next].dataset.ccView,{setHash:true,scroll:false,announce:true});
    });
  });
  qa("[data-cc-view]:not(.cc-tab)").forEach(function(el){
    el.addEventListener("click",function(event){
      event.preventDefault();
      go(el.dataset.ccView,{setHash:true,scroll:true,announce:true});
    });
  });
  qa('a[href^="#"]').forEach(function(a){
    var hash=a.getAttribute("href");
    if(!["#topo","#acessos","#materiais","#sellerproia","#cc-day","#cc-library","#cc-games"].includes(hash))return;
    a.addEventListener("click",function(event){
      event.preventDefault();
      var view=routeFromHash(hash);
      go(view,{setHash:true,hash:hash,scroll:true,target:hash==="#materiais"?"#materiais":hash==="#sellerproia"?"#sellerproia":null,announce:true});
    });
  });
  window.addEventListener("hashchange",function(){
    go(routeFromHash(location.hash),{scroll:false});
  });
  go(routeFromHash(location.hash),{scroll:false});
  if(search){
    search.addEventListener("input",function(){
      if(search.value.trim())go("library",{scroll:false});
      if(search.value.trim().length>=2){
        setMood("thinking",1300);
        say("Estou procurando os recursos para você... 🔎",false);
      }
    });
    search.addEventListener("focus",function(){say("Pode procurar! Eu te ajudo a encontrar tudo.",false);});
    document.addEventListener("keydown",function(event){
      var tag=event.target&&event.target.tagName;
      var edit=event.target&&event.target.isContentEditable||["INPUT","TEXTAREA","SELECT"].includes(tag);
      if(((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k")||(event.key==="/"&&!edit&&!event.ctrlKey&&!event.metaKey&&!event.altKey)){
        event.preventDefault();search.focus();go("library",{scroll:false});
      }
    });
  }
  qa(".hub-card").forEach(function(card){
    if(!reduced.matches&&window.matchMedia("(pointer:fine)").matches){
      card.addEventListener("pointermove",function(e){
        var r=card.getBoundingClientRect();
        card.style.setProperty("--cc-card-x",((e.clientX-r.left)/r.width*100).toFixed(1)+"%");
        card.style.setProperty("--cc-card-y",((e.clientY-r.top)/r.height*100).toFixed(1)+"%");
      },{passive:true});
    }
    card.addEventListener("mouseenter",function(){
      if(tiny.matches)return;
      var title=q("h3",card);
      if(title&&active==="library")say("Achei uma opção: "+title.textContent.trim()+".",false);
    },{passive:true});
  });

  function countChecklist(){
    var inputs=qa("#dailyChecklistList input[data-check-id]");
    var total=inputs.length;
    var done=inputs.filter(function(node){return node.checked}).length;
    return {total:total,done:done,pct:total?Math.round(100*done/total):0};
  }
  function filterChecklist(){
    qa("#dailyChecklistList .daily-check-item").forEach(function(row){
      var input=q("input[data-check-id]",row);
      var checked=Boolean(input&&input.checked);
      row.classList.toggle("cc-task-hidden",filter==="pending"&&checked||filter==="done"&&!checked);
    });
    qa("#dailyChecklistList .daily-checklist-heading").forEach(function(heading){
      var after=heading.nextElementSibling;
      var visible=false;
      while(after&&!after.classList.contains("daily-checklist-heading")){
        if(after.classList.contains("daily-check-item")&&!after.classList.contains("cc-task-hidden"))visible=true;
        after=after.nextElementSibling;
      }
      heading.style.display=visible?"":"none";
    });
  }
  function updateProgress(announce){
    var p=countChecklist();
    var counter=p.done+"/"+p.total;
    ["ccStatProgress","ccTabProgress","ccDayNavProgress"].forEach(function(id){var el=q("#"+id);if(el)el.textContent=counter;});
    var foot=q("#ccHeroProgressText");if(foot)foot.textContent=p.pct+"% da sua rotina concluída";
    var ring=q("#ccHomeRing"),meter=q("#ccDayMeter");
    if(ring)ring.style.setProperty("--cc-ring",p.pct+"%");
    if(meter)meter.style.setProperty("--cc-ring",p.pct+"%");
    var ringLabel=q("#ccHomeRingLabel"),percent=q("#ccDayPercent");
    if(ringLabel)ringLabel.textContent=p.pct+"%";
    if(percent)percent.textContent=p.pct+"%";
    var hint=q("#ccDayMeterHint");if(hint)hint.textContent=p.pct===100?"Todas as tarefas concluídas! Excelente trabalho.":p.done===0?"Comece marcando a primeira tarefa da sua rotina.":p.done+" de "+p.total+" atividades concluídas. Continue assim!";
    if(announce&&p.done>lastCompleted){
      if(p.pct===100){setMood("dancing",3400);confetti(stage,30);say("Incrível! Você concluiu sua rotina inteira! Parabéns! 🥳",true);}
      else if(p.done>0){setMood("excited",1500);say("Mais uma tarefa concluída! Você já fez "+p.pct+"% do dia. 🚀",false);}
    }
    lastCompleted=p.done;
    filterChecklist();
  }
  qa(".cc-filter").forEach(function(button){
    button.addEventListener("click",function(){
      filter=button.dataset.ccFilter||"all";
      qa(".cc-filter").forEach(function(btn){
        var selected=btn===button;
        btn.classList.toggle("is-active",selected);
        btn.setAttribute("aria-pressed",String(selected));
      });
      filterChecklist();
    });
  });
  q("#dailyChecklistList").addEventListener("change",function(event){
    if(event.target&&event.target.matches("input[data-check-id]")){
      setTimeout(function(){updateProgress(true);},0);
    }
  });
  var listObserver=new MutationObserver(function(){updateProgress(false);});
  listObserver.observe(q("#dailyChecklistList"),{childList:true});
  document.addEventListener("sellerpro:ready",function(){setTimeout(function(){updateProgress(false);},120);});
  updateProgress(false);
  q("#ccOpenSheetSide").addEventListener("click",function(){q("#openSheetReminder").click();});

  function say(text,withSpeech){
    if(!text)return;
    clearTimeout(bubbleTimer);
    bubble.classList.remove("is-typing");
    if(!motionOK()){bubble.textContent=text;}
    else{
      bubble.textContent="";
      bubble.classList.add("is-typing");
      var chars=Array.from(text),i=0;
      (function type(){
        i=Math.min(chars.length,i+3);
        bubble.textContent=chars.slice(0,i).join("");
        if(i<chars.length)bubbleTimer=window.setTimeout(type,21);
      })();
    }
    if(withSpeech && voiceOn) speak(text);
  }
  function confetti(host,num){
    if(!motionOK()||!host)return;
    var colors=["#ff9747","#ffca9a","#75e9db","#b7a3ff","#fff8e8"];
    for(var i=0;i<(num||17);i++){
      var part=document.createElement("span");
      part.className="cc-confetti";part.style.setProperty("--cc-piece",colors[i%colors.length]);
      part.style.setProperty("--cc-tx",Math.round(Math.random()*275-137)+"px");
      part.style.setProperty("--cc-ty",Math.round(-30-Math.random()*215)+"px");
      part.style.animationDelay=(Math.random()*.2).toFixed(2)+"s";
      host.appendChild(part);
      window.setTimeout((function(node){return function(){node.remove();};})(part),1450);
    }
  }
  if(!reduced.matches&&window.matchMedia("(pointer:fine)").matches){
    var pointerFrame=0;
    stage.addEventListener("pointermove",function(event){
      if(pointerFrame)return;
      var x=event.clientX,y=event.clientY;
      pointerFrame=requestAnimationFrame(function(){
        pointerFrame=0;
        var r=actor.getBoundingClientRect();
        var dx=Math.max(-1,Math.min(1,(x-r.left-r.width/2)/200));
        var dy=Math.max(-1,Math.min(1,(y-r.top-r.height/2)/130));
        actor.style.setProperty("--cc-eye-x",(dx*4).toFixed(1)+"px");
        actor.style.setProperty("--cc-eye-y",(dy*2.5).toFixed(1)+"px");
        actor.style.setProperty("--cc-head-turn",(dx*6).toFixed(1)+"deg");
      });
    },{passive:true});
    stage.addEventListener("pointerleave",function(){
      actor.style.setProperty("--cc-eye-x","0px");
      actor.style.setProperty("--cc-eye-y","0px");
      actor.style.setProperty("--cc-head-turn","0deg");
    });
  }
  actor.addEventListener("click",function(){
    gestureCount++;
    setMood(gestureCount%3===0?"dancing":"excited",1700);
    confetti(stage,gestureCount%3===0?24:12);
    say(gestureCount%3===0?"Gostou da dança? Vamos conversar! 🎉":"Oi! Clique em conversar para pedir ajuda com o HUB.",false);
    openChat();
  });

  // Web Speech synthesis is activated only after explicit user interaction.
  var synth=window.speechSynthesis||null;
  function speak(text){
    if(!voiceOn||!synth||typeof SpeechSynthesisUtterance==="undefined")return;
    try{
      synth.cancel();
      var utterance=new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}]/gu,""));
      utterance.lang="pt-BR";utterance.rate=1.06;utterance.pitch=1.16;utterance.volume=.95;
      var voices=synth.getVoices();
      var preferred=voices.find(function(v){return v.lang.toLowerCase()==="pt-br"})||voices.find(function(v){return /^pt/i.test(v.lang)});
      if(preferred)utterance.voice=preferred;
      utterance.onstart=function(){speaking=true;setMood("speaking");};
      utterance.onend=utterance.onerror=function(){speaking=false;actor.classList.remove("cc-speaking");};
      synth.speak(utterance);
    }catch(err){
      voiceOn=false;
      if(voiceToggle){voiceToggle.setAttribute("aria-pressed","false");voiceToggle.classList.remove("is-on");}
    }
  }
  function toggleVoice(){
    if(!synth||typeof SpeechSynthesisUtterance==="undefined"){appendMessage("bot","Este navegador não oferece leitura em voz alta. Posso continuar conversando por texto.");return;}
    voiceOn=!voiceOn;
    voiceToggle.classList.toggle("is-on",voiceOn);
    voiceToggle.setAttribute("aria-pressed",String(voiceOn));
    voiceToggle.title=voiceOn?"Desativar voz":"Ativar voz em português";
    if(!voiceOn){synth.cancel();actor.classList.remove("cc-speaking");}
    appendMessage("bot",voiceOn?"Voz ativada! Agora vou responder falando também. 🔊":"Pronto! Vou continuar respondendo por texto.");
    if(voiceOn)speak("Voz ativada! Agora você pode falar comigo por aqui!");
  }

  var fab=document.createElement("button");
  fab.type="button";fab.id="ccAssistantFab";fab.className="cc-assistant-fab";
  fab.setAttribute("aria-controls","ccAssistantPanel");fab.setAttribute("aria-expanded","false");
  fab.setAttribute("aria-label","Abrir conversa com o Probot");
  fab.innerHTML='<span class="cc-fab-face"><span class="cc-fab-pip"></span></span><span>Fale com o Probot</span>';
  document.body.appendChild(fab);

  assistantPanel=document.createElement("section");
  assistantPanel.id="ccAssistantPanel";assistantPanel.className="cc-assistant-panel";
  assistantPanel.setAttribute("role","dialog");assistantPanel.setAttribute("aria-label","Conversa com o Probot");
  assistantPanel.setAttribute("aria-hidden","true");assistantPanel.setAttribute("inert","");
  assistantPanel.innerHTML=
   '<div class="cc-chat-head"><div class="cc-chat-avatar" aria-hidden="true"><i class="fa-solid fa-robot"></i></div>'+
   '<div class="cc-chat-head-copy"><strong>Probot • Seu guia Seller Pro</strong><small>Assistente de navegação do HUB</small></div>'+
   '<button type="button" class="cc-chat-sound" id="ccVoiceToggle" aria-label="Ativar voz do Probot" aria-pressed="false" title="Ativar voz em português"><i class="fa-solid fa-volume-high"></i></button>'+
   '<button type="button" class="cc-chat-close" id="ccCloseAssistant" aria-label="Fechar conversa"><i class="fa-solid fa-xmark"></i></button></div>'+
   '<div class="cc-chat-messages" id="ccChatMessages" role="log" aria-live="polite" aria-relevant="additions"></div>'+
   '<div class="cc-chat-suggestions" id="ccQuickChips"></div>'+
   '<form id="ccChatForm" class="cc-chat-form"><button type="button" id="ccMicButton" class="cc-chat-mic" aria-label="Falar com o Probot usando microfone" title="Falar pelo microfone"><i class="fa-solid fa-microphone"></i></button><input id="ccChatInput" autocomplete="off" maxlength="350" placeholder="Pergunte algo ao Probot..." aria-label="Sua mensagem para o Probot">'+
   '<button type="submit" aria-label="Enviar mensagem"><i class="fa-solid fa-paper-plane"></i></button></form>'+
   '<div class="cc-chat-voice-note"><i class="fa-solid fa-circle-info"></i> O Probot orienta sobre o HUB. Para dúvidas de IA, abra o Seller Helper.</div>';
  document.body.appendChild(assistantPanel);
  chatLog=q("#ccChatMessages");chatInput=q("#ccChatInput");voiceToggle=q("#ccVoiceToggle");quickChips=q("#ccQuickChips");
  // Voice recognition is optional and starts only when the user clicks the microphone.
  micBtn=q("#ccMicButton");
  var Recognizer=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognizer||!micBtn){if(micBtn)micBtn.hidden=true;}
  else{
    var recognition=new Recognizer();
    recognition.lang="pt-BR";recognition.continuous=false;recognition.interimResults=false;
    recognition.onstart=function(){micBtn.classList.add("is-listening");micBtn.setAttribute("aria-label","Ouvindo, toque para cancelar");actor.classList.add("cc-listening");say("Estou ouvindo! Pode falar. 🎙️",false);};
    recognition.onend=function(){micBtn.classList.remove("is-listening");micBtn.setAttribute("aria-label","Falar com o Probot usando microfone");actor.classList.remove("cc-listening");};
    recognition.onerror=function(event){if(event.error!=="aborted")appendMessage("bot","Não consegui ouvir. Verifique a permissão do microfone ou escreva sua pergunta.");};
    recognition.onresult=function(event){var words=event.results?.[0]?.[0]?.transcript||"";if(words.trim())submitPrompt(words.trim());};
    micBtn.addEventListener("click",function(){
      if(micBtn.classList.contains("is-listening")){recognition.stop();return;}
      try{recognition.start();}catch(err){appendMessage("bot","O microfone não pôde ser ativado. Você pode escrever para mim.");}
    });
  }

  function appendMessage(who,text,action){
    var item=document.createElement("div");
    item.className="cc-chat-message "+who;
    var avatar=document.createElement("span");
    avatar.className="avatar";avatar.setAttribute("aria-hidden","true");
    avatar.innerHTML=who==="bot"?'<i class="fa-solid fa-robot"></i>':'<i class="fa-solid fa-user"></i>';
    var bubbleContent=document.createElement("div");
    var textBubble=document.createElement("div");
    textBubble.className="bubble";textBubble.textContent=text;
    bubbleContent.appendChild(textBubble);
    if(action&&action.label){
      var link=action.href?document.createElement("a"):document.createElement("button");
      link.className="cc-text-action";link.textContent=action.label+"  ↗";
      if(action.href){
        link.href=action.href;
        if(action.external){link.target="_blank";link.rel="noopener noreferrer";}
      }else if(action.view||action.world){
        link.type="button";link.addEventListener("click",function(){
          if(action.world){
            closeChat();
            document.dispatchEvent(new CustomEvent("sellerpro:probot-open-world",{detail:{room:action.world}}));
            return;
          }
          if(action.view==="games")document.dispatchEvent(new CustomEvent("sellerpro:probot-open-games",{detail:{game:action.game||"truck"}}));
          else go(action.view,{setHash:true,scroll:true,announce:false});
          if(action.view==="games")window.SellerProGames?.show?.(action.game||"truck");
          closeChat();
        });
      }
      bubbleContent.appendChild(link);
    }
    item.appendChild(avatar);item.appendChild(bubbleContent);
    chatLog.appendChild(item);
    chatLog.scrollTop=chatLog.scrollHeight;
  }
  function renderQuickChips(){
    quickChips.textContent="";
    quickTopics.forEach(function(topic){
      var chip=document.createElement("button");chip.type="button";chip.textContent=topic;
      chip.addEventListener("click",function(){submitPrompt(topic);});
      quickChips.appendChild(chip);
    });
  }
  renderQuickChips();
  function openChat(){
    chatOpen=true;
    assistantPanel.classList.add("is-open");
    assistantPanel.setAttribute("aria-hidden","false");
    assistantPanel.removeAttribute("inert");
    fab.setAttribute("aria-expanded","true");
    if(!chatLog.children.length){
      appendMessage("bot","Olá! 👋 Eu sou o Probot, seu guia interativo do Seller Pro. Posso abrir áreas do HUB, acompanhar o checklist e até falar em voz alta. Toque no alto-falante para ativar minha voz!");
    }
    window.setTimeout(function(){if(chatOpen)chatInput.focus();},80);
  }
  function closeChat(){
    chatOpen=false;assistantPanel.classList.remove("is-open");
    assistantPanel.setAttribute("aria-hidden","true");
    assistantPanel.setAttribute("inert","");
    fab.setAttribute("aria-expanded","false");
    if(synth)synth.cancel();
    speaking=false;actor.classList.remove("cc-speaking");
    (q("#ccOpenAssistantTop")||q("#ccTalkHero")||fab).focus();
  }
  fab.addEventListener("click",function(){chatOpen?closeChat():openChat();});
  q("#ccCloseAssistant").addEventListener("click",closeChat);
  voiceToggle.addEventListener("click",toggleVoice);
  ["ccTalkHero","ccOpenHelper","ccOpenAssistantTop","ccAskDay"].forEach(function(id){
    var btn=q("#"+id);if(btn)btn.addEventListener("click",openChat);
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape"&&chatOpen)closeChat();});

  function stripAccent(s){return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
  function replyFor(text){
    var t=stripAccent(text);
    // Acesso secreto ao escritório, inclusive sala ARES demonstrativa.
    if(/\b(3d|tridimensional|escritorio|universo|mundo virtual|ambiente virtual|sala virtual)\b/.test(t)){
      var room=/\b(ares|chamados?|tickets?)\b/.test(t)?"ares":"hub";
      return {message:room==="ares"?"Posso te levar à sala ARES no nosso escritório virtual 3D.":"O escritório virtual está escondido da navegação! Você pode entrar por aqui e encontrar outros suportes.",world:room,label:room==="ares"?"Entrar na sala ARES 3D":"Entrar no escritório 3D"};
    }
    if(/\b(skins?|galeria|visuais|aparencia do probot|roupas? do probot|conquist|miss[oã]es?|recompensas?)\w*/.test(t))return {message:"A coleção do Probot tem 8 skins gratuitas, 20 modelos especiais e 20 conquistas. Cada missão libera uma skin. Veja seu progresso!",view:"games",game:"skins",label:"Abrir skins e conquistas"};
    if(/\b(batalha|duelo|combate|lutar|enfrentar)\b/.test(t))return {message:"Aceito o desafio! A arena de batalha está dentro da nossa área secreta de Jogos.",view:"games",game:"battle",label:"Entrar na batalha"};
    if(/\b(danc|brinc|anim|festa|comemor|pula)\w*/.test(t))return {message:"Eba, hora de me mexer! 🕺 Eu danço e depois a gente volta à operação.",mood:"dancing",confetti:true};
    if(/\b(oi|ola|bom dia|boa tarde|boa noite|tudo bem|quem e voce|probot)\b/.test(t))return {message:"Oi! Que bom te encontrar. Sou o Probot: converso, indico caminhos e acompanho sua rotina. O que vamos fazer hoje?",mood:"excited"};
    if(/\b(jogos?|quiz|perguntas?|caminhao|arremessar|trivia)\b/.test(t))return {message:"Tenho uma área secreta com caminhão, quiz, batalha e 20 skins do Probot. Você quer explorar?",view:"games",game:"truck",label:"Abrir jogos secretos"};
    if(/\b(checklist|rotina|tarefas?|pendentes?|concluid|dia)\b/.test(t))return {message:"Seu checklist tem uma aba exclusiva! Lá você encontra tarefas diárias, filtros, progresso e as quatro planilhas.",view:"day",label:"Abrir meu checklist",mood:"excited"};
    if(/\b(planilhas?|seller cont|contrato|primeira venda)\b/.test(t))return {message:"As quatro planilhas da operação estão no checklist diário. Você também pode consultar os materiais na biblioteca.",view:"day",label:"Ver planilhas no checklist"};
    if(/\b(ares|chamad|atendimento|tickets?)\b/.test(t))return {message:"O ARES é o atalho para acompanhar os atendimentos e chamados do suporte. Posso te levar até lá.",href:"ares.html",label:"Abrir ARES"};
    if(/\b(loja pronta|lojas prontas|onboarding|projeto loja)\b/.test(t))return {message:"Para acompanhar as etapas de Loja Pronta, abra o painel de Lojas Prontas do HUB.",href:"lojas-prontas.html",label:"Abrir Lojas Prontas"};
    if(/\b(estoque|fba|inventario|remessa|envio)\b/.test(t))return {message:"Você pode abrir a área de Estoque para consultar a operação. Os materiais de FBA também ficam na Biblioteca.",href:"estoque.html",label:"Abrir Estoque"};
    if(/\b(ads|publicidade|campanha|acos|tacos|cpc)\b/.test(t))return {message:"O guia de ADS e informações está a um clique. Lá você encontra materiais de apoio à operação de anúncios.",href:"ads-informacoes.html",label:"Abrir guia de ADS"};
    if(/\b(agenda|reuniao|calendario|evento)\b/.test(t))return {message:"A Agenda Seller Pro está disponível para você organizar os compromissos.",href:"agenda.html",label:"Abrir Agenda"};
    if(/\b(sellers?|treinamento|alunos?)\b/.test(t))return {message:"Você pode acessar a listagem de sellers ou usar a Academy Support para materiais de treinamento.",href:"lista-treinamento.html",label:"Abrir Sellers"};
    if(/\b(academy|videos?|aulas?)\b/.test(t))return {message:"Na Academy Support, você encontra os vídeos de apoio da Seller Pro.",href:"videos.html",label:"Abrir Academy Support"};
    if(/\b(ia|inteligencia artificial|seller helper|chatgpt)\b/.test(t))return {message:"Eu sou o guia do HUB. Para consultas que precisam de inteligência artificial, use o Seller Helper.",href:"https://www.sellerhelper.com.br/",external:true,label:"Abrir Seller Helper"};
    if(/\b(ferramenta|acesso|materia|recurso|biblioteca|documento|formulario)\b/.test(t))return {message:"A aba Ferramentas reúne as categorias, formulários, planilhas e demais atalhos da operação.",view:"library",label:"Abrir Ferramentas"};
    if(/\b(pesquis|procur|busc|encontrar)\b/.test(t))return {message:"Você pode pesquisar por assunto no topo do HUB. Use Ctrl + K ou a tecla / para encontrar os recursos."};
    if(/\b(voz|falar|som|ouvir|alto falante|audio|microfone)\b/.test(t))return {message:"Para me ouvir, ative o botão de alto-falante no topo da conversa. A voz depende do navegador e pode ser desligada quando quiser."};
    if(/\b(ajuda|socorro|duvida|nao sei)\b/.test(t))return {message:"Pode contar comigo para navegar! Pergunte por ARES, checklist, planilhas, ADS, Loja Pronta, Agenda ou ferramentas.",mood:"excited"};
    return {message:"Ainda estou aprendendo esse assunto! Sou um assistente de navegação do HUB, não uma IA de respostas gerais. Posso ajudar com checklist, ARES, Loja Pronta, ADS, planilhas ou abrir o Seller Helper para dúvidas mais complexas.",href:"https://www.sellerhelper.com.br/",external:true,label:"Consultar Seller Helper"};
  }
  function submitPrompt(raw){
    var prompt=String(raw||"").trim();if(!prompt)return;
    appendMessage("user",prompt);
    chatInput.value="";
    setMood("thinking",900);
    window.setTimeout(function(){
      var reply=replyFor(prompt);
      appendMessage("bot",reply.message,reply.world?{world:reply.world,label:reply.label}:reply.view?{view:reply.view,game:reply.game,label:reply.label}:reply.href?{href:reply.href,label:reply.label,external:reply.external}:null);
      say(reply.message,voiceOn);
      if(reply.mood)setMood(reply.mood,reply.mood==="dancing"?2800:1600);
      if(reply.confetti)confetti(stage,26);
    },reduced.matches?0:380);
  }
  q("#ccChatForm").addEventListener("submit",function(e){e.preventDefault();submitPrompt(chatInput.value);});
  q("#notificationBell")?.addEventListener("click",function(){say("Aqui ficam as notificações internas. 🔔",false);});
  q("#themeToggle")?.addEventListener("click",function(){say("Gostou da mudança de tema? Eu adoro esse visual! ✨",false);});
  if(motionOK()){
    tipTimer=window.setInterval(function(){
      if(document.hidden||chatOpen||q(".modal-backdrop.open"))return;
      say(autoTips[tipIndex++%autoTips.length],false);
      if(tipIndex%3===0)setMood("excited",1600);
    },10500);
  }
  document.addEventListener("visibilitychange",function(){
    if(document.hidden&&synth){synth.cancel();speaking=false;actor.classList.remove("cc-speaking");}
  });
  if(reduced.addEventListener)reduced.addEventListener("change",function(){
    if(reduced.matches){clearTimeout(bubbleTimer);bubble.classList.remove("is-typing");}
  });
  if(!reduced.matches&&"IntersectionObserver" in window){
    var reveal=qa(".cc-home-module,.cc-stat,.cc-day-progress-card,.cc-day-tip-card");
    var observer=new IntersectionObserver(function(entries,obs){
      entries.forEach(function(entry){if(entry.isIntersecting){entry.target.classList.add("cc-in-view");obs.unobserve(entry.target);}});
    },{threshold:.08,rootMargin:"0px 0px 50px 0px"});
    reveal.forEach(function(el){el.classList.add("cc-reveal");observer.observe(el);});
    document.body.classList.add("cc-reveal-enabled");
  }
  var hour=new Date().getHours();
  say(hour>=18?"Boa noite! O Probot está de olho na operação. 🌙":hour>=12?"Boa tarde! Vem conversar comigo? ☀️":"Bom dia! Pronto para começar? 🚀",false);
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();