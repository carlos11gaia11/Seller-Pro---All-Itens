/* 20 distinct Probot premium geometries.
 * Procedural low-poly silhouettes; each modelType builds an independent mesh set.
 * Does not modify shared Three.js geometry/materials used by free skins.
 */
export function createPremiumRigDecoration(THREE,rig,skin){
  const type=skin?.modelType||"classic";
  if(type==="classic")return {animate(){},dispose(){}};
  const {figure,headPivot,armGroups,legGroups,head,torso,antenna,base,side,trim,highlight}=rig;
  const mounts=[],parts=[],geometries=[],materials=[],animated=[];
  const matGlow=new THREE.MeshBasicMaterial({color:skin.accent||"#ffa657",transparent:true,opacity:.81,depthWrite:false,side:THREE.DoubleSide});
  const matSteel=new THREE.MeshStandardMaterial({color:skin.rim||"#d8c1a4",metalness:.72,roughness:.26});
  const matDark=new THREE.MeshStandardMaterial({color:skin.face||"#101b2a",metalness:.45,roughness:.48});
  const matShell=new THREE.MeshStandardMaterial({color:skin.shell||"#9aa1a7",metalness:.42,roughness:.38});
  const matCrack=new THREE.MeshBasicMaterial({color:skin.eyes||"#ffe17b"});
  materials.push(matGlow,matSteel,matDark,matShell,matCrack);
  const g=(parent=figure,x=0,y=0,z=0)=>{
    const o=new THREE.Group();o.position.set(x,y,z);parent.add(o);mounts.push(o);return o;
  };
  const add=(geo,material,parent,x=0,y=0,z=0,rot=null)=>{
    geometries.push(geo);
    const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);
    if(rot)m.rotation.set(...rot);
    parent.add(m);parts.push(m);return m;
  };
  const box=(parent,x,y,z,w,h,d,m=matSteel,rot)=>add(new THREE.BoxGeometry(w,h,d),m,parent,x,y,z,rot);
  const sph=(parent,x,y,z,r,m=matGlow)=>add(new THREE.IcosahedronGeometry(r,1),m,parent,x,y,z);
  const cyl=(parent,x,y,z,r1,r2,h,m=matSteel,rot)=>add(new THREE.CylinderGeometry(r1,r2,h,10),m,parent,x,y,z,rot);
  const cone=(parent,x,y,z,r,h,m=matSteel,rot)=>add(new THREE.ConeGeometry(r,h,9),m,parent,x,y,z,rot);
  const tor=(parent,x,y,z,r,tube,m=matGlow,rot)=>add(new THREE.TorusGeometry(r,tube,8,35),m,parent,x,y,z,rot);
  const blade=(parent,x,y,z,height=.9,material=matSteel,rot=0)=>{
    const group=g(parent,x,y,z);group.rotation.z=rot;
    const edge=cone(group,0,height*.43,0,.105,height,material);
    box(group,0,-.11,0,.24,.10,.15,matDark);
    return group;
  };
  const horns=(parent,wide=.56,height=.58,mat=matSteel)=>{
    for(const sign of [-1,1]){
      const horn=cone(parent,sign*wide,.80,0,.18,height,mat,[0,0,sign*-.44]);
      cone(parent,sign*(wide+.2),.97,.05,.08,.25,matGlow,[0,0,sign*.40]);
    }
  };
  const shoulder=(sideSign,shape="box",size=1)=>{
    const p=g(armGroups[sideSign>0?1:0],sideSign*.04,.01,0);
    if(shape==="spike")for(let j=0;j<3;j++)cone(p,sideSign*(.12+j*.15),.23+j*.04,-.04,.18*size,(.44+j*.15)*size,matSteel,[0,0,sideSign*-.33]);
    else if(shape==="round")sph(p,sideSign*.14,.02,0,.37*size,matSteel);
    else box(p,sideSign*.13,.11,.0,.58*size,.36*size,.72*size,matSteel,[0,0,sideSign*.15]);
    return p;
  };
  const wing=(parent,sign,material=matShell,height=1.6)=>{
    const frame=g(parent,sign*.42,1.48,-.33);
    frame.rotation.y=sign*.25;
    const upper=box(frame,sign*.58,.54,-.3,.15,height,.10,matSteel,[0,0,sign*-.52]);
    const panel=box(frame,sign*.73,.39,-.37,.79,height*.82,.07,material,[0,0,sign*-.36]);
    const tip=cone(frame,sign*1.12,1.18,-.40,.26,.65,material,[0,0,sign*-.44]);
    animated.push((t)=>{frame.rotation.z=sign*(.11+.12*Math.sin(t*1.7));});
    return frame;
  };
  const cape=(w=1.3,h=1.5,material=matShell)=>{
    const c=g(figure,0,1.37,-.45);
    box(c,0,-h*.45,-.17,w,h,.095,material,[-.10,0,0]);
    animated.push(t=>{c.rotation.x=Math.sin(t*1.5)*.07;});
    return c;
  };
  const steam=()=>{
    const sparks=g(figure,0,0,0);
    for(let i=0;i<6;i++){
      const p=sph(sparks,(i%3-.9)*.39,1.6,-.32, .055+(i%2)*.03,matGlow);
      animated.push(t=>{p.position.y=1.6+((t*.48+i*.27)%1.55);p.scale.setScalar(.6+.3*Math.sin(t*2+i));});
    }
  };
  // Individual silhouette and material behaviors.
  switch(type){
    case "infernal":{
      head.scale.set(1.1,.97,1.08);torso.scale.set(1.13,1.0,1.08);
      horns(headPivot,.51,.86,matShell);
      box(headPivot,0,.01,.50,.77,.18,.18,matDark);
      for(const x of [-.55,.55]){shoulder(Math.sign(x),"spike",1.15);}
      wing(figure,-1,matShell,1.35);wing(figure,1,matShell,1.35);
      steam();break;
    }
    case "samurai":{
      const helm=g(headPivot,0,.79,0);
      cyl(helm,0,.10,0,.63,.76,.19,matSteel);
      cone(helm,0,.36,0,.67,.40,matShell);
      for(const sx of [-1,1])box(helm,sx*.56,-.2,0,.18,.55,.66,matDark,[0,0,sx*.20]);
      box(headPivot,0,.04,.48,.71,.35,.12,matShell);
      shoulder(-1,"box",1.1);shoulder(1,"box",1.1);
      blade(figure,-.71,1.35,-.45,1.43,matSteel,-.61);
      cape(1.1,1.3,matDark);break;
    }
    case "berserker":{
      head.scale.set(1.23,.81,1.06);torso.scale.set(1.45,1.27,1.36);
      horns(headPivot,.48,.52,matDark);
      shoulder(-1,"spike",1.5);shoulder(1,"spike",1.5);
      for(const sign of [-1,1]){
        const hand=g(armGroups[sign>0?1:0],sign*.09,-.58,.06);
        box(hand,0,0,0,.58,.47,.60,matSteel);
        cone(hand,sign*.3,.19,.1,.2,.48,matShell,[0,0,sign*-.3]);
      }
      box(figure,0,1.16,.40,.8,.25,.13,matGlow);break;
    }
    case "cyber-ninja":{
      const hood=g(headPivot,0,.31,-.13);
      cone(hood,0,.69,-.03,.76,.81,matDark);
      box(headPivot,0,.22,.51,.98,.28,.07,matGlow);
      blade(figure,.46,1.75,-.51,1.28,matShell,.70);
      blade(figure,-.46,1.75,-.51,1.28,matShell,-.70);
      for(const sign of [-1,1]){
        const jet=g(legGroups[sign>0?1:0],0,-.5,-.25);
        cyl(jet,0,-.05,0,.16,.24,.43,matDark);
        sph(jet,0,-.29,0,.12,matGlow);
      }break;
    }
    case "dragon":{
      head.scale.set(1.03,.91,1.18);
      box(headPivot,0,.12,.68,.59,.30,.62,matShell);
      for(const x of [-.33,.33])cone(headPivot,x,.85,-.18,.14,.55,matSteel,[.24,0,0]);
      wing(figure,-1,matShell,2.0);wing(figure,1,matShell,2.0);
      const tail=g(figure,0,.60,-.42);tail.rotation.x=-.46;
      for(let k=0;k<4;k++){
        const joint=cone(tail,0,-.19-k*.22,-.09-k*.12,.23-k*.033,.31,matShell,[Math.PI/2,0,0]);
      }
      animated.push(t=>{tail.rotation.y=Math.sin(t*2)*.35;});
      break;
    }
    case "king":{
      const regalia=g(headPivot,0,.81,0);
      cyl(regalia,0,0,0,.62,.62,.25,matShell);
      for(let i=0;i<7;i++){
        const a=i/7*Math.PI*2;
        cone(regalia,Math.cos(a)*.54,.33,Math.sin(a)*.37,.15,.49,matSteel);
      }
      cape(1.85,2.05,matShell);
      shoulder(-1,"round",1.2);shoulder(1,"round",1.2);
      const staff=g(armGroups[1],.29,-.36,.25);
      cyl(staff,0,-.1,0,.06,.06,2.25,matSteel);
      sph(staff,0,1.03,0,.24,matGlow);
      break;
    }
    case "ghost":{
      // Remove feet and float, replacing legs with a tapered spectral shroud.
      legGroups.forEach(l=>l.visible=false);
      head.scale.set(.92,1.15,.92);torso.scale.set(.85,1.32,.8);
      cyl(figure,0,.76,-.03,.28,.68,1.17,matGlow);
      const veil=g(headPivot,0,.3,0);
      add(new THREE.SphereGeometry(.88,14,11,0,Math.PI*2,0,Math.PI*.69),matGlow,veil,0,0,0);
      for(let i=0;i<4;i++){
        const spirit=sph(figure,(i-1.5)*.50,1.3,-.35,.13,matGlow);
        animated.push(t=>{spirit.position.y=1.2+.3*Math.sin(t*1.6+i);});
      }
      animated.push(t=>{figure.position.y+=.16+.17*Math.sin(t*1.4);});break;
    }
    case "toxic":{
      const tank=g(figure,0,1.3,-.48);
      for(const sign of [-1,1]){
        cyl(tank,sign*.35,.03,0,.21,.22,.96,matGlow);
        box(tank,sign*.35,.54,0,.38,.10,.3,matSteel);
        const pipe=tor(figure,sign*.54,1.32,-.15,.41,.045,matGlow,[0,Math.PI/2,sign*.48]);
      }
      box(headPivot,0,.18,.51,.74,.29,.21,matDark);
      for(const sign of [-1,1])cyl(headPivot,sign*.43,.12,.59,.16,.15,.22,matGlow,[Math.PI/2,0,0]);
      shoulder(-1,"round",.8);shoulder(1,"round",.8);
      steam();break;
    }
    case "gladiator":{
      const crest=g(headPivot,0,.79,0);
      for(let i=-3;i<=3;i++)cone(crest,i*.16,.18+Math.abs(i)*-.03,0,.13,.57,matShell);
      shoulder(-1,"round",1.27);
      const shield=g(armGroups[0],-.43,-.30,.28);
      cyl(shield,0,0,.19,.64,.64,.13,matShell,[Math.PI/2,0,0]);
      tor(shield,0,0,.29,.45,.075,matGlow);
      const spear=g(armGroups[1],.31,-.28,.10);
      cyl(spear,0,-.10,0,.035,.035,2.7,matSteel);
      cone(spear,0,1.31,0,.13,.43,matGlow);
      for(const sign of [-1,1])box(figure,sign*.37,.67,0,.33,.52,.45,matDark,[0,0,sign*.22]);
      break;
    }
    case "hunter":{
      const scope=g(headPivot,.43,.35,.46);
      cyl(scope,0,0,.15,.21,.22,.52,matDark,[Math.PI/2,0,0]);
      sph(scope,0,0,.48,.13,matGlow);
      shoulder(1,"box",1.18);
      box(figure,0,1.3,-.6,.83,.72,.35,matDark);
      const scanner=g(armGroups[1],.35,-.40,.43);
      box(scanner,0,0,.04,.33,.30,1.25,matSteel);
      box(scanner,0,.13,.70,.31,.11,.40,matGlow);
      const radar=g(figure,0,2.62,-.28);
      tor(radar,0,0,0,.35,.035,matGlow,[Math.PI/2,0,0]);
      animated.push(t=>{radar.rotation.y=t*1.2;});break;
    }
    case "hologram":{
      const rings=g(figure,0,1.35,0);
      for(let k=0;k<3;k++){
        const a=tor(rings,0,0,0,.90+k*.21,.026,matGlow,[k*.39,.18*k,.36*k]);
        animated.push(t=>{a.rotation.z=t*(k%2?.44:-.33);a.rotation.x=t*.3;});
      }
      for(let i=0;i<8;i++){
        const pix=box(figure,Math.sin(i*2.4)*.8,1.1+Math.cos(i*1.3)*1.1,Math.cos(i*2.4)*.44,.15,.19,.15,matGlow);
        animated.push(t=>{pix.visible=Math.sin(t*4+i*1.4)>.0;});
      }
      const shell=box(headPivot,0,.26,.05,1.49,1.16,.91,matGlow);
      animated.push(t=>{shell.visible=Math.sin(t*8)>.8;});break;
    }
    case "apocalypse":{
      head.scale.set(.91,1.11,.98);
      box(figure,-.46,1.16,.28,.65,.73,.30,matDark,[0,0,-.2]);
      box(figure,.44,1.32,.21,.70,.35,.35,matShell,[0,0,.33]);
      shoulder(-1,"spike",.83);shoulder(1,"box",1.55);
      const arm=g(armGroups[0],-.14,-.56,0);
      box(arm,0,0,.13,.55,.62,.30,matShell);
      for(let i=0;i<3;i++)cone(arm,(i-1)*.2,-.44,.27,.10,.38,matSteel,[Math.PI,0,0]);
      const aerial=g(headPivot,.39,.85,-.11);box(aerial,0,.20,0,.10,.52,.08,matDark,[0,0,.28]);
      sph(aerial,.10,.52,0,.10,matGlow);steam();break;
    }
    case "dark-knight":{
      horns(headPivot,.53,.71,matDark);head.scale.set(1.14,1.12,1.05);
      shoulder(-1,"spike",1.16);shoulder(1,"spike",1.16);
      cape(1.55,2.0,matDark);
      const sword=blade(armGroups[1],.35,-.35,.22,1.47,matSteel,.13);
      box(headPivot,0,.15,.52,.95,.21,.16,matDark);
      for(const sign of [-1,1])wing(figure,sign,matDark,1.5);
      break;
    }
    case "volcanic":{
      head.scale.set(1.12,1.02,.95);torso.scale.set(1.5,1.37,1.3);
      for(let i=0;i<12;i++){
        const a=i/12*Math.PI*2;
        const p=sph(figure,Math.sin(a)*.54,1.1+Math.cos(a*.6)*.42,Math.cos(a)*.34,.28+(i%3)*.05,matDark);
        if(i%3===0)sph(figure,p.position.x,p.position.y,p.position.z+.21,.09,matGlow);
      }
      for(const sign of [-1,1]){
        shoulder(sign,"spike",1.5);
        sph(armGroups[sign>0?1:0],sign*.12,-.55,.06,.33,matShell);
      }
      steam();break;
    }
    case "storm":{
      head.scale.set(.89,1.0,.93);
      const tesla=g(figure,0,1.64,-.37);
      for(const sign of [-1,1]){
        cyl(tesla,sign*.43,.25,0,.16,.24,1.3,matDark);
        for(let i=0;i<4;i++)tor(tesla,sign*.43,.01+i*.20,0,.20,.044,matGlow,[Math.PI/2,0,0]);
        sph(tesla,sign*.43,.99,0,.21,matGlow);
        shoulder(sign,"round",1.0);
      }
      for(let i=0;i<4;i++){
        const arc=tor(figure,0,1.2+(i%2)*.55,0,.6+i*.18,.026,matGlow,[i*.4,0,i*.3]);
        animated.push(t=>{arc.visible=Math.sin(t*7+i*3)>-.05;arc.rotation.y=t*.5;});
      }
      break;
    }
    case "beast":{
      head.scale.set(1.03,.79,1.13);torso.scale.set(1.38,1.24,1.20);
      for(const sign of [-1,1])cone(headPivot,sign*.51,.83,-.12,.20,.66,matShell,[0,0,sign*-.26]);
      box(headPivot,0,.05,.70,.54,.27,.58,matDark);
      for(let i=0;i<4;i++)cone(headPivot,(i-1.5)*.13,-.12,.77,.068,.31,matSteel,[Math.PI,0,0]);
      for(const sign of [-1,1]){
        const claw=g(armGroups[sign>0?1:0],sign*.12,-.58,.24);
        for(let i=0;i<3;i++)cone(claw,(i-1)*.19,-.31,.22,.07,.39,matShell,[Math.PI,0,0]);
        shoulder(sign,"round",1.12);
      }
      const tail=g(figure,0,.85,-.38);
      cone(tail,0,-.43,-.33,.25,.88,matShell,[Math.PI/2,0,0]);
      animated.push(t=>{tail.rotation.y=Math.sin(t*3)*.33;});break;
    }
    case "anubis":{
      head.scale.set(.86,1.3,.83);
      const ears=g(headPivot,0,.78,0);
      for(const sign of [-1,1])cone(ears,sign*.42,.48,.0,.23,.97,matDark,[0,0,sign*.05]);
      box(headPivot,0,.02,.66,.42,.38,.75,matDark);
      box(headPivot,0,-.12,.49,.60,.08,.34,matGlow);
      const collar=tor(figure,0,1.52,0,.62,.14,matSteel,[Math.PI/2,0,0]);
      const staff=g(armGroups[1],.25,-.38,.14);
      cyl(staff,0,.02,0,.05,.05,2.15,matSteel);
      tor(staff,0,1.12,0,.21,.06,matGlow);break;
    }
    case "pirate":{
      const hat=g(headPivot,0,.78,-.05);
      cyl(hat,0,.02,0,.85,.77,.13,matDark);
      box(hat,0,.30,0,.97,.46,.42,matDark);
      for(const sign of [-1,1])cone(hat,sign*.57,.38,0,.25,.37,matDark,[0,0,sign*.58]);
      box(headPivot,-.25,.35,.50,.42,.20,.06,matDark);
      const patch=box(headPivot,0,.29,.49,.76,.035,.03,matSteel,[0,0,-.12]);
      const hook=g(armGroups[0],-.12,-.59,0);
      tor(hook,-.05,-.22,.1,.25,.09,matSteel,[0,0,.43]);
      box(figure,0,.95,.38,.79,.13,.13,matDark);
      for(let i=0;i<4;i++){
        const gear=tor(figure,(i%2?-.46:.45),1.1+(i%2)*.35,-.34,.14,.048,matGlow);
        animated.push(t=>{gear.rotation.z=t*.6*(i%2?1:-1);});
      }break;
    }
    case "galactic":{
      head.scale.set(1.06,1.17,1.0);
      const halo=g(headPivot,0,.89,0);
      for(let i=0;i<2;i++){
        const ring=tor(halo,0,0,0,.79+i*.18,.060,matGlow,[Math.PI/2+(i*.4),0,0]);
        animated.push(t=>{ring.rotation.y=t*(i%2?-.48:.38);});
      }
      for(const sign of [-1,1]){
        const p=g(figure,sign*1.04,1.6,0);
        sph(p,0,0,0,.41,matShell);sph(p,0,.15,.26,.18,matGlow);
        animated.push(t=>{p.position.y=1.6+Math.sin(t*1.5+sign)*.15;});
      }
      cape(1.6,1.6,matDark);
      const planet=g(figure,0,2.0,0);
      for(let i=0;i<3;i++){
        const orb=sph(planet,.8,0,0,.12+(i%2)*.04,matGlow);
        animated.push(t=>{orb.position.set(Math.cos(t*.8+i*2.1)*1.23,Math.sin(t*.55+i)*.23,Math.sin(t*.8+i*2.1)*.75);});
      }break;
    }
    case "seller-legend":{
      head.scale.set(1.12,1.09,1.10);torso.scale.set(1.31,1.25,1.26);
      const crown=g(headPivot,0,.87,0);
      cyl(crown,0,0,0,.69,.64,.21,matShell);
      for(let i=0;i<5;i++){const a=i/5*Math.PI*2;cone(crown,Math.cos(a)*.58,.36,Math.sin(a)*.45,.18,.52,matGlow);}
      wing(figure,-1,matGlow,2.1);wing(figure,1,matGlow,2.1);
      shoulder(-1,"round",1.4);shoulder(1,"round",1.4);
      cape(1.42,1.75,matShell);
      for(let i=0;i<3;i++){
        const ring=tor(figure,0,1.28,0,.88+i*.20,.045,matGlow,[i*.38,i*.33,i*.15]);
        animated.push(t=>{ring.rotation.y=t*.2*(i%2?-1:1);});
      }
      const badge=box(figure,0,1.2,.50,.35,.40,.12,matGlow);
      const tip=cone(figure,0,1.24,.61,.16,.31,matSteel);
      steam();break;
    }
    default:{
      const emblem=sph(figure,0,1.35,.40,.19,matGlow);
      break;
    }
  }
  const animations=(t,{reduced=false}={})=>{
    if(reduced)return;
    for(const step of animated)step(t);
  };
  function dispose(){
    parts.forEach(m=>m.parent?.remove(m));
    mounts.reverse().forEach(o=>{o.parent?.remove(o);});
    geometries.forEach(x=>x.dispose());
    materials.forEach(x=>x.dispose());
  }
  return {animate:animations,dispose};
}
