/* Office décor — actual furniture, clickable monitors, reception and dynamic workstations. */
export function decorateOffice(THREE,{group,rooms,mats,clickTargets,stations,root}){
  const owned=[],animations=[],ns=new Map((stations||[]).map(s=>[s.id,s]));
  const action=(id)=>ns.get(id)||({
    meeting:{id:"meeting",href:"agenda.html",title:"AGENDA",detail:"Agendamentos e reuniões"},
    crm:{id:"crm",href:"https://crm-sellerpro.vercel.app/indicacoes",title:"INDICAÇÕES",detail:"CRM Seller Pro"},
    home:{id:"home",view:"home",title:"HUB",detail:"Visão Geral"},
    library:{id:"library",view:"library",title:"FERRAMENTAS",detail:"Biblioteca e documentos"},
    support:{id:"support",href:"lista-treinamento.html",title:"SELLERS",detail:"Equipe de treinamento"},
    financial:{id:"financial",href:"perfil.html",title:"MEU PERFIL",detail:"Acesse os controles"},
    ads:{id:"ads",href:"ads-informacoes.html",title:"ADS",detail:"Publicidade"},
    ares:{id:"ares",href:"ares.html",title:"ARES",detail:"Chamados"},
    stock:{id:"stock",href:"estoque.html",title:"FBA / ESTOQUE",detail:"Inventário"},
    academy:{id:"academy",href:"videos.html",title:"ACADEMY",detail:"Treinamento"},
    lojas:{id:"lojas",href:"lojas-prontas.html",title:"LOJA PRONTA",detail:"Projetos"}
  }[id]);
  const paint=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.72,metalness:.04});
  const floor=paint(0xddd9d2),wall=paint(0xe8f0f3),birch=paint(0xc79d72),chair=paint(0x35516a),chairBase=paint(0x18354f),
    glass=new THREE.MeshPhysicalMaterial({color:0xb5ecf2,transparent:true,opacity:.36,depthWrite:false,metalness:.15,roughness:.1,side:THREE.DoubleSide}),
    plant=paint(0x44866a),pot=paint(0xecedeb),screenBase=paint(0x16334a),gold=paint(0xf7af64);
  owned.push(floor,wall,birch,chair,chairBase,glass,plant,pot,screenBase,gold);
  const box=(parent,w,h,d,mat,x,y,z)=>{
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;
  };
  const cup=(parent,x,z)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.18,.16,.32,10),pot);m.position.set(x,1.7,z);parent.add(m);};
  function potPlant(parent,x,z){
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.44,.36,.75,12),pot);base.position.set(x,.41,z);parent.add(base);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
      const leaf=new THREE.Mesh(new THREE.ConeGeometry(.27,.95,8),plant);
      leaf.position.set(x+Math.cos(a)*.27,1.29+(i%2)*.12,z+Math.sin(a)*.29);
      leaf.rotation.z=Math.cos(a)*.25;leaf.rotation.x=Math.sin(a)*.24;parent.add(leaf);
    }
  }
  function signTexture(title,subtitle,accent){
    const c=document.createElement("canvas");c.width=1024;c.height=512;
    const a=c.getContext("2d");a.fillStyle="#0c2944";a.fillRect(0,0,1024,512);
    a.fillStyle=accent;a.fillRect(0,0,1024,12);a.fillRect(32,47,13,70);
    a.fillStyle="#b4d2e7";a.font="bold 28px system-ui";a.fillText("SELLER PRO  /  ESTAÇÃO DE TRABALHO",70,90);
    a.fillStyle="#f5f9ff";a.font="bold 70px system-ui";a.fillText(title.slice(0,28),70,222,880);
    a.fillStyle="#c9dfe9";a.font="32px system-ui";a.fillText(subtitle.slice(0,52),70,282,880);
    a.fillStyle=accent;a.fillRect(55,360,910,3);
    a.font="bold 26px system-ui";a.fillStyle="#fff0db";a.fillText("CLIQUE PARA ACESSAR O MÓDULO  →",66,435);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;owned.push(tex);return tex;
  }
  function monitor(parent,x,y,z,id,width=2.3,accent="#ffab5c"){
    const route=action(id);if(!route)return;
    box(parent,width+.15,1.35,.12,screenBase,x,y,z);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(width,1.22),new THREE.MeshBasicMaterial({map:signTexture(route.title||"MÓDULO",route.detail||"Abrir",accent),side:THREE.DoubleSide}));
    face.position.set(x,y,z+.10);face.userData.station=route;parent.add(face);clickTargets.push(face);
    box(parent,.10,.52,.12,chairBase,x,y-.88,z);
    box(parent,.97,.07,.6,chairBase,x,y-1.16,z);
    return face;
  }
  function desk(parent,x,z,id,accent="#ffab5c",wide=false){
    const d=new THREE.Group();d.position.set(x,0,z);parent.add(d);
    const w=wide?6.4:4.1;
    box(d,w,.19,2.25,birch,0,1.33,0);
    for(const dx of [-w/2+.26,w/2-.26])for(const dz of [-.82,.82])
      box(d,.13,1.22,.15,chairBase,dx,.67,dz);
    monitor(d,0,2.23,-.6,id,wide?3.6:2.25,accent);
    box(d,1.12,.055,.44,chairBase,0,1.47,.33);
    const seat=box(d,.96,.19,.92,chair,0,.74,2.05);
    seat.userData.officeInteraction={type:"sit",title:"Sentar e usar o computador",station:action(id),desk:d};
    clickTargets.push(seat);
    const back=box(d,.95,1.12,.13,chair,0,1.38,2.4);
    back.userData.officeInteraction=seat.userData.officeInteraction;clickTargets.push(back);
    cup(d,w/2-.63,.28);
    const keyboard=box(d,1.12,.055,.44,screenBase,0,1.47,.64);
    keyboard.userData.officeInteraction={type:"sit",title:"Sentar para trabalhar",station:action(id),desk:d};clickTargets.push(keyboard);
  }
  const desks=[
    ["control","home",[-5,5]],
    ["meeting","meeting",[-4,4]],
    ["academy","academy",[-5,5]],
    ["lojas","lojas",[-5,5]],
    ["stock","stock",[-5,5]],
    ["ads","ads",[-5,5]],
    ["ares","ares",[-5,5]],
    ["support","support",[-5,5]]
  ];
  desks.forEach(([id,route,xs])=>{
    const rm=rooms.rooms[id];if(!rm)return;
    const wrap=new THREE.Group();
    wrap.position.set(rm.x,.05,rm.z);
    wrap.rotation.y=["stock","ads"].includes(id)?-Math.PI/2:["ares","support"].includes(id)?Math.PI/2:["academy","lojas"].includes(id)?Math.PI:0;
    group.add(wrap);
    const accent="#"+new THREE.Color({control:0xffa455,meeting:0xbab1f5,academy:0x69bfe9,lojas:0xffa455,stock:0xffbd67,ads:0x70e1ce,ares:0xb9a2ff,support:0x7bbce4}[id]).getHexString();
    if(id==="support"){
      // A real support bullpen: six workstations, accessible chairs and computers.
      for(const zz of [-3.6,3.6])for(const xx of [-5.1,0,5.1])desk(wrap,xx,zz,route,accent,false);
    }else xs.forEach((x,i)=>desk(wrap,x,1.9+(i%2)*.3,route,accent,false));
    potPlant(wrap,-7.2,7.4);potPlant(wrap,7.2,7.4);
    // Soft white conference-room flooring and glass side windows.
    box(wrap,17,.055,19,floor,0,.08,0);
    for(const x of [-8.85,8.85])box(wrap,.045,3.6,9.1,glass,x,3.9,-3.1);
    // Desk geometry remains above the floor tiles.
  });
  // Coffee counter + animated espresso machine in the support room.
  // Cups, machine screen and dance floor are actual clickable objects, not props-only.
  const supportRoom=rooms.rooms.support;
  if(supportRoom){
    const cafe=new THREE.Group();
    cafe.position.set(supportRoom.x,0,supportRoom.z);
    cafe.rotation.y=Math.PI/2;
    group.add(cafe);
    const counter=box(cafe,6.8,1.54,2.1,wall,0,.80,-7.5);
    box(cafe,7.05,.19,2.28,birch,0,1.62,-7.5);
    const coffeeMachine=new THREE.Group();coffeeMachine.position.set(-1.5,1.80,-7.5);cafe.add(coffeeMachine);
    box(coffeeMachine,1.5,1.45,.96,screenBase,0,.63,0);
    box(coffeeMachine,1.06,.65,.09,glass,0,.96,.55);
    box(coffeeMachine,.65,.08,.59,chairBase,0,.13,.64);
    const coffeeButton=box(coffeeMachine,.70,.31,.12,gold,0,1.38,.55);
    coffeeButton.userData.officeInteraction={type:"coffee",title:"Pegar café no escritório",point:coffeeMachine};
    clickTargets.push(coffeeButton);
    const coffeeCup=new THREE.Group();coffeeCup.position.set(1.17,1.75,-7.0);cafe.add(coffeeCup);
    const cupBody=new THREE.Mesh(new THREE.CylinderGeometry(.25,.20,.44,12),pot);
    coffeeCup.add(cupBody);
    cupBody.userData.officeInteraction={type:"coffee",title:"Tomar um café com a equipe",point:coffeeCup};
    clickTargets.push(cupBody);
    const steam=[];
    for(let i=0;i<5;i++){
      const puff=new THREE.Mesh(new THREE.SphereGeometry(.11+i*.02,8,6),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.33,depthWrite:false}));
      puff.position.set(-1.5+i*.11,3.7,-7.35);cafe.add(puff);steam.push({puff,phase:i*1.7});
    }
    animations.push(t=>{steam.forEach(({puff,phase})=>{
      puff.position.y=3.0+((t*.38+phase)%1.4);
      puff.position.x=-1.5+Math.sin(t*1.9+phase)*.17;
      puff.scale.setScalar(.6+((t*.38+phase)%1.4)*.6);
    });});
    const coffeeSign=monitor(cafe,2.0,3.1,-8.26,"support",3.0,"#ffb978");
    // Coffee sign opens relevant training/sellers module; action buttons dispense café.
    const dance=new THREE.Group();dance.position.set(6.3,.09,7.2);cafe.add(dance);
    const tiles=[];
    for(let ix=-2;ix<=2;ix++)for(let iz=-2;iz<=2;iz++){
      const tile=box(dance,.66,.055,.66,(ix+iz)%2===0?gold:glass,ix*.72,.09,iz*.72);
      tile.userData.officeInteraction={type:"dance",title:"Entrar na pista de dança",point:dance};
      clickTargets.push(tile);tiles.push(tile);
    }
    const disco=new THREE.Mesh(new THREE.IcosahedronGeometry(.38,1),glass);disco.position.set(0,3.3,0);dance.add(disco);
    animations.push(t=>{disco.rotation.y=t*1.2;tiles.forEach((tile,i)=>{tile.scale.y=.5+(Math.sin(t*3.4+i*.7)+1)*.25;});});
    const danceSign=box(dance,2.7,.86,.18,screenBase,0,1.4,-1.9);
    danceSign.userData.officeInteraction={type:"dance",title:"Dançar no escritório",point:dance};
    clickTargets.push(danceSign);
    const danceLed=box(dance,2.2,.17,.2,gold,0,1.92,-1.9);
    danceLed.userData.officeInteraction=danceSign.userData.officeInteraction;clickTargets.push(danceLed);
  }
  // Central office reception island replacing the orbital platform.
  const reception=new THREE.Group();group.add(reception);
  box(reception,11.8,.16,3.2,birch,0,1.55,0);
  box(reception,11.8,1.15,3.2,wall,0,.89,0);
  box(reception,11.9,.10,3.3,gold,0,1.63,0);
  monitor(reception,0,3.45,-1.30,"home",4.5);
  desk(reception,-8,-9.4,"day","#fcb66e");
  desk(reception,8,-9.4,"library","#5ccddd");
  desk(reception,-8,10.2,"crm","#fcb66e");
  desk(reception,8,10.2,"meeting","#b8adff");
  for(const [x,z] of [[-15,-15],[15,-15],[-15,15],[15,15]]){
    potPlant(reception,x,z);
    const light=new THREE.PointLight(0xffd9a8,4.2,10);light.position.set(x,4.1,z);reception.add(light);
  }
  for(let k=-6;k<=6;k++){
    box(reception,.70,.05,.70,k%3===0?gold:floor,k*2,.065,-17.7);
  }
  // Luggage conveyor at the actual stock station (existing stock also has moving boxes).
  const stock=rooms.rooms.stock;
  if(stock){
    const conveyor=new THREE.Group();conveyor.position.set(stock.x,.5,stock.z);conveyor.rotation.y=-Math.PI/2;group.add(conveyor);
    box(conveyor,2.8,.38,9,chairBase,0,.29,5);
    const moving=[];
    for(let i=0;i<4;i++){
      const g=new THREE.Group();g.position.set(0,1.02,1+i*2);conveyor.add(g);
      box(g,.88,.78,.87,mats.orange,0,0,0);
      box(g,.11,.8,.89,mats.steel,0,0,0);moving.push({g,start:i*2});
    }
    animations.push(t=>moving.forEach(it=>it.g.position.z=1+((it.start+t*.6)%9)));
  }
  const update=(t)=>{if(!matchMedia("(prefers-reduced-motion: reduce)").matches)animations.forEach(fn=>fn(t));};
  const dispose=()=>{owned.forEach(x=>x.dispose?.());};
  return {update,dispose};
}
