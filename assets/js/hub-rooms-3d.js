/* Seller Pro 3D Rooms — original geometries, low-poly interactive walkthrough.
 * ARES 3D is explicitly illustrative and does not query or update live tickets.
 */
export function createRoomSystem(THREE,opts){
  const {scene,group,root,mats,colors,clickTargets}=opts;
  const roomMap={
    hub:{title:"Recepção Central",x:0,z:0,yaw:0,detail:"Escritório Seller Pro • área compartilhada"},
    control:{title:"Sala de Controle Geral",x:0,z:-49,yaw:Math.PI,detail:"Monitores interativos • operação"},
    meeting:{title:"Sala de Reuniões",x:0,z:-98,yaw:Math.PI,detail:"Agenda • reuniões e calls"},
    academy:{title:"Academy & Treinamento",x:0,z:49,yaw:0,detail:"Cursos • vídeos • formação"},
    lojas:{title:"Estúdio Loja Pronta",x:0,z:98,yaw:0,detail:"Projetos e implantação de lojas"},
    stock:{title:"Armazém de Estoque",x:49,z:0,yaw:Math.PI/2,detail:"Estantes, caixas, esteira e docas"},
    ads:{title:"Laboratório ADS",x:98,z:0,yaw:Math.PI/2,detail:"Gráficos e campanhas patrocinadas"},
    ares:{title:"Sala ARES 3D",x:-49,z:0,yaw:-Math.PI/2,detail:"Tickets ilustrativos • ARES real preservado"},
    support:{title:"Escritório dos Suportes",x:-98,z:0,yaw:-Math.PI/2,detail:"Mesas da equipe • sellers"}
  };
  const visualGroups=[],motion=[],allMaterials=[],createdTextures=[];
  const destinations={
    control:{id:"home",view:"home",title:"Visão Geral"},
    meeting:{id:"meeting",href:"agenda.html",title:"Agenda"},
    academy:{id:"academy",href:"videos.html",title:"Academy"},
    lojas:{id:"lojas",href:"lojas-prontas.html",title:"Loja Pronta"},
    stock:{id:"stock",href:"estoque.html",title:"Estoque"},
    ads:{id:"ads",href:"ads-informacoes.html",title:"ADS"},
    ares:{id:"ares",href:"ares.html",title:"ARES"},
    support:{id:"sellers",href:"lista-treinamento.html",title:"Sellers"}
  };
  const register=(mesh,destination)=>{if(mesh&&destination){mesh.userData.station=destination;clickTargets.push(mesh);}return mesh;};
  let current="hub";
  const glow=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,side:THREE.DoubleSide});
  const box=(w,h,d,mat,x=0,y=0,z=0,parent=group)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);parent.add(m);return m;
  };
  const tube=(radius,length,color,x,y,z,parent=group)=>{
    const obj=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,8),glow(color));
    obj.position.set(x,y,z);parent.add(obj);return obj;
  };
  const panelTexture=(title,kicker,detail,accent,mode)=>{
    const c=document.createElement("canvas");c.width=1024;c.height=576;
    const a=c.getContext("2d"),hex="#"+new THREE.Color(accent).getHexString();
    a.fillStyle="#092036";a.fillRect(0,0,1024,576);
    const grad=a.createLinearGradient(0,0,1024,576);grad.addColorStop(0,"#18344b");grad.addColorStop(1,"#071522");
    a.fillStyle=grad;a.fillRect(0,0,1024,576);
    a.strokeStyle=hex;a.lineWidth=8;a.strokeRect(17,17,990,541);
    a.fillStyle=hex;a.fillRect(35,38,9,63);
    a.font="bold 25px system-ui";a.fillStyle="#a9c8dc";a.fillText(kicker.toUpperCase(),62,79);
    a.font="bold 52px system-ui";a.fillStyle="#f1f7fd";a.fillText(title.slice(0,32),61,155);
    a.font="27px system-ui";a.fillStyle="#a7bed3";a.fillText(detail.slice(0,56),62,204);
    if(mode==="chart"){
      const bars=[130,176,122,226,193,273,242,311];
      bars.forEach((v,i)=>{a.fillStyle=i>5?hex:"#40889b";a.fillRect(70+i*111,530-v,65,v-50);});
      a.strokeStyle="#9dfff0";a.lineWidth=8;a.beginPath();bars.forEach((v,i)=>{if(i===0)a.moveTo(103,499-v);else a.lineTo(103+i*111,499-v);});a.stroke();
    }else if(mode==="tickets"){
      for(let i=0;i<3;i++){
        const x=55+i*313;
        a.fillStyle="rgba(164,151,255,.18)";a.fillRect(x,265,280,230);
        a.strokeStyle=hex;a.lineWidth=2;a.strokeRect(x,265,280,230);
        a.fillStyle="#d7dcff";a.font="bold 27px monospace";a.fillText("TICKET "+(100+i*41),x+18,321);
        a.fillStyle=hex;a.fillRect(x+18,353,96,13);
        a.fillStyle="#6e8ba6";a.fillRect(x+18,394,230,10);a.fillRect(x+18,416,165,10);
      }
    }else{
      a.fillStyle=hex;a.globalAlpha=.46;
      for(let i=0;i<11;i++)a.fillRect(62+i*85,315+(i%3)*36,56,96);
      a.globalAlpha=1;
    }
    const texture=new THREE.CanvasTexture(c);
    texture.colorSpace=THREE.SRGBColorSpace;createdTextures.push(texture);
    return texture;
  };
  const createSign=(parent,headline,sub,accent,x,y,z,w=8,h=4.1,mode="chart")=>{
    box(w+.26,h+.26,.2,mats.dark,x,y,z-.12,parent);
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:panelTexture(headline,"SELLER PRO • "+sub,mode==="tickets"?"TICKETS DE EXEMPLO • SEM DADOS REAIS":mode==="chart"?"CENTRAL INTERATIVA • INDICADORES VISUAIS":"SIMULAÇÃO 3D",accent,mode),side:THREE.DoubleSide,toneMapped:false}));
    mesh.position.set(x,y,z+.04);parent.add(mesh);return mesh;
  };
  const createCorridor=(id,x,z,rotate,accent)=>{
    const path=new THREE.Group();path.position.set(x,0,z);path.rotation.y=rotate;group.add(path);
    box(8,.19,27,mats.floor,0,.04,0,path);
    const lane=glow(accent,.38);
    box(.09,.018,27,lane,-2.95,.18,0,path);box(.09,.018,27,lane,2.95,.18,0,path);
    // Open segmented tunnel: archways frame the travel, allowing a real corridor view.
    for(let i=-5;i<=5;i++){
      const d=i*2.4;
      box(.16,6.8,.20,mats.steel,-3.8,3.4,d,path);
      box(.16,6.8,.20,mats.steel,3.8,3.4,d,path);
      box(7.72,.15,.22,mats.steel,0,6.78,d,path);
      box(7.2,.11,.14,i%2?mats.teal:mats.orange,0,6.52,d,path);
      if(i%2===0){
        const lamp=new THREE.Mesh(new THREE.SphereGeometry(.1,9,7),glow(accent));
        lamp.position.set(-3.7,4.6,d);path.add(lamp);
        const lamp2=lamp.clone();lamp2.position.x=3.7;path.add(lamp2);
      }
    }
    const walkway=new THREE.GridHelper(26,14,accent,0x24536a);walkway.scale.x=.28;walkway.position.y=.2;path.add(walkway);
    // Entrance sign at outer side of the main command center.
    const gate=new THREE.Group();gate.position.set(0,3.1,13.5);path.add(gate);
    const mark=box(6.5,2.6,.16,mats.dark,0,0,0,gate);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(6.2,2.35),new THREE.MeshBasicMaterial({map:panelTexture(roomMap[id].title,"ACESSO A SALAS","CLIQUE PARA EXPLORAR",accent,"none"),side:THREE.DoubleSide}));
    label.position.z=.11;label.userData.room=id;gate.add(label);clickTargets.push(label);
    const pod=new THREE.PointLight(accent,8,12);pod.position.set(0,5,11);path.add(pod);
    visualGroups.push(path);
  };
  // Bridge from central room to each distinct destination.
  createCorridor("control",0,-34.5,0,colors.teal);
  createCorridor("stock",34.5,0,-Math.PI/2,colors.orange);
  createCorridor("ares",-34.5,0,Math.PI/2,colors.purple);
  createCorridor("meeting",0,-83.5,0,colors.purple);
  createCorridor("academy",0,34.5,Math.PI,colors.blue);
  createCorridor("lojas",0,83.5,Math.PI,colors.orange);
  createCorridor("ads",83.5,0,-Math.PI/2,colors.teal);
  createCorridor("support",-83.5,0,Math.PI/2,colors.blue);
  function buildRoom(id,accent){
    const meta=roomMap[id],room=new THREE.Group();room.position.set(meta.x,0,meta.z);
    const rotation=["stock","ads"].includes(id)?-Math.PI/2:["ares","support"].includes(id)?Math.PI/2:["academy","lojas"].includes(id)?Math.PI:0;
    room.rotation.y=rotation;group.add(room);visualGroups.push(room);
    box(18,.32,21,mats.floor,0,-.08,0,room);
    const floorGrid=new THREE.GridHelper(20,20,0x4c8098,0x1d415a);floorGrid.position.y=.09;room.add(floorGrid);
    box(18,3.3,.3,mats.dark,0,1.65,-10.6,room); // waist-height office partition
    box(.32,3.3,21,mats.dark,-9.1,1.65,0,room);
    box(.32,3.3,21,mats.dark,9.1,1.65,0,room);
    box(6.0,3.3,.3,mats.dark,-6.0,1.65,10.5,room);
    box(6.0,3.3,.3,mats.dark,6.0,1.65,10.5,room); // open center doorway to corridor
    // Open roof, as in an isometric office management game, for better room visibility.
    for(let i=-3;i<=3;i++){
      const z=i*2.7;
      box(17,.07,.19,i%2===0?mats.teal:mats.steel,0,7.98,z,room);
    }
    for(const side of [-1,1]){
      box(.08,6.9,.08,mats.orange,side*8.8,3.5,-9.6,room);
      box(.08,6.9,.08,mats.orange,side*8.8,3.5,9.5,room);
    }
    const light=new THREE.PointLight(accent,23,19,2);light.position.set(0,6.5,-2);room.add(light);
    // Large station banner and a safe link to an actual module, if one exists.
    const headlines={control:"CENTRO DE COMANDO",stock:"ARMAZÉM • FBA",ares:"ARES • VISTA 3D",meeting:"AGENDA & REUNIÕES",academy:"ACADEMY",lojas:"LOJA PRONTA",ads:"PUBLICIDADE ADS",support:"NOSSA EQUIPE"};
    const headline=headlines[id]||"SELLER PRO";
    const kicker=id==="ares"?"SIMULAÇÃO DE CHAMADOS":"SALA DE OPERAÇÕES";
    const screen=createSign(room,headline,kicker,accent,0,5.2,-10.35,12,4.0,id==="ares"?"tickets":"chart");
    register(screen,destinations[id]);
    if(id==="ares"){
      screen.userData.station={id:"ares",href:"ares.html"};
      clickTargets.push(screen);
    }
    return room;
  }
  // Control room: central command table, multiple animated screens, holographic data.
  const control=buildRoom("control",colors.teal);
  box(6.6,.46,3.1,mats.steel,0,1.55,0,control);
  box(7.2,.17,3.4,mats.dark,0,1.86,0,control);
  for(let i=-1;i<=1;i++){
    const obj=createSign(control,["SUPORTE","LOGÍSTICA","ADS"][i+1],"MONITOR "+(i+2),i===0?colors.purple:i===1?colors.orange:colors.teal,i*4.9,3.7,-6.3,4.35,2.5,"chart");
    obj.rotation.y=i*.10;register(obj,[destinations.support,destinations.stock,destinations.ads][i+1]);
  }
  const hologram=new THREE.Mesh(new THREE.IcosahedronGeometry(.94,2),new THREE.MeshPhysicalMaterial({color:colors.teal,transparent:true,opacity:.51,metalness:.05,roughness:.15,emissive:colors.teal,emissiveIntensity:.30}));
  hologram.position.set(0,3.2,.2);control.add(hologram);
  const rings=[];
  for(let i=0;i<3;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.45+i*.25,.036,8,64),glow(i%2?colors.orange:colors.teal,.68));
    ring.position.copy(hologram.position);ring.rotation.x=.4+i*.6;control.add(ring);rings.push(ring);
  }
  motion.push((t,dt)=>{
    hologram.rotation.y+=dt*.5;hologram.position.y=3.18+Math.sin(t*1.2)*.14;
    rings.forEach((ring,i)=>{ring.rotation.x+=dt*(i%2?.37:-.2);ring.rotation.y+=dt*.19;});
  });
  // Warehouse: physical aisles of racks, stacked packages, receiving conveyor + forklift.
  const stock=buildRoom("stock",colors.orange);
  const crateA=new THREE.MeshStandardMaterial({color:0xd99750,metalness:.03,roughness:.81});
  const crateB=new THREE.MeshStandardMaterial({color:0xefd0a8,metalness:.02,roughness:.78});
  const crateTape=new THREE.MeshStandardMaterial({color:0xad6f35,metalness:.07,roughness:.74});
  allMaterials.push(crateA,crateB,crateTape);
  for(const side of [-1,1])for(let row=0;row<3;row++){
    const z=-6+row*5.7,x=side*5.6;
    const rack=new THREE.Group();rack.position.set(x,0,z);stock.add(rack);
    const metal=mats.steel;
    for(const xx of [-2,2])for(const zz of [-1.8,1.8])box(.14,5.9,.14,metal,xx,2.95,zz,rack);
    for(let shelf=0;shelf<3;shelf++){
      const y=.7+shelf*1.65;
      box(4.2,.16,3.7,mats.dark,0,y,0,rack);
      for(let k=0;k<6;k++){
        const bx=-1.56+(k%3)*1.54,bz=-.88+Math.floor(k/3)*1.75;
        const height=.85+((k+row+shelf)%3)*.13;
        box(1.29,height,1.33,(k+row)%3===0?crateB:crateA,bx,y+height/2+.09,bz,rack);
        box(.15,height+.02,1.34,crateTape,bx,y+height/2+.11,bz,rack);
      }
    }
  }
  // Conveyor from loading dock to shelving, with synchronized rolling packages.
  box(3.2,.33,13,mats.steel,0,.77,1.4,stock);
  const conveyorBoxes=[];
  for(let i=0;i<4;i++){
    const g=new THREE.Group();g.position.set(0,1.24,-4+i*3.1);stock.add(g);
    box(1.05,.87,1.1,crateA,0,0,0,g);
    box(.16,.87,1.12,crateTape,0,.01,0,g);
    conveyorBoxes.push({g,offset:i*3.1});
  }
  motion.push(t=>{conveyorBoxes.forEach(item=>{item.g.position.z=-4+((t*.63+item.offset)%12);});});
  const forklift=new THREE.Group();forklift.position.set(5,.15,5.1);stock.add(forklift);
  box(2.5,.48,2.5,mats.orange,0,.58,0,forklift);
  box(1.8,1.1,1.55,mats.dark,-.25,1.48,.25,forklift);
  for(const x of [-.95,.95]){
    box(.11,2.7,.1,mats.steel,x,2.0,-.65,forklift);
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.26,12),mats.ink);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x, .3, .85);forklift.add(wheel);
  }
  box(2.1,.1,.4,mats.steel,0,.33,-1.55,forklift);
  const beacon=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),glow(colors.orange));
  beacon.position.set(-.2,2.84,-.68);forklift.add(beacon);
  motion.push(t=>{beacon.scale.setScalar(1+Math.sin(t*5)*.13);});
  // ARES optional visualization, with clearly fake illustrative status cards.
  const ares=buildRoom("ares",colors.purple);
  const columns=[
    {title:"AGUARDANDO AMAZON",color:colors.purple},
    {title:"PENDENTE SELLER",color:colors.orange},
    {title:"FINALIZADO",color:colors.teal}
  ];
  const ticketCards=[];
  for(let col=0;col<3;col++){
    const meta=columns[col],x=-5.7+col*5.7;
    const top=createSign(ares,meta.title,"ARES DEMO",meta.color,x,4.3,-6.1,4.5,2.3,"tickets");register(top,destinations.ares);
    for(let row=0;row<3;row++){
      const card=new THREE.Group();
      card.position.set(x,2.08-row*.78,-4.2+col*.08);ares.add(card);
      box(3.85,.61,.12,mats.dark,0,0,0,card);
      const tex=panelTexture("EXEMPLO #"+String(100+col*10+row),"TICKET SIMULADO","SEM DADOS REAIS",meta.color,"none");
      const face=new THREE.Mesh(new THREE.PlaneGeometry(3.68,.55),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
      face.position.z=.08;card.add(face);register(face,destinations.ares);
      ticketCards.push({card,y:card.position.y,phase:col*2+row});
    }
  }
  const realAres=createSign(ares,"ABRIR O ARES REAL","SISTEMA ATUAL PRESERVADO",colors.teal,0,1.4,-9.95,8.1,1.4,"none");
  realAres.userData.station={id:"ares",href:"ares.html"};clickTargets.push(realAres);
  motion.push(t=>{ticketCards.forEach(e=>{e.card.position.y=e.y+Math.sin(t*1.2+e.phase)*.08;});});
  const meeting=buildRoom("meeting",colors.purple);
  const academy=buildRoom("academy",colors.blue);
  const lojas=buildRoom("lojas",colors.orange);
  const adsOffice=buildRoom("ads",colors.teal);
  const support=buildRoom("support",colors.blue);
  // Independent navigation strip, keyboard accessible and always visible inside the 3D world.
  const bar=document.createElement("nav");bar.className="fx-room-nav";
  bar.setAttribute("aria-label","Visitar salas do universo 3D");
  const options=[
    ["hub","fa-house","Central"],
    ["control","fa-gauge-high","Controle geral"],
    ["stock","fa-boxes-stacked","Armazém"],
    ["ares","fa-headset","ARES 3D"],
    ["support","fa-users","Equipe"],
    ["meeting","fa-calendar","Reuniões"],
    ["ads","fa-chart-line","ADS"],
    ["academy","fa-graduation-cap","Academy"],
    ["lojas","fa-store","Loja Pronta"]
  ];
  options.forEach(([id,icon,label])=>{
    const btn=document.createElement("button");btn.type="button";btn.dataset.room=id;
    btn.innerHTML='<i class="fa-solid '+icon+'"></i><span>'+label+'</span>';
    btn.setAttribute("aria-pressed",id==="hub"?"true":"false");
    btn.addEventListener("click",()=>opts.onNavigate?.(id));
    bar.append(btn);
  });
  const notice=document.createElement("div");notice.className="fx-room-notice";notice.setAttribute("role","status");
  notice.textContent="Visão 3D ilustrativa • nenhuma alteração em dados ou chamados";
  root.append(bar,notice);
  const selectedLabel=document.createElement("div");
  selectedLabel.className="fx-room-caption";
  root.append(selectedLabel);
  const go=(roomId)=>{
    const room=roomMap[roomId]||roomMap.hub;
    current=roomId in roomMap?roomId:"hub";
    bar.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.room===current)));
    selectedLabel.textContent=room.title+" • "+room.detail;
    notice.textContent=current==="ares"?"ARES 3D é uma simulação. Os chamados reais continuam em ares.html.":"Arraste a câmera, use W/A/S/D ou clique nos painéis para explorar.";
    return {origin:new THREE.Vector3(room.x,0,room.z),yaw:room.yaw,distance:current==="hub"?4.5:4.5};
  };
  const update=(t,dt,progress)=>{
    if(progress>=.5)hologram.material.emissiveIntensity=.35+progress*.15;
    if(!opts.reduced?.matches)motion.forEach(fn=>fn(t,dt));
  };
  go("hub");
  function dispose(){
    bar.remove();notice.remove();selectedLabel.remove();
    createdTextures.forEach(x=>x.dispose());
    allMaterials.forEach(m=>m.dispose());
  }
  return {rooms:roomMap,get current(){return current;},go,update,dispose};
}
