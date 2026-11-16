/* Seller Pro Universe — lazy-loaded Three.js WebGL world.
   All 3D shapes and textures are original procedural geometry; no third-party assets.
   The page and its functional modules remain accessible if WebGL/CDN fails.
*/
export async function createWorld(root,options={}){
  const THREE=await import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js");
  const stations=Array.isArray(options.stations)?options.stations:[];
  if(!root||!stations.length)throw new Error("World is missing module stations");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile=window.matchMedia("(max-width: 760px)");
  let active=false,disposed=false,raf=0,lastFrame=0,worldTime=0;
  let yaw=0,pitch=.03,distance=17,desiredYaw=0,desiredPitch=.03,desiredDistance=17;
  let travel=null,down=null,isDragging=false;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0xd6e3ec);
  scene.fog=new THREE.FogExp2(0xc3d6e4,.0031);
  const camera=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.1,290);
  camera.position.set(0,3.6,.3);
  const canvasWrap=document.createElement("div");
  canvasWrap.className="fx-world-canvas-wrap";
  canvasWrap.style.cssText="position:absolute;inset:0;overflow:hidden";
  root.prepend(canvasWrap);
  let renderer;
  try{
    renderer=new THREE.WebGLRenderer({antialias:!mobile.matches,alpha:false,powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile.matches?1.2:1.65));
    renderer.setSize(innerWidth,innerHeight);
    renderer.outputColorSpace=THREE.SRGBColorSpace;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.40;
    renderer.domElement.className="fx-world-canvas";
    renderer.domElement.setAttribute("aria-label","Ambiente 3D da Seller Pro. Arraste a câmera e escolha um painel.");
    canvasWrap.append(renderer.domElement);
  }catch(error){
    canvasWrap.remove();
    throw error;
  }
  const canvas=renderer.domElement;
  const userAccent=window.SellerProCinematic?.readPreferences?.()?.accent;
  const initialAccent=/^#[0-9a-f]{6}$/i.test(userAccent||"")?parseInt(userAccent.slice(1),16):0xff9f40;
  const colors={orange:initialAccent,blue:0x5fcaff,teal:0x7cf9df,purple:0xb6a2ff};
  const brightMat=(color,intensity=.38)=>new THREE.MeshStandardMaterial({
    color,metalness:.42,roughness:.23,emissive:new THREE.Color(color),emissiveIntensity:intensity
  });
  const mats={
    dark:new THREE.MeshStandardMaterial({color:0x14263c,metalness:.28,roughness:.43}),
    steel:new THREE.MeshStandardMaterial({color:0xa8c7dc,metalness:.52,roughness:.26}),
    cream:new THREE.MeshStandardMaterial({color:0xffdec0,metalness:.14,roughness:.43}),
    ink:new THREE.MeshStandardMaterial({color:0x09263d,metalness:.18,roughness:.32}),
    orange:brightMat(colors.orange,.35),
    teal:brightMat(colors.teal,.4),
    blue:brightMat(colors.blue,.38),
    purple:brightMat(colors.purple,.4),
    floor:new THREE.MeshStandardMaterial({color:0x0b1d2c,metalness:.38,roughness:.5}),
    walls:new THREE.MeshStandardMaterial({color:0x081827,metalness:.32,roughness:.69,side:THREE.BackSide})
  };
  const stationColors={ares:colors.purple,ads:colors.teal,sellers:colors.blue,lojas:colors.orange,day:0x76df9c,stock:0xffac62,academy:0x87acff,games:0xffc56a};
  const group=new THREE.Group();
  scene.add(group);
  scene.add(new THREE.AmbientLight(0xb7d8ff,.82));
  const ceiling=new THREE.HemisphereLight(0x9cc4e8,0x112337,1.1);scene.add(ceiling);
  const centerLight=new THREE.PointLight(colors.orange,38,22,2);centerLight.position.set(0,7,0);scene.add(centerLight);
  const sideLights=[];
  [[-8,4,-5,colors.blue],[8,5,5,colors.orange],[1,3,-10,colors.purple]].forEach(([x,y,z,c])=>{
    const p=new THREE.PointLight(c,17,16,2);p.position.set(x,y,z);scene.add(p);sideLights.push(p);
  });
  const floor=new THREE.Mesh(new THREE.CircleGeometry(25,96),mats.floor);
  floor.rotation.x=-Math.PI/2;floor.position.y=-.02;floor.receiveShadow=true;group.add(floor);
  const tiles=new THREE.GridHelper(50,40,0x385b76,0x19314a);
  tiles.position.y=.04;
  if(tiles.material){tiles.material.transparent=true;tiles.material.opacity=.52;}
  group.add(tiles);
  const walls=new THREE.Mesh(new THREE.CylinderGeometry(24.8,24.8,14,72,1,true),mats.walls);
  walls.position.y=6.3;group.add(walls);
  const roof=new THREE.Mesh(new THREE.CircleGeometry(25,64),new THREE.MeshBasicMaterial({color:0x071521,side:THREE.DoubleSide}));
  roof.rotation.x=Math.PI/2;roof.position.y=12.8;group.add(roof);
  for(let i=0;i<48;i++){
    const angle=i*Math.PI*2/48;
    const x=Math.sin(angle)*23.2,z=Math.cos(angle)*23.2;
    const rail=new THREE.Mesh(new THREE.BoxGeometry(.11,10,.09),new THREE.MeshBasicMaterial({color:i%6===0?colors.orange:0x27485e}));
    rail.position.set(x,5.7,z);rail.rotation.y=angle;group.add(rail);
  }
  // Concentric navigation rings and runway.
  for(let ring=0;ring<3;ring++){
    const torus=new THREE.Mesh(new THREE.TorusGeometry(6+ring*6,.052,5,110),new THREE.MeshBasicMaterial({color:ring===0?0xa4693c:0x225b7d,transparent:true,opacity:ring===0?.74:.26}));
    torus.rotation.x=-Math.PI/2;torus.position.y=.07;group.add(torus);
  }
  const central=new THREE.Group();group.add(central);
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3.15,.3,50),mats.dark);
  platform.position.y=.15;central.add(platform);
  const coreTorus=new THREE.Mesh(new THREE.TorusGeometry(1.7,.055,8,64),mats.orange);
  coreTorus.rotation.x=-Math.PI/2;coreTorus.position.y=.39;central.add(coreTorus);
  const coreCrystal=new THREE.Mesh(new THREE.IcosahedronGeometry(.72,1),new THREE.MeshPhysicalMaterial({color:colors.orange,metalness:.08,roughness:.1,transmission:.27,transparent:true,opacity:.88,emissive:colors.orange,emissiveIntensity:.45}));
  coreCrystal.position.y=2.3;central.add(coreCrystal);
  const orbitalRings=[];
  for(let i=0;i<3;i++){
    const ring=new THREE.Mesh(new THREE.TorusGeometry(1.4+i*.3,.038,8,86),new THREE.MeshBasicMaterial({color:[colors.orange,colors.teal,colors.blue][i],transparent:true,opacity:.54}));
    ring.position.y=2.3;ring.rotation.set(i*.65,Math.PI/5+i,Math.PI/6);
    central.add(ring);orbitalRings.push(ring);
  }
  // Procedural canvas panel textures: labels remain crisp at different viewport sizes.
  function panelTexture(station,color){
    const cvs=document.createElement("canvas");cvs.width=1024;cvs.height=560;
    const ctx=cvs.getContext("2d");
    const hx="#"+new THREE.Color(color).getHexString();
    ctx.fillStyle="#0c2034";ctx.fillRect(0,0,1024,560);
    const grad=ctx.createLinearGradient(0,0,1024,560);grad.addColorStop(0,"rgba(18,45,66,.95)");grad.addColorStop(.7,"rgba(5,17,29,.95)");
    ctx.fillStyle=grad;ctx.fillRect(0,0,1024,560);
    ctx.strokeStyle=hx;ctx.lineWidth=8;ctx.strokeRect(17,18,990,520);
    ctx.fillStyle=hx;ctx.fillRect(35,35,9,54);
    ctx.font="bold 25px system-ui";ctx.fillStyle="#94b6d0";ctx.fillText("SELLER PRO  /  OPERATIONS MODULE",60,75);
    ctx.font="bold 55px system-ui";ctx.fillStyle="#f3f8ff";ctx.fillText(station.title,60,164);
    ctx.font="26px system-ui";ctx.fillStyle="#a7c5d9";ctx.fillText(station.detail,62,213);
    // Each module has a different visual language, drawn into the 3D signage.
    if(station.id==="ads"){
      const b=[62,115,84,164,143,219,247,196];
      b.forEach((n,i)=>{ctx.fillStyle=i>5?"#8ef3db":hx;ctx.fillRect(80+i*95,465-n,63,n);});
      ctx.strokeStyle="#dcffdc";ctx.lineWidth=7;ctx.beginPath();
      b.forEach((n,i)=>{const x=111+i*95,y=450-n;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();
    }else if(station.id==="ares"){
      for(let i=0;i<3;i++){
        ctx.fillStyle="rgba(192,163,255,.1)";ctx.fillRect(67+i*303,265,274,190);ctx.strokeStyle=hx;ctx.lineWidth=3;ctx.strokeRect(67+i*303,265,274,190);
        ctx.fillStyle="#d4e0ff";ctx.font="bold 28px monospace";ctx.fillText("TICKET #"+(123+i*11),84+i*303,319);
        ctx.fillStyle=hx;ctx.fillRect(84+i*303,352,95,11);ctx.fillRect(84+i*303,376,195,8);
      }
    }else if(station.id==="day"){
      for(let i=0;i<4;i++){
        ctx.strokeStyle=hx;ctx.lineWidth=5;ctx.strokeRect(72+i*223,290,53,53);
        ctx.fillStyle="#d2ffe9";ctx.font="bold 30px sans-serif";ctx.fillText(i%2===0?"✓":"",81+i*223,330);
        ctx.fillStyle="#70999b";ctx.fillRect(72+i*223,370,160,12);ctx.fillRect(72+i*223,402,115,9);
      }
    }else if(station.id==="stock"||station.id==="lojas"){
      for(let i=0;i<6;i++){
        const x=68+i*138,y=430-i%3*38;
        ctx.fillStyle=i%2===0?"rgba(255,176,85,.45)":"rgba(102,188,230,.38)";
        ctx.fillRect(x,y-80,115,80);ctx.strokeStyle=hx;ctx.lineWidth=2;ctx.strokeRect(x,y-80,115,80);ctx.beginPath();ctx.moveTo(x+58,y-80);ctx.lineTo(x+58,y);ctx.stroke();
      }
    }else{
      for(let i=0;i<10;i++){
        const x=90+i*84,y=330+(i%3)*22;
        ctx.beginPath();ctx.arc(x,y,19,0,Math.PI*2);ctx.fillStyle=hx;ctx.fill();
        ctx.fillStyle="#8ab7d8";ctx.fillRect(x-22,y+32,45,9);
      }
    }
    ctx.fillStyle=hx;ctx.fillRect(58,514,360,7);
    ctx.fillStyle="#d4dfe9";ctx.font="bold 22px system-ui";ctx.fillText("CLIQUE PARA ENTRAR  →",635,515);
    const texture=new THREE.CanvasTexture(cvs);
    texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  const clickTargets=[],stationGroups=[];
  const stationN=stations.length;
  stations.forEach((station,i)=>{
    const angle=i/stationN*Math.PI*2;
    const pos=new THREE.Vector3(Math.sin(angle)*16,3.8,Math.cos(angle)*16);
    const stationGroup=new THREE.Group();
    stationGroup.position.copy(pos);stationGroup.rotation.y=angle+Math.PI;stationGroup.scale.setScalar(.65);
    group.add(stationGroup);
    const accent=stationColors[station.id]||colors.orange;
    const panelBacking=new THREE.Mesh(new THREE.BoxGeometry(6.4,4.3,.32),mats.dark);
    panelBacking.position.z=.1;stationGroup.add(panelBacking);
    const border=new THREE.Mesh(new THREE.BoxGeometry(6.65,4.55,.11),new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.38}));
    border.position.z=.26;stationGroup.add(border);
    const tx=panelTexture(station,accent);
    const screen=new THREE.Mesh(new THREE.PlaneGeometry(6.2,3.65),new THREE.MeshBasicMaterial({map:tx,transparent:false,toneMapped:false,side:THREE.DoubleSide}));
    screen.position.z=.355;screen.userData.station=station;
    screen.userData.panelIndex=i;
    stationGroup.add(screen);clickTargets.push(screen);
    // Round portal behind the sign.
    const halo=new THREE.Mesh(new THREE.TorusGeometry(3.1,.1,8,78),new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.53}));halo.visible=false;
    halo.position.z=-.7;stationGroup.add(halo);
    const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(2.15,2.35,.32,40),mats.dark);pedestal.visible=false;
    pedestal.position.y=-3.56;stationGroup.add(pedestal);
    const pedestalRing=new THREE.Mesh(new THREE.TorusGeometry(2.08,.085,8,48),new THREE.MeshBasicMaterial({color:accent}));pedestalRing.visible=false;
    pedestalRing.rotation.x=-Math.PI/2;pedestalRing.position.y=-3.38;stationGroup.add(pedestalRing);
    const locLight=new THREE.PointLight(accent,9,9);locLight.position.set(0,0,2);stationGroup.add(locLight);
    stationGroups.push({station,mesh:stationGroup,screen,halo,light:locLight,angle});
  });
  // Special world props are attached near the module they describe.
  function propsAt(id){
    const s=stationGroups.find(x=>x.station.id===id);return s?.mesh||null;
  }
  const ads=propsAt("ads"),ares=propsAt("ares"),stock=propsAt("stock"),day=propsAt("day"),sellers=propsAt("sellers");
  const adsBars=[];
  if(ads)for(let i=0;i<6;i++){
    const height=.45+Math.sin(i*1.35+1)*.35+.5;
    const bar=new THREE.Mesh(new THREE.BoxGeometry(.22,height,.22),mats.teal);
    bar.position.set(-1.4+i*.55,-3.15+height/2,1.45);ads.add(bar);adsBars.push({bar,height,index:i});
  }
  const ticketBits=[];
  if(ares)for(let i=0;i<4;i++){
    const paper=new THREE.Mesh(new THREE.BoxGeometry(.75,.48,.055),new THREE.MeshStandardMaterial({color:0xc0b5fa,emissive:0x57449b,emissiveIntensity:.23}));
    paper.position.set((i-1.5)*1.0,1.7+(i%2)*.25,1.15+(i%2)*.2);
    paper.rotation.z=(i-1.5)*.1;ares.add(paper);ticketBits.push({mesh:paper,origin:paper.position.y,index:i});
  }
  if(stock)for(let i=0;i<8;i++){
    const b=new THREE.Mesh(new THREE.BoxGeometry(.72,.55,.68),new THREE.MeshStandardMaterial({color:i%2?0xf6ad61:0x80badc,metalness:.05,roughness:.66}));
    b.position.set(-1.2+(i%4)*.82,-3.15+.3+Math.floor(i/4)*.58,1.4);
    stock.add(b);
  }
  const missionDots=[];
  if(day)for(let i=0;i<8;i++){
    const dot=new THREE.Mesh(new THREE.OctahedronGeometry(.17),i<4?mats.teal:mats.blue);
    dot.position.set(-1.8+i*.49,-2.45,1.15);day.add(dot);missionDots.push(dot);
  }
  if(sellers)for(let i=0;i<5;i++){
    const bot=new THREE.Group();
    const head=new THREE.Mesh(new THREE.SphereGeometry(.17,14,10),mats.blue),body=new THREE.Mesh(new THREE.CylinderGeometry(.11,.18,.43,12),mats.steel);
    head.position.y=.46;body.position.y=.12;bot.add(head,body);
    bot.position.set(-2.0+i*.9,-3.1,1.1);
    sellers.add(bot);
  }
  // 3D companion made of primitives. The selected Probot skin tints the robot body, eyes and accent.
  const botShell=mats.cream.clone(),botEyes=mats.teal.clone(),botHeart=mats.orange.clone();
  function updateBotSkin(skin){
    if(!skin)return;
    botShell.color.set(skin.shell||"#ffdec0");
    botEyes.color.set(skin.eyes||"#7cf9df");botEyes.emissive.set(skin.eyes||"#7cf9df");
    botHeart.color.set(skin.accent||"#ff9900");botHeart.emissive.set(skin.accent||"#ff9900");
  }
  updateBotSkin(window.SellerProSkins?.active?.());
  const onSkinChanged=e=>updateBotSkin(e.detail);
  document.addEventListener("sellerpro:skin-changed",onSkinChanged);
  const bot=new THREE.Group();scene.add(bot);
  const head=new THREE.Mesh(new THREE.BoxGeometry(1.15,.9,.8),botShell);
  head.position.y=1.12;head.geometry.translate(0,0,0);
  head.material.flatShading=false;bot.add(head);
  const face=new THREE.Mesh(new THREE.BoxGeometry(.98,.66,.06),mats.ink);
  face.position.set(0,1.15,.45);bot.add(face);
  const leftEye=new THREE.Mesh(new THREE.SphereGeometry(.095,14,10),botEyes);
  const rightEye=leftEye.clone();leftEye.position.set(-.245,1.21,.51);rightEye.position.set(.245,1.21,.51);
  bot.add(leftEye,rightEye);
  const grin=new THREE.Mesh(new THREE.TorusGeometry(.15,.025,8,18,Math.PI),botEyes);
  grin.position.set(0,.98,.52);grin.rotation.z=Math.PI;bot.add(grin);
  const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.29,10),mats.steel);
  antenna.position.set(0,1.72,0);bot.add(antenna);
  const orb=new THREE.Mesh(new THREE.SphereGeometry(.11,14,10),botEyes);
  orb.position.set(0,1.91,0);bot.add(orb);
  const torso=new THREE.Mesh(new THREE.BoxGeometry(.75,.66,.56),botShell);
  torso.position.y=.34;bot.add(torso);
  const heart=new THREE.Mesh(new THREE.OctahedronGeometry(.14),botHeart);
  heart.position.set(0,.39,.34);bot.add(heart);
  const arms=[];
  [-1,1].forEach(sign=>{
    const arm=new THREE.Group();arm.position.set(sign*.56,.56,0);
    const shape=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.36,4,9),mats.steel);
    shape.position.set(0,-.2,0);arm.add(shape);bot.add(arm);arms.push(arm);
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.15,3,7),mats.steel);
    leg.position.set(sign*.19,-.21,0);bot.add(leg);
  });
  bot.position.set(1.6,2,5);
  // Progress-based building evolution. Effects are purely decorative; no real feature is locked.
  const upgradeLevels=[];
  for(let lv=2;lv<=4;lv++){
    const deco=new THREE.Group();deco.visible=false;
    if(lv===2){
      for(let i=0;i<18;i++){
        const angle=i*Math.PI*2/18,r=15.5;
        const tower=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.5+(i%4)*.48,1.1),i%3?mats.dark:mats.orange);
        tower.position.set(Math.sin(angle)*r,.75+(i%4)*.24,Math.cos(angle)*r);deco.add(tower);
      }
    }else if(lv===3){
      for(let i=0;i<12;i++){
        const angle=i*Math.PI*2/12;
        const beam=new THREE.Mesh(new THREE.CylinderGeometry(.08,.17,6.4,12),mats.blue);
        beam.position.set(Math.sin(angle)*20,3.4,Math.cos(angle)*20);deco.add(beam);
        const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.56),mats.teal);
        crystal.position.set(Math.sin(angle)*20,7.15,Math.cos(angle)*20);deco.add(crystal);
      }
    }else if(lv===4){
      for(let i=0;i<9;i++){
        const ring=new THREE.Mesh(new THREE.TorusGeometry(2.1+i*.36,.04,5,62),new THREE.MeshBasicMaterial({color:i%2?colors.orange:colors.teal,transparent:true,opacity:.46}));
        ring.position.set(0,8.5+i*.33,0);ring.rotation.x=Math.PI*.25+i*.2;deco.add(ring);
      }
    }
    scene.add(deco);upgradeLevels.push({lv,deco});
  }
  // Twinkling nebula stars.
  const starCount=mobile.matches?230:460;
  const positions=new Float32Array(starCount*3);
  for(let i=0;i<starCount;i++){
    const angle=Math.random()*Math.PI*2,r=14+Math.random()*29;
    positions[i*3]=Math.sin(angle)*r;positions[i*3+1]=4+Math.random()*20;positions[i*3+2]=Math.cos(angle)*r;
  }
  const starGeo=new THREE.BufferGeometry();starGeo.setAttribute("position",new THREE.BufferAttribute(positions,3));
  const stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xb9e4ff,size:.09,transparent:true,opacity:.68,depthWrite:false}));
  scene.add(stars);
  // Real connected rooms and corridors; loaded only after entering the optional 3D world.
  const roomModule=await import("./hub-rooms-3d.js?v=20261116-7");
  let desiredOrigin=new THREE.Vector3(),origin=new THREE.Vector3(),journey=null;
  const rooms=roomModule.createRoomSystem(THREE,{scene,group,root,mats,colors,clickTargets,reduced,onNavigate:enterRoom});
  bot.visible=false; // Own avatar is now the animated, skin-equipped Probot controlled by the support user.
  walls.visible=false;roof.visible=false;central.visible=false;stars.visible=false;
  mats.floor.color.set(0xc9dce4);mats.dark.color.set(0x233b50);
  const sunlight=new THREE.DirectionalLight(0xfff0d7,2.4);sunlight.position.set(-32,60,45);scene.add(sunlight);
  const decoModule=await import("./hub-office-decor.js?v=20261116-7");
  const officeDeco=decoModule.decorateOffice(THREE,{scene,group,root,rooms,mats,clickTargets,stations});
  const [socialModule,rigModule,voiceModule]=await Promise.all([
    import("./hub-office-social.js?v=20261116-8"),
    import("./hub-office-probot-rig.js?v=20261116-8"),
    import("./hub-office-voice.js?v=20261116-8")
  ]);
  const officeSocial=socialModule.createOfficeSocial(THREE,{
    root,scene,rooms,
    getPose:()=>({x:origin.x,z:origin.z,yaw:avatarYaw,room:closestRoom(),walking:walkingNow,sitting}),
    getSkin:()=>window.SellerProSkins?.active?.(),goRoom:enterRoom,
    createProbotRig:rigModule.createOfficeProbot,
    createVoice:voiceModule.createOfficeVoice
  });
  function enterRoom(roomId){
    if(sitting)standUp();
    const dest=rooms.go(roomId);
    document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"rooms_explored",key:roomId}}));
    const from=origin.clone(),to=dest.origin.clone();
    const hub=new THREE.Vector3(0,0,0);
    const fromDist=from.distanceTo(hub),toDist=to.distanceTo(hub);
    const path=[from];
    if(fromDist>12&&toDist>12&&from.distanceTo(to)>9)path.push(hub);
    path.push(to);
    journey={path,elapsed:0,duration:path.length===3?3.9:2.25,targetYaw:dest.yaw};
    desiredOrigin.copy(to);
    desiredDistance=dest.distance;
    desiredPitch=.02;
    optsRoomInfo(roomId);
    options.onSound?.("portal");
  }
  function optsRoomInfo(roomId){
    const label=roomId==="ares"?"ARES 3D é uma simulação. Chamados reais só no ARES original.":roomId==="stock"?"Você está no armazém 3D: corredores, estantes e encomendas.":roomId==="control"?"Sala de controle geral: explore monitores e o núcleo central.":"Central operacional: escolha um corredor ou um módulo.";
    const hud=root.querySelector(".fx-world-guidance");
    if(hud){const heading=hud.querySelector("strong");if(heading)heading.textContent=rooms.rooms[roomId]?.title||"Universo Seller Pro";hud.lastChild.textContent=label;}
    const real=root.querySelector("#fxAresRealLink");
    if(real)real.hidden=roomId!=="ares";
  }
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const pressed=new Set();let walkTarget=null,walkingNow=false,sitting=false,seatStation=null,avatarYaw=0,officeElapsed=0;
  function closestRoom(){
    const list=Object.entries(rooms.rooms).filter(([k,v])=>k!=="hub");
    if(origin.length()<20)return "hub";
    return list.sort((a,b)=>Math.hypot(origin.x-a[1].x,origin.z-a[1].z)-Math.hypot(origin.x-b[1].x,origin.z-b[1].z))[0]?.[0]||"hub";
  }
  const workUi=document.createElement("div");workUi.className="fx-office-work-actions";workUi.hidden=true;
  workUi.innerHTML='<span id="fxOfficeWorkInfo">Probot sentado no computador</span><button type="button" id="fxOfficeWorkOpen"><i class="fa-solid fa-desktop"></i> Usar computador</button><button type="button" id="fxOfficeStand"><i class="fa-solid fa-person-walking"></i> Levantar</button>';
  root.append(workUi);
  function standUp(){
    sitting=false;seatStation=null;workUi.hidden=true;desiredDistance=15;officeSocial.playEmote("idle");
  }
  function officeInteract(info){
    if(!info)return;
    const anchor=info.type==="sit"?info.desk:info.point;
    if(anchor&&typeof anchor.getWorldPosition==="function"){
      const local=info.type==="sit"?new THREE.Vector3(0,0,2.05):new THREE.Vector3(0,0,0);
      anchor.localToWorld(local);
      desiredOrigin.set(local.x,0,local.z);
      walkTarget=null;journey=null;
      if(info.type==="sit"){
        const facing=new THREE.Vector3(0,0,-1).applyQuaternion(anchor.getWorldQuaternion(new THREE.Quaternion()));
        avatarYaw=Math.atan2(facing.x,facing.z);
      }
    }
    if(info.type==="sit"){
      document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"office_sits"}}));
      sitting=true;walkingNow=false;seatStation=info.station;
      desiredDistance=8;desiredPitch=-.07;
      workUi.querySelector("#fxOfficeWorkInfo").textContent="Probot sentado • "+(info.station?.title||"Computador");
      workUi.hidden=false;officeSocial.playEmote("idle");
      officeSocial.hint.textContent="Você sentou na mesa de suporte. Use o computador ou levante.";
    }else if(info.type==="coffee"){
      document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"coffee"}}));
      standUp();officeSocial.playEmote("coffee");
      officeSocial.hint.textContent="☕ Café servido! O Probot está tomando uma pausa.";
    }else if(info.type==="dance"){
      document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"office_dances"}}));
      standUp();officeSocial.playEmote("dance");
      officeSocial.hint.textContent="🕺 Probot entrou na pista e começou a dançar!";
    }
  }
  workUi.querySelector("#fxOfficeWorkOpen").addEventListener("click",()=>{
    if(seatStation)options.onSelect?.(seatStation,canvas);
  });
  workUi.querySelector("#fxOfficeStand").addEventListener("click",standUp);
  const dock=document.createElement("nav");dock.className="fx-world-dock";dock.setAttribute("aria-label","Atalhos dos módulos do universo 3D");
  stations.forEach(s=>{
    const button=document.createElement("button");button.type="button";button.textContent=s.title;
    button.dataset.station=s.id;button.addEventListener("click",()=>selectStation(s));
    dock.append(button);
  });
  root.append(dock);
  function snapProgress(){
    const progress=Math.max(0,Math.min(1,Number(options.getProgress?.()||0)));
    const level=progress>=1?4:progress>=.75?3:progress>=.4?2:1;
    upgradeLevels.forEach(o=>o.deco.visible=level>=o.lv);
    missionDots.forEach((obj,i)=>{obj.material=i<Math.round(progress*8)?mats.teal:mats.blue;});
    return progress;
  }
  function selectStation(s){
    if(!s||travel)return;
    if(rooms.current!=="hub"){options.onSelect?.(s,canvas);return;}
    const item=stationGroups.find(x=>x.station.id===s.id);
    if(!item){options.onSelect?.(s,canvas);return;}
    travel={station:s,remaining:reduced.matches?.15:1.05};
    desiredYaw=item.angle;desiredDistance=6.7;desiredPitch=.04;
    options.onSound?.("portal");
    dock.querySelectorAll("button").forEach(btn=>btn.disabled=true);
  }
  function onDown(e){
    if(e.button!==0&&e.pointerType!=="touch")return;
    down={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};
    isDragging=false;canvas.setPointerCapture?.(e.pointerId);
  }
  const officeHover=document.createElement("div");officeHover.className="fx-office-hover";
  officeHover.hidden=true;root.append(officeHover);let lastHoverAt=0;
  function onMove(e){
    if(!down){
      if(performance.now()-lastHoverAt<85)return;
      lastHoverAt=performance.now();
      const r=canvas.getBoundingClientRect();
      pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
      ray.setFromCamera(pointer,camera);
      const target=ray.intersectObjects(clickTargets,false)[0]?.object;
      const data=target?.userData||{};
      const message=data.officeInteraction?.title||data.station?.title||(data.room?"Visitar "+(rooms.rooms[data.room]?.title||"sala"):"");
      canvas.style.cursor=message?"pointer":"grab";
      officeHover.hidden=!message;
      if(message){
        officeHover.textContent=message+(data.station?" • clique para abrir":"");
        officeHover.style.left=e.clientX+"px";officeHover.style.top=e.clientY+"px";
      }
      return;
    }
    if(travel||journey)return;
    officeHover.hidden=true;
    const dx=e.clientX-down.lastX,dy=e.clientY-down.lastY;
    if(Math.abs(e.clientX-down.x)+Math.abs(e.clientY-down.y)>9)isDragging=true;
    if(isDragging){
      desiredYaw-=dx*.0048;
      desiredPitch=Math.max(-.25,Math.min(.31,desiredPitch+dy*.0035));
    }
    down.lastX=e.clientX;down.lastY=e.clientY;
  }
  function onUp(e){
    if(!down)return;
    const drag=isDragging;
    down=null;isDragging=false;
    if(drag||travel||journey)return;
    const r=canvas.getBoundingClientRect();
    pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    ray.setFromCamera(pointer,camera);
    const hit=ray.intersectObjects(clickTargets,false)[0];
    if(hit?.object?.userData?.officeInteraction)officeInteract(hit.object.userData.officeInteraction);
    else if(hit?.object?.userData?.room)enterRoom(hit.object.userData.room);
    else if(hit?.object?.userData?.station)selectStation(hit.object.userData.station);
    else {
      const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
      const ground=new THREE.Vector3();
      if(ray.ray.intersectPlane(plane,ground)){if(sitting)standUp();walkTarget={x:ground.x,z:ground.z};}
    }
  }
  function onWheel(e){
    e.preventDefault();if(travel||journey)return;
    desiredDistance=THREE.MathUtils.clamp(desiredDistance+e.deltaY*.025,7,34);
  }
  function canWalk(x,z){
    if(x*x+z*z<=23*23)return true;
    const corridorX=Math.abs(z)<3.7&&Math.abs(x)<=98;
    const corridorZ=Math.abs(x)<3.7&&Math.abs(z)<=98;
    const insideRoom=Object.values(rooms.rooms).some(r=>r&&r.x!==undefined&&Math.abs(x-r.x)<10.1&&Math.abs(z-r.z)<11.1);
    return corridorX||corridorZ||insideRoom;
  }
  function moveTo(x,z){
    const nx=THREE.MathUtils.clamp(x,-107,107),nz=THREE.MathUtils.clamp(z,-107,107);
    if(canWalk(nx,nz)){desiredOrigin.set(nx,0,nz);return true;}
    if(canWalk(nx,desiredOrigin.z)){desiredOrigin.x=nx;return true;}
    if(canWalk(desiredOrigin.x,nz)){desiredOrigin.z=nz;return true;}
    return false;
  }
  function onKey(e){
    if(!active||document.activeElement?.matches("input,textarea,select,button"))return;
    const key=e.key.toLowerCase();
    if(["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown","shift","e"].includes(key)){
      if(key!=="shift")e.preventDefault();
      pressed.add(key);
      if(sitting&&["w","a","s","d"].includes(key))standUp();
      if(key==="arrowleft")desiredYaw-=.23;
      if(key==="arrowright")desiredYaw+=.23;
      if(key==="arrowup")desiredPitch=Math.max(-.3,desiredPitch-.07);
      if(key==="arrowdown")desiredPitch=Math.min(.3,desiredPitch+.07);
      if(key==="e"){
        const pos=new THREE.Vector3(desiredOrigin.x,2.7,desiredOrigin.z);
        const hits=clickTargets.map(obj=>({obj,d:obj.getWorldPosition(new THREE.Vector3()).distanceTo(pos)})).filter(o=>o.d<10).sort((a,b)=>a.d-b.d);
        const nearest=hits[0]?.obj;
        if(nearest?.userData.room)enterRoom(nearest.userData.room);
        else if(nearest?.userData.station)selectStation(nearest.userData.station);
      }
    }
  }
  function onKeyUp(e){pressed.delete(e.key.toLowerCase());}
  function size(){
    const w=innerWidth,h=innerHeight;
    camera.aspect=w/Math.max(h,1);camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,mobile.matches?1.2:1.65));
    renderer.setSize(w,h);
  }
  function progressUpdate(){snapProgress();}
  window.addEventListener("sellerpro:world-progress",progressUpdate);
  const themeHandler=(e)=>{
    const color=e.detail?.accent;
    if(color&&/^#[0-9a-f]{6}$/i.test(color)){
      centerLight.color.set(color);
      mats.orange.color.set(color);mats.orange.emissive.set(color);
      stationGroups.filter(s=>["stock","lojas"].includes(s.station.id)).forEach(s=>{
        const m=s.screen.material;
        if(m.map)m.map.dispose();
        m.map=panelTexture(s.station,new THREE.Color(color).getHex());m.needsUpdate=true;
        s.light.color.set(color);
      });
    }
  };
  window.addEventListener("sellerpro:fx-theme",themeHandler);
  canvas.addEventListener("pointerdown",onDown);canvas.addEventListener("pointermove",onMove);
  canvas.addEventListener("pointerup",onUp);
  canvas.addEventListener("pointercancel",()=>{down=null;isDragging=false;});
  canvas.addEventListener("wheel",onWheel,{passive:false});
  window.addEventListener("resize",size,{passive:true});
  document.addEventListener("keydown",onKey);
  document.addEventListener("keyup",onKeyUp);
  let lastPing=0;
  const desiredCameraPos=new THREE.Vector3(),target=new THREE.Vector3(),robotDesired=new THREE.Vector3();
  const robotLook=new THREE.Vector3();
  function animate(ms){
    raf=0;if(!active||disposed)return;
    const fps=mobile.matches?32:60;
    if(ms-lastFrame<1000/fps){raf=requestAnimationFrame(animate);return;}
    const dt=Math.min((ms-lastFrame)/1000,.07)||.016;lastFrame=ms;worldTime+=dt;
    if(!document.hidden){officeElapsed+=dt;if(officeElapsed>=60){officeElapsed-=60;document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"office_minutes"}}));}}
    const f=reduced.matches?1:1-Math.exp(-dt*5.1);
    // Game-like walking: held WASD keys and touch controls animate continuously.
    if(!journey&&!travel&&!sitting){
      const keys=officeSocial.mobileKeys;
      let dx=0,dz=0;
      if(pressed.has("w")||keys.has("w")){dx-=Math.sin(desiredYaw);dz-=Math.cos(desiredYaw);}
      if(pressed.has("s")||keys.has("s")){dx+=Math.sin(desiredYaw);dz+=Math.cos(desiredYaw);}
      if(pressed.has("a")||keys.has("a")){dx+=Math.sin(desiredYaw-Math.PI/2);dz+=Math.cos(desiredYaw-Math.PI/2);}
      if(pressed.has("d")||keys.has("d")){dx+=Math.sin(desiredYaw+Math.PI/2);dz+=Math.cos(desiredYaw+Math.PI/2);}
      walkingNow=Boolean(dx||dz||walkTarget);
      if(dx||dz){avatarYaw=Math.atan2(dx,dz);walkTarget=null;const length=Math.hypot(dx,dz);const speed=dt*(pressed.has("shift")?15:9.4);
        moveTo(desiredOrigin.x+dx/length*speed,desiredOrigin.z+dz/length*speed);
      }else if(walkTarget){
        const deltaX=walkTarget.x-desiredOrigin.x,deltaZ=walkTarget.z-desiredOrigin.z;
        const length=Math.hypot(deltaX,deltaZ);
        if(length>.45){avatarYaw=Math.atan2(deltaX,deltaZ);const pace=Math.min(dt*8.5,length);
          if(!moveTo(desiredOrigin.x+deltaX/length*pace,desiredOrigin.z+deltaZ/length*pace))walkTarget=null;
        }else walkTarget=null;
      }
    }
    if(journey)walkingNow=true;
    if(sitting)walkingNow=false;
    // Smooth third-person orbit camera over the office. Browser actions remain clickable.
    yaw=THREE.MathUtils.lerp(yaw,desiredYaw,f);
    pitch=THREE.MathUtils.lerp(pitch,desiredPitch,f);
    distance=THREE.MathUtils.lerp(distance,desiredDistance,f);
    if(journey){
      journey.elapsed+=dt;
      const ratio=Math.min(1,journey.elapsed/journey.duration);
      const legs=journey.path.length-1,segment=Math.min(legs-1,Math.floor(ratio*legs));
      const local=Math.min(1,ratio*legs-segment);
      const smooth=local*local*(3-2*local);
      origin.lerpVectors(journey.path[segment],journey.path[segment+1],smooth);
      const direction=journey.path[segment+1].clone().sub(journey.path[segment]);
      if(direction.lengthSq()>.1){desiredYaw=Math.atan2(direction.x,direction.z);avatarYaw=desiredYaw;}
      if(ratio>.88)desiredYaw=journey.targetYaw;
      if(ratio>=1){journey=null;desiredYaw=rooms.rooms[rooms.current].yaw;origin.copy(desiredOrigin);}
    }else{
      origin.lerp(desiredOrigin,f*.78);
    }
    desiredCameraPos.set(origin.x+Math.sin(yaw)*distance,7.8+distance*.32+pitch*3.1,origin.z+Math.cos(yaw)*distance);
    camera.position.lerp(desiredCameraPos,f);
    target.set(origin.x,2.4+pitch*2.5,origin.z);
    camera.lookAt(target);
    if(!reduced.matches){
      coreCrystal.position.y=2.3+Math.sin(worldTime*1.6)*.2;
      coreCrystal.rotation.y+=dt*.62;coreCrystal.rotation.z+=dt*.19;
      orbitalRings.forEach((ring,i)=>{ring.rotation.y+=dt*(i%2?.6:-.42);ring.rotation.x+=dt*.22;});
      coreTorus.rotation.z+=dt*.17;
      stars.rotation.y+=dt*.0015;
      stationGroups.forEach((item,i)=>{
        item.halo.rotation.z=worldTime*(i%2===0?.08:-.09);
        item.light.intensity=7+Math.sin(worldTime*1.5+i)*2;
      });
      adsBars.forEach(item=>{item.bar.scale.y=.84+Math.sin(worldTime*2+item.index)*.2;});
      ticketBits.forEach(item=>{item.mesh.position.y=item.origin+Math.sin(worldTime*1.7+item.index)*.28;item.mesh.rotation.y=Math.sin(worldTime+item.index)*.23;});
      missionDots.forEach((dot,i)=>{dot.position.y=-2.45+Math.sin(worldTime*1.8+i*.65)*.17;dot.rotation.y+=dt*.9;});
      upgradeLevels.forEach(o=>{if(o.deco.visible)o.deco.rotation.y+=dt*.009;});
      rooms.update(worldTime,dt,snapProgress());
      officeDeco.update(worldTime);
    }
    officeSocial.tick(worldTime,dt,camera);
    // Animated user-controlled Probot is rendered by the social rig, not a follower.
    if(travel){
      travel.remaining-=dt;
      if(travel.remaining<=0){
        const chosen=travel.station;travel=null;
        dock.querySelectorAll("button").forEach(btn=>btn.disabled=false);
        options.onSelect?.(chosen,canvas);
        return;
      }
    }
    renderer.render(scene,camera);
    raf=requestAnimationFrame(animate);
  }
  function start(){
    if(disposed||active)return;
    active=true;
    size();snapProgress();
    lastFrame=performance.now()-16;
    raf=requestAnimationFrame(animate);
    document.dispatchEvent(new CustomEvent("sellerpro:activity",{detail:{type:"rooms_explored",key:closestRoom()}}));
    void officeSocial.start();
  }
  function stop(){active=false;walkingNow=false;pressed.clear();walkTarget=null;if(raf)cancelAnimationFrame(raf);raf=0;lastFrame=0;void officeSocial.stop();}
  function recenter(){
    if(sitting)standUp();
    travel=null;enterRoom("hub");desiredPitch=.03;
    dock.querySelectorAll("button").forEach(btn=>btn.disabled=false);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;stop();
    window.removeEventListener("resize",size);
    window.removeEventListener("sellerpro:world-progress",progressUpdate);
    window.removeEventListener("sellerpro:fx-theme",themeHandler);
    document.removeEventListener("keydown",onKey);
    document.removeEventListener("keyup",onKeyUp);
    document.removeEventListener("sellerpro:skin-changed",onSkinChanged);
    scene.traverse(obj=>{
      if(obj.geometry)obj.geometry.dispose();
      if(obj.material){
        const materials=Array.isArray(obj.material)?obj.material:[obj.material];
        materials.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});
      }
    });
    officeSocial.dispose();officeDeco.dispose();rooms.dispose();workUi.remove();officeHover.remove();renderer.dispose();canvasWrap.remove();dock.remove();
  }
  window.addEventListener("pagehide",dispose,{once:true});
  // Clicking panel focuses and flies toward it; keyboard dock remains available.
  start();
  return {start,stop,recenter,dispose,goRoom:enterRoom,get activeRoom(){return rooms.current;}};
}
