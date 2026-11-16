/* Seller Pro HUB 5 — independent arcade + evergreen Amazon operations quiz.
 * Does not read/change seller data, permissions or business applications.
 */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const store={
  get(key){try{return Number(localStorage.getItem(key)||0)||0;}catch{return 0;}},
  set(key,value){try{localStorage.setItem(key,String(value));}catch{}}
};
const quizBank=[
 {cat:"FBA",q:"No programa FBA, quem normalmente faz a armazenagem, separação, embalagem e entrega de pedidos?",a:["A transportadora escolhida pelo comprador","A Amazon, após o recebimento do estoque elegível","A equipe do vendedor em todas as etapas","Somente o fabricante"],correct:1,why:"No FBA, o vendedor envia produtos elegíveis aos centros da Amazon, que assume etapas operacionais de logística e atendimento ao cliente."},
 {cat:"FBM",q:"Em uma venda com logística do vendedor (FBM), quem é responsável por preparar e enviar o pedido?",a:["A própria Amazon em qualquer situação","O vendedor ou seus parceiros logísticos","O cliente que fez a compra","O centro de distribuição FBA"],correct:1,why:"No FBM, a operação logística fica com o vendedor e/ou seus prestadores."},
 {cat:"DBA",q:"No DBA (Delivery by Amazon), qual atividade normalmente permanece com o vendedor?",a:["Embalar o produto e preparar a etiqueta","Armazenar o produto nos centros FBA","Entregar pessoalmente ao cliente","Não acompanhar nenhum pedido"],correct:0,why:"No DBA, o vendedor prepara a embalagem e a etiqueta, enquanto a entrega é realizada pela rede logística parceira da Amazon."},
 {cat:"Catálogo",q:"Para que serve o ASIN na Amazon?",a:["Identificar um produto no catálogo da Amazon","Registrar uma reclamação da transportadora","Indicar o lucro líquido","Substituir o CNPJ da empresa"],correct:0,why:"ASIN é o identificador de um item no catálogo da Amazon, diferente do SKU usado pelo vendedor."},
 {cat:"Inventário",q:"O SKU é utilizado principalmente para:",a:["Identificar internamente itens e variações no estoque do vendedor","Substituir uma nota fiscal","Calcular automaticamente o ACOS","Selecionar o método de pagamento"],correct:0,why:"SKU é um código de controle de estoque definido pelo vendedor para seus itens."},
 {cat:"Publicidade",q:"Em anúncios patrocinados com CPC, o anunciante normalmente paga quando:",a:["O anúncio recebe um clique","O anúncio é exibido uma única vez","O cliente escreve uma avaliação","Uma oferta é cadastrada"],correct:0,why:"CPC significa custo por clique. O valor cobrado depende dos cliques e das regras da campanha."},
 {cat:"Publicidade",q:"O que significa ACOS em uma campanha de Sponsored Products?",a:["Custos publicitários divididos pelas vendas atribuídas aos anúncios","Número total de caixas no FBA","Lucro contábil do negócio","Tempo de entrega ao cliente"],correct:0,why:"ACOS relaciona gasto em publicidade com vendas atribuídas. É uma métrica de eficiência da campanha, não de lucro final."},
 {cat:"Publicidade",q:"O que indica o CTR em publicidade digital?",a:["Proporção de cliques em relação às impressões","Prazo de recebimento FBA","Peso do pedido","Custo fixo de armazenagem"],correct:0,why:"CTR é a taxa de cliques, calculada a partir de cliques e impressões."},
 {cat:"Publicidade",q:"Um ROAS mais alto normalmente representa:",a:["Mais receita atribuída por unidade monetária investida em anúncios","Mais caixas por palete","Um anúncio necessariamente sem custo","Mais devoluções no mesmo mês"],correct:0,why:"ROAS é a razão entre receitas atribuídas e gasto publicitário. Não inclui sozinho os demais custos da operação."},
 {cat:"Publicidade",q:"Qual recurso ajuda a evitar que anúncios apareçam para buscas irrelevantes?",a:["Segmentação negativa","Remover o preço de todos os anúncios","Desativar o inventário","Alterar o CNPJ"],correct:0,why:"Negativar termos de pesquisa ou alvos, quando aplicável, ajuda a reduzir tráfego irrelevante."},
 {cat:"Qualidade",q:"Qual prática ajuda o cliente a entender melhor um produto antes de comprar?",a:["Usar fotos nítidas que representem corretamente o item","Ocultar dimensões importantes","Adicionar marcas de terceiros às fotos","Informar características não confirmadas"],correct:0,why:"Imagens fiéis e informações corretas ajudam o cliente a tomar uma decisão de compra consciente."},
 {cat:"Qualidade",q:"Uma descrição de produto deve priorizar:",a:["Características reais e informações úteis","Garantias de resultados sem comprovação","Exageros sobre benefícios não verificados","Somente palavras repetidas"],correct:0,why:"Conteúdo útil, verdadeiro e fácil de entender é essencial para uma boa página de produto."},
 {cat:"Catálogo",q:"Ao listar uma variação de cor de um produto, qual cuidado é importante?",a:["Informar claramente a variante correta","Usar foto de outra cor sem avisar","Unificar produtos sem relação","Omitir todas as medidas"],correct:0,why:"Cada variação deve corresponder ao item real que o cliente receberá."},
 {cat:"FBA",q:"Antes de enviar um produto ao FBA, o que deve ser conferido?",a:["Elegibilidade, identificação e requisitos de preparação","Somente a cor do caminhão","A quantidade de seguidores","A previsão do tempo do comprador"],correct:0,why:"A elegibilidade e os requisitos de preparação/rotulagem variam conforme o produto."},
 {cat:"Logística",q:"Qual é uma consequência possível de dados de estoque incorretos?",a:["Rupturas ou promessas de venda sem disponibilidade real","Aumento automático de lucro","Dispensa de conferir pedidos","Eliminação de todas as taxas"],correct:0,why:"Estoque desatualizado pode prejudicar a operação e a experiência do cliente."},
 {cat:"Pedidos",q:"Para manter uma boa experiência de compra, qual prática é recomendada?",a:["Acompanhar pedidos e prazos de despacho","Ignorar o painel de pedidos","Deixar todos os tickets sem resposta","Enviar produtos diferentes dos anunciados"],correct:0,why:"Monitorar pedidos e cumprir os prazos aplicáveis é parte fundamental do atendimento."},
 {cat:"Marca",q:"Por que é importante verificar a autorização ao vender produtos de uma marca?",a:["Para respeitar direitos de marca e requisitos do marketplace","Para garantir que o anúncio será o primeiro","Para dispensar o controle de estoque","Para ignorar todas as políticas"],correct:0,why:"O uso de marcas deve respeitar direitos de terceiros e as condições aplicáveis da Amazon."},
 {cat:"Financeiro",q:"Ao estimar a margem de um produto, o que deve ser considerado?",a:["Custo de compra, tributos, tarifas, logística e publicidade, quando aplicáveis","Somente o preço do concorrente","Apenas a quantidade de visualizações","Somente o valor do cupom"],correct:0,why:"A margem depende da receita líquida e de todos os custos relevantes da operação."},
 {cat:"Métricas",q:"Uma campanha com muitos cliques e poucas compras pode indicar:",a:["Necessidade de analisar anúncio, público, preço e conversão","Lucro necessariamente elevado","Ausência completa de gastos","Que não é preciso revisar nada"],correct:0,why:"Cliques sem vendas justificam investigar a intenção da busca, qualidade da oferta e desempenho."},
 {cat:"Segurança",q:"Quando um produto pode exigir documentos regulatórios ou de segurança, o melhor caminho é:",a:["Verificar os requisitos oficiais antes de anunciar ou enviar","Ignorar a categoria do produto","Escolher uma categoria aleatória","Afirmar que não há risco"],correct:0,why:"Exigências podem variar por categoria, produto e regulamentação. Consulte os requisitos atuais."},
 {cat:"FBA",q:"No FBA, por que acompanhar o recebimento da remessa é importante?",a:["Para identificar conferências pendentes ou divergências","Porque o estoque é sempre recebido imediatamente","Para criar avaliações de clientes","Para eliminar todas as tarifas"],correct:0,why:"Acompanhar o status e a quantidade recebida permite investigar divergências quando necessário."},
 {cat:"Publicidade",q:"Qual é uma boa prática antes de aumentar muito o orçamento de uma campanha?",a:["Verificar métricas, margem e objetivo da campanha","Aumentar sem analisar resultados","Parar de medir ACOS","Aumentar todas as palavras-chave igualmente"],correct:0,why:"A decisão deve considerar desempenho, disponibilidade de estoque e objetivos da operação."},
 {cat:"Qualidade",q:"Por que informar dimensões e características corretas no anúncio?",a:["Para reduzir dúvidas, expectativas incorretas e devoluções","Para mudar o tipo de conta automaticamente","Para garantir a Buy Box","Para substituir fotografias"],correct:0,why:"Informações corretas reduzem desencontros entre expectativa e item recebido."},
 {cat:"Atendimento",q:"Se uma remessa apresenta divergência de unidades, qual ação costuma ser útil?",a:["Organizar notas, comprovantes, identificadores e registros do recebimento","Apagar todos os comprovantes","Criar outro ASIN aleatório","Ignorar a diferença"],correct:0,why:"Documentação organizada facilita o suporte e a análise de ocorrências."},
 {cat:"Catálogo",q:"O que é uma oferta de produto?",a:["As condições comerciais de um vendedor para um item do catálogo","Um novo código de CNPJ","A garantia de primeira posição na busca","Uma campanha publicitária obrigatória"],correct:0,why:"Diversos vendedores podem apresentar ofertas para itens de um mesmo catálogo, respeitando as regras aplicáveis."}
];
const gamePrefix="sellerProHubArcadeV5:";
const W=900,H=420,gravity=640,bedY=290,ground=370;
function launchSound(kind){
  if(window.SellerProCinematic?.sound)window.SellerProCinematic.sound(kind);
}
function spark(x,y,n=20){if(window.SellerProCinematic?.readPreferences?.().particle!==false)window.SellerProCinematic?.unlock?.("buddy");}
function fitCanvas(canvas){
  const r=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(W*r);canvas.height=Math.round(H*r);
  const ctx=canvas.getContext("2d");ctx.setTransform(r,0,0,r,0,0);return ctx;
}
function init(){
  const pane=$("#cc-games"),canvas=$("#fxTruckCanvas");
  if(!pane||!canvas)return;
  const ctx=fitCanvas(canvas),angle=$("#fxAngle"),power=$("#fxPower");
  const state={time:0,last:0,active:false,raf:0,score:0,shots:0,box:null,trail:[],effects:[],best:store.get(gamePrefix+"truckBest"),finished:false};
  const vstate={round:[],index:0,correct:0,answered:false,best:store.get(gamePrefix+"quizBest")};
  $("#fxTruckBest").textContent=state.best;$("#fxQuizBest").textContent=vstate.best;
  function feedback(message,status=""){
    const n=$("#fxTruckFeedback");n.textContent=message;n.classList.remove("is-good","is-bad");if(status)n.classList.add("is-"+status);
  }
  function updateTruckUI(){
    $("#fxTruckScore").textContent=state.score;
    $("#fxTruckShots").textContent=state.shots+" / 10";
    $("#fxTruckBest").textContent=state.best;
    $("#fxLaunchBox").disabled=Boolean(state.box)||state.finished;
  }
  function truckX(){return 545+Math.sin(state.time*1.23)*(56+Math.min(state.score*4,26));}
  function drawBackdrop(){
    const bg=ctx.createLinearGradient(0,0,0,H);
    bg.addColorStop(0,"#0c3355");bg.addColorStop(.69,"#092239");bg.addColorStop(1,"#111e2d");ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
    ctx.strokeStyle="rgba(124,203,244,.08)";ctx.lineWidth=1;
    for(let x=0;x<W;x+=45){ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x,ground);ctx.stroke();}
    for(let y=70;y<ground;y+=45){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    // Fictional logistics hub warehouses, not official Amazon signage.
    for(let i=0;i<8;i++){
      let x=i*120-20,w=88,h=90+(i%4)*28;
      ctx.fillStyle=i%3===0?"#193a52":"#173047";ctx.fillRect(x,ground-h,w,h);
      ctx.fillStyle="rgba(115,193,230,.1)";
      for(let j=0;j<3;j++){ctx.fillRect(x+14+j*23,ground-h+22,11,19);}
    }
    const floor=ctx.createLinearGradient(0,ground,0,H);floor.addColorStop(0,"#283743");floor.addColorStop(1,"#131b25");ctx.fillStyle=floor;ctx.fillRect(0,ground,W,H-ground);
    ctx.fillStyle="#f2c078";for(let i=0;i<16;i++)ctx.fillRect(i*72+(state.time*25)%72,394,35,4);
    ctx.fillStyle="#e8f4ff";ctx.font="900 15px system-ui";ctx.fillText("SELLER PRO  •  CENTRO LOGÍSTICO",24,38);
    ctx.fillStyle="#8fc6e3";ctx.font="600 12px system-ui";ctx.fillText("MISSÃO: ENVIAR AS ENCOMENDAS",24,58);
    ctx.fillStyle="#88dbd7";ctx.textAlign="right";ctx.fillText("FBA  /  DOCA 07",W-23,37);ctx.textAlign="left";
  }
  function roundedRect(x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke();}
  }
  function drawTruck(){
    const x=truckX(),t=state.time;
    ctx.save();ctx.translate(x,0);
    // container: open on top for receiving projectile
    roundedRect(5,bedY+9,179,58,8,"#f2a33c","#f7c47a");
    ctx.fillStyle="#122b3c";ctx.fillRect(20,bedY+1,148,20);
    ctx.fillStyle="rgba(255,224,173,.42)";ctx.fillRect(9,bedY+34,171,3);
    ctx.fillStyle="#37291b";ctx.font="900 14px system-ui";ctx.fillText("amazon",54,bedY+48);
    ctx.beginPath();ctx.arc(124,bedY+51,20,0,Math.PI,false);ctx.strokeStyle="#41351e";ctx.lineWidth=3;ctx.stroke();
    // cab
    ctx.beginPath();ctx.moveTo(182,bedY+30);ctx.lineTo(194,bedY-4);ctx.lineTo(236,bedY-4);ctx.lineTo(260,bedY+31);ctx.lineTo(260,bedY+60);ctx.lineTo(183,bedY+60);ctx.closePath();
    ctx.fillStyle="#f4ad4d";ctx.fill();ctx.strokeStyle="#f9d7a4";ctx.lineWidth=3;ctx.stroke();
    ctx.fillStyle="#16415b";ctx.beginPath();ctx.moveTo(203,bedY+4);ctx.lineTo(234,bedY+4);ctx.lineTo(247,bedY+28);ctx.lineTo(196,bedY+28);ctx.closePath();ctx.fill();
    ctx.fillStyle="#ffd98b";ctx.fillRect(254,bedY+44,10,9);
    ctx.fillStyle="#101e2d";[47,206].forEach(wheel=>{
      ctx.beginPath();ctx.arc(wheel,bedY+67,17,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.arc(wheel,bedY+67,8,0,Math.PI*2);ctx.fillStyle="#8caec2";ctx.fill();ctx.fillStyle="#101e2d";
    });
    ctx.fillStyle="#88e3d2";ctx.font="700 11px system-ui";ctx.fillText("ENTREGAS",184,bedY+55);
    ctx.restore();
    ctx.save();ctx.strokeStyle="rgba(99,240,205,.47)";ctx.setLineDash([5,7]);ctx.lineWidth=2;ctx.strokeRect(x+22,bedY-4,152,34);ctx.restore();
  }
  function drawCrate(x,y,size,tilt=0){
    ctx.save();ctx.translate(x,y);ctx.rotate(tilt);
    roundedRect(-size/2,-size/2,size,size,3,"#db9b51","#ffe0b6");
    ctx.fillStyle="#ffcf82";ctx.fillRect(-size/2+4,-size/2+2,size-8,4);
    ctx.fillStyle="#ad7138";ctx.fillRect(-3,-size/2+2,6,size-4);
    ctx.fillStyle="#6c472b";ctx.font="900 "+Math.max(7,size*.27)+"px system-ui";ctx.textAlign="center";ctx.fillText("AMZ",0,7);ctx.textAlign="left";ctx.restore();
  }
  function drawCannon(){
    ctx.save();ctx.translate(100,337);
    ctx.fillStyle="rgba(1,10,19,.42)";ctx.beginPath();ctx.ellipse(0,28,65,11,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(0,0,36,0,Math.PI*2);ctx.fillStyle="#ffbc6a";ctx.fill();
    ctx.beginPath();ctx.arc(0,0,26,0,Math.PI*2);ctx.fillStyle="#284b67";ctx.fill();
    const rad=Number(angle.value)*Math.PI/180;
    ctx.rotate(-rad);roundedRect(0,-12,84,24,9,"#bfd3e5","#fce1b0");
    ctx.fillStyle="#ffb365";ctx.fillRect(70,-13,10,26);
    ctx.restore();
    // Aim preview, limited to useful points.
    if(!state.box){
      const v=470+(Number(power.value)-45)/55*210,vx=v*Math.cos(rad),vy=-v*Math.sin(rad);
      ctx.setLineDash([3,11]);ctx.strokeStyle="rgba(252,191,110,.62)";ctx.lineWidth=2;ctx.beginPath();
      for(let t=0;t<1.6;t+=.08){
        const x=100+vx*t,y=337+vy*t+.5*gravity*t*t;
        if(y>ground||x>W)break;
        if(t===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();ctx.setLineDash([]);
      drawCrate(100,337,24,-rad);
    }
  }
  function drawFx(){
    for(const e of state.effects){
      const alpha=Math.max(0,e.life/e.max);
      ctx.fillStyle="rgba("+e.r+","+e.g+","+e.b+","+alpha+")";
      ctx.beginPath();ctx.arc(e.x,e.y,Math.max(1,e.sz*alpha),0,Math.PI*2);ctx.fill();
    }
  }
  function render(){
    if(!ctx)return;
    ctx.clearRect(0,0,W,H);drawBackdrop();drawTruck();drawCannon();
    if(state.box){
      ctx.strokeStyle="rgba(255,203,119,.52)";ctx.lineWidth=3;ctx.beginPath();
      state.trail.forEach((p,i)=>{if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);});ctx.stroke();
      drawCrate(state.box.x,state.box.y,32,state.box.spin);
    }
    drawFx();
  }
  function explode(x,y,good){
    for(let i=0;i<24;i++){
      let t=Math.random()*Math.PI*2,v=65+Math.random()*130;
      state.effects.push({x,y,vx:Math.cos(t)*v,vy:Math.sin(t)*v-60,life:.55+Math.random()*.45,max:1,r:good?126:255,g:good?247:163,b:good?180:99,sz:2+Math.random()*5});
    }
  }
  function finishShot(success){
    const x=state.box?.x||560,y=state.box?.y||330;
    state.box=null;state.trail=[];
    if(success){state.score++;feedback("Entrega perfeita! A caixa entrou na carroceria. +1 ponto 🚀","good");launchSound("win");document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"truck_hits"}}));}
    else{feedback("Quase! Ajuste ângulo e força e tente acertar a carroceria.","bad");launchSound("damage");}
    explode(x,y,success);
    if(state.score>state.best){state.best=state.score;store.set(gamePrefix+"truckBest",state.best);}
    if(state.shots>=10){
      state.finished=true;
      feedback("Rodada encerrada: "+state.score+" de 10 entregas! Clique em Reiniciar para jogar novamente.",state.score>=5?"good":"bad");
      if(state.score>=8)window.SellerProCinematic?.unlock?.("navigator");
    }
    updateTruckUI();
  }
  function tick(dt){
    state.time+=dt;
    state.effects=state.effects.filter(e=>{
      e.life-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.vy+=270*dt;return e.life>0;
    });
    if(state.box){
      const b=state.box,oldY=b.y;
      b.vy+=gravity*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.spin+=dt*4;
      if(state.trail.length===0||state.time%0.05<dt){
        state.trail.push({x:b.x,y:b.y});
        if(state.trail.length>25)state.trail.shift();
      }
      const x=truckX();
      if(b.vy>0&&oldY<bedY+7&&b.y>=bedY+7&&b.x>=x+25&&b.x<=x+173){finishShot(true);}
      else if(b.y>=ground-5||b.x>W+30||b.y>H+30){finishShot(false);}
    }
  }
  function awake(){return !document.hidden&&!pane.hidden&&!$("#fxTruckScreen").hidden;}
  function animate(timestamp){
    state.raf=0;
    if(!awake()){state.active=false;return;}
    if(!state.active){state.active=true;state.last=timestamp;}
    const dt=Math.min((timestamp-state.last)/1000,.032);state.last=timestamp;
    tick(Math.max(0,dt));render();
    state.raf=requestAnimationFrame(animate);
  }
  function resume(){
    if(!awake()){render();return;}
    if(!state.raf){state.active=false;state.raf=requestAnimationFrame(animate);}
  }
  function launch(){
    if(state.box||state.finished||$("#fxTruckScreen").hidden)return;
    const theta=Number(angle.value)*Math.PI/180;
    const speed=470+(Number(power.value)-45)/55*210;
    state.box={x:100,y:337,vx:speed*Math.cos(theta),vy:-speed*Math.sin(theta),spin:0};
    state.shots++;
    updateTruckUI();feedback("Caixa lançada! Observe a trajetória e o movimento do caminhão.");launchSound("blast");resume();
  }
  function restartTruck(){
    state.score=0;state.shots=0;state.time=0;state.box=null;state.trail=[];state.effects=[];state.finished=false;
    updateTruckUI();feedback("Nova rodada! Ajuste a mira e acerte as 10 caixas.");render();resume();
  }
  $("#fxLaunchBox").addEventListener("click",launch);
  $("#fxTruckReset").addEventListener("click",restartTruck);
  angle.addEventListener("input",()=>{$("#fxAngleLabel").textContent=angle.value+"°";render();});
  power.addEventListener("input",()=>{$("#fxPowerLabel").textContent=power.value+"%";render();});
  canvas.addEventListener("click",()=>{launch();});
  document.addEventListener("keydown",e=>{
    const tag=e.target?.tagName||"";
    if(pane.hidden||$("#fxTruckScreen").hidden||["INPUT","SELECT","TEXTAREA","BUTTON"].includes(tag)||e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==="Space"){e.preventDefault();launch();}
    if(e.code==="ArrowUp"){e.preventDefault();angle.value=String(Math.min(70,Number(angle.value)+1));angle.dispatchEvent(new Event("input"));}
    if(e.code==="ArrowDown"){e.preventDefault();angle.value=String(Math.max(30,Number(angle.value)-1));angle.dispatchEvent(new Event("input"));}
  });

  function shuffle(items){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function resetQuiz(){
    vstate.round=shuffle(quizBank).slice(0,10).map(q=>{
      const mapped=shuffle(q.a.map((text,i)=>({text,correct:i===q.correct})));
      return {cat:q.cat,q:q.q,options:mapped,why:q.why};
    });
    vstate.index=0;vstate.correct=0;vstate.answered=false;
    renderQuestion();
  }
  function renderQuestion(){
    const ix=vstate.index,total=vstate.round.length;
    $("#fxQuizScore").textContent=vstate.correct;
    $("#fxQuizQuestionCount").textContent=Math.min(ix+1,total)+" / "+total;
    $("#fxQuizProgress").style.width=(ix/total*100)+"%";
    const list=$("#fxQuizOptions");list.replaceChildren();
    $("#fxQuizNext").hidden=true;
    const explanation=$("#fxQuizExplanation");explanation.hidden=true;explanation.replaceChildren();
    if(ix>=total){
      $("#fxQuizQuestionCount").textContent=total+" / "+total;
      $("#fxQuizProgress").style.width="100%";
      $("#fxQuizCategory").textContent="RESULTADO DA RODADA";
      $("#fxQuizQuestion").textContent=vstate.correct>=8?"Excelente! Você domina o básico da operação.":"Desafio concluído! Continue praticando.";
      const p=document.createElement("div");p.className="fx-quiz-summary";
      p.textContent="Você acertou "+vstate.correct+" de "+total+" perguntas. "+(vstate.correct>=8?"Ótimo desempenho!":"Revise as explicações e tente uma nova rodada.");
      list.append(p);
      $("#fxQuizNext").hidden=false;$("#fxQuizNext").textContent="Jogar novamente ↻";$("#fxQuizNext").dataset.end="true";
      if(vstate.correct>=8)launchSound("win");
      return;
    }
    const question=vstate.round[ix];
    vstate.answered=false;
    $("#fxQuizNext").dataset.end="false";
    $("#fxQuizCategory").textContent=question.cat.toUpperCase();
    $("#fxQuizQuestion").textContent=question.q;
    question.options.forEach((option,index)=>{
      const btn=document.createElement("button");btn.type="button";btn.className="fx-quiz-option";
      const letter=document.createElement("span");letter.textContent=String.fromCharCode(65+index);
      const label=document.createElement("span");label.textContent=option.text;
      btn.append(letter,label);
      btn.addEventListener("click",()=>answerQuiz(index));
      list.append(btn);
    });
  }
  function answerQuiz(index){
    if(vstate.answered||vstate.index>=vstate.round.length)return;
    vstate.answered=true;
    const q=vstate.round[vstate.index],ok=q.options[index].correct;
    if(ok){vstate.correct++;launchSound("win");document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"quiz_correct"}}));}else{launchSound("damage");}
    $$(".fx-quiz-option").forEach((btn,i)=>{
      btn.disabled=true;btn.classList.toggle("is-correct",Boolean(q.options[i].correct));
      btn.classList.toggle("is-incorrect",i===index&&!ok);
    });
    const note=$("#fxQuizExplanation");note.replaceChildren();
    const heading=document.createElement("strong");heading.textContent=ok?"✓ Resposta correta!":"✦ Quase! A resposta correta era:";
    const paragraph=document.createElement("span");paragraph.textContent=ok?q.why:(q.options.find(o=>o.correct)?.text||"")+" — "+q.why;
    note.append(heading,paragraph);note.hidden=false;
    $("#fxQuizScore").textContent=vstate.correct;
    $("#fxQuizProgress").style.width=((vstate.index+1)/vstate.round.length*100)+"%";
    if(vstate.correct>vstate.best){vstate.best=vstate.correct;store.set(gamePrefix+"quizBest",vstate.best);$("#fxQuizBest").textContent=vstate.best;}
    const next=$("#fxQuizNext");next.hidden=false;next.textContent=vstate.index===vstate.round.length-1?"Ver meu resultado ↗":"Próxima pergunta →";
  }
  $("#fxQuizNext").addEventListener("click",()=>{
    if($("#fxQuizNext").dataset.end==="true"){resetQuiz();return;}
    if(!vstate.answered)return;vstate.index++;renderQuestion();
  });
  $("#fxQuizReset").addEventListener("click",resetQuiz);
  function choose(which){
    const valid=["truck","quiz","battle","skins"];
    if(!valid.includes(which))which="truck";
    const truck=which==="truck";
    $("#fxTruckScreen").hidden=!truck;
    $("#fxQuizScreen").hidden=which!=="quiz";
    $("#fxBattleScreen").hidden=which!=="battle";
    $("#fxSkinsScreen").hidden=which!=="skins";
    if(which!=="battle")window.SellerProCinematic?.stopBattle?.();
    $("[data-fx-game]").forEach(btn=>{const active=btn.dataset.fxGame===which;btn.classList.toggle("is-selected",active);btn.setAttribute("aria-pressed",String(active));});
    if(truck)resume();else{state.active=false;if(state.raf)cancelAnimationFrame(state.raf);state.raf=0;}
    if(which==="battle")window.SellerProCinematic?.beginBattleInGames?.();
    if(which==="skins")window.SellerProSkins?.refresh?.();
  }
  $$("[data-fx-game]").forEach(btn=>btn.addEventListener("click",()=>choose(btn.dataset.fxGame)));
  const observer=new MutationObserver(()=>{if(pane.hidden)window.SellerProCinematic?.stopBattle?.();resume();});
  observer.observe(pane,{attributes:true,attributeFilter:["hidden"]});
  observer.observe($("#fxTruckScreen"),{attributes:true,attributeFilter:["hidden"]});
  document.addEventListener("visibilitychange",()=>{if(document.hidden&&state.raf){cancelAnimationFrame(state.raf);state.raf=0;state.active=false;}else resume();});
  window.addEventListener("resize",()=>{if(!state.active)render();},{passive:true});
  window.SellerProGames={
    open:(name)=>{
      const game=["truck","quiz","battle","skins"].includes(name)?name:"truck";
      document.dispatchEvent(new CustomEvent("sellerpro:probot-open-games",{detail:{game}}));
      choose(game);
    },
    show:choose,
    getRecords:()=>({truck:state.best,quiz:vstate.best})
  };
  resetQuiz();updateTruckUI();render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();