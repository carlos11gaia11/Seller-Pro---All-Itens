import {createPremiumRigDecoration} from "./hub-premium-geometry-v9.js?v=20261116-9";
/* Probot Office rig: articulated low-poly robot, original shape, walk/sit/dance animations.
 * Skins use only colors and verified local entitlements from SellerProSkins.
 */
export function createOfficeProbot(THREE,{scene,name="Probot",skin=null}={}){
  const mk=(c,metal=.16,rough=.52)=>new THREE.MeshStandardMaterial({color:c,metalness:metal,roughness:rough});
  const base=mk(skin?.shell||"#f4debc"),side=mk(skin?.shade||"#dfad83"),trim=mk(skin?.rim||"#92bad1"),face=mk(skin?.face||"#102b43",.12,.4);
  const eye=mk(skin?.eyes||"#8cfff1",.2,.3),highlight=mk(skin?.accent||"#ffae61",.24,.38);
  eye.emissive.set(eye.color);eye.emissiveIntensity=.9;
  highlight.emissive.set(highlight.color);highlight.emissiveIntensity=.38;
  const white=mk("#fffefe",.02,.7),dark=mk("#152c45",.21,.43);
  const assets=[base,side,trim,face,eye,highlight,white,dark];
  const group=new THREE.Group(),figure=new THREE.Group();
  group.add(figure);
  const mesh=(geo,mat,x,y,z,parent=figure)=>{
    const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
  };
  const bx=(w,h,d,mat,x,y,z,parent=figure)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const ball=(r,mat,x,y,z,parent=figure)=>mesh(new THREE.SphereGeometry(r,12,9),mat,x,y,z,parent);
  const capsule=(r,l,mat,x,y,z,parent=figure)=>mesh(new THREE.CapsuleGeometry(r,l,4,8),mat,x,y,z,parent);
  // Probot front faces camera at yaw=0 (toward positive local Z).
  const torso=bx(.89,.78,.60,base,0,1.16,0);
  const neck=bx(.20,.17,.21,trim,0,1.62,0);
  const headPivot=new THREE.Group();headPivot.position.y=1.78;figure.add(headPivot);
  const head=bx(1.26,.91,.78,base,0,.29,0,headPivot);
  const brow=bx(1.17,.17,.15,side,0,.67,.34,headPivot);
  const screen=bx(1.04,.61,.065,face,0,.29,.405,headPivot);
  const leftEye=ball(.105,eye,-.26,.37,.456,headPivot);
  const rightEye=ball(.105,eye,.26,.37,.456,headPivot);
  const mouth=mesh(new THREE.TorusGeometry(.17,.023,7,21,Math.PI),eye,0,.10,.452,headPivot);
  mouth.rotation.z=Math.PI;
  const antenna=mesh(new THREE.CylinderGeometry(.038,.045,.36,8),trim,0,.92,0,headPivot);
  const antennaTop=ball(.13,highlight,0,1.14,0,headPivot);
  bx(.41,.05,.08,side,-.35,-.11,.22,headPivot);
  bx(.41,.05,.08,side,.35,-.11,.22,headPivot);
  const heart=mesh(new THREE.OctahedronGeometry(.17,1),highlight,0,1.20,.335);
  const armGroups=[],legGroups=[];
  [-1,1].forEach(sign=>{
    const arm=new THREE.Group();arm.position.set(sign*.61,1.42,0);figure.add(arm);
    capsule(.125,.33,trim,sign*.09,-.29,0,arm);
    ball(.14,base,sign*.11,-.58,.02,arm);
    armGroups.push(arm);
    const leg=new THREE.Group();leg.position.set(sign*.255,.82,0);figure.add(leg);
    capsule(.155,.33,side,0,-.30,0,leg);
    bx(.35,.21,.55,trim,0,-.63,.14,leg);
    legGroups.push(leg);
  });
  // Branded shoulder emblem glows with the active skin.
  const patch=mesh(new THREE.OctahedronGeometry(.10,0),highlight,-.35,1.34,.36);
  // Cosmetic silhouette variations: crown, visor, hero cape, and coffee mug.
  const crown=new THREE.Group();headPivot.add(crown);crown.position.set(0,.82,0);
  bx(.94,.12,.46,highlight,0,0,0,crown);
  [-.32,0,.32].forEach((x,i)=>{
    const tip=mesh(new THREE.ConeGeometry(.16,i===1?.45:.31,7),highlight,x,i===1?.26:.20,0,crown);
  });
  const visor=bx(1.17,.48,.07,trim,0,.29,.51,headPivot);visor.visible=false;
  crown.visible=false;
  const cape=new THREE.Group();cape.position.set(0,1.45,-.32);figure.add(cape);cape.visible=false;
  const fabric=bx(.83,1.12,.07,highlight,0,-.58,-.10,cape);
  const cup=new THREE.Group();armGroups[1].add(cup);cup.position.set(.04,-.56,.15);
  mesh(new THREE.CylinderGeometry(.14,.12,.27,10),white,0,0,.08,cup);
  const handle=mesh(new THREE.TorusGeometry(.095,.025,6,12),trim,.16,.02,.09,cup);
  handle.rotation.y=Math.PI/2;cup.visible=false;
  let label=null,labelTexture=null;
  if(name){
    const c=document.createElement("canvas");c.width=512;c.height=128;
    const ctx=c.getContext("2d");
    ctx.fillStyle="rgba(7,27,44,.87)";
    if(ctx.roundRect){ctx.beginPath();ctx.roundRect(5,8,500,112,27);ctx.fill();}
    else ctx.fillRect(5,8,500,112);
    ctx.textAlign="center";ctx.font="bold 38px system-ui";ctx.fillStyle="#fff";ctx.fillText(String(name).slice(0,22),256,82,476);
    labelTexture=new THREE.CanvasTexture(c);labelTexture.colorSpace=THREE.SRGBColorSpace;
    label=mesh(new THREE.PlaneGeometry(2.8,.7),new THREE.MeshBasicMaterial({map:labelTexture,transparent:true,depthWrite:false,side:THREE.DoubleSide}),0,3.32,0,group);
    assets.push(label.material);
  }
  let premiumRig=null,currentSkinId=null;
  function applySkin(s={}){
    base.color.set(s.shell||"#f4debc");side.color.set(s.shade||"#dfad83");trim.color.set(s.rim||"#92bad1");
    face.color.set(s.face||"#102b43");eye.color.set(s.eyes||"#8cfff1");eye.emissive.copy(eye.color);
    highlight.color.set(s.accent||"#ffae61");highlight.emissive.copy(highlight.color);
    if(currentSkinId!==s.id){
      premiumRig?.dispose();premiumRig=null;
      head.scale.set(1,1,1);torso.scale.set(1,1,1);
      legGroups.forEach(l=>l.visible=true);
      armGroups.forEach(a=>a.scale.set(1,1,1));
      currentSkinId=s.id;
      crown.visible=false;visor.visible=false;cape.visible=false;
      if(s.modelType&&s.modelType!=="classic"){
        premiumRig=createPremiumRigDecoration(THREE,{
          figure,headPivot,armGroups,legGroups,head,torso,antenna,base,side,trim,highlight
        },s);
      }
    }
  }
  function animate(t,{walking=false,emote="idle",sitting=false,reduced=false}={}){
    const speed=walking?11:3,run=reduced?0:Math.sin(t*speed),sway=reduced?0:Math.sin(t*1.9);
    const animateExtra=()=>premiumRig?.animate(t,{reduced});
    cup.visible=emote==="coffee";
    figure.position.y=0;figure.rotation.set(0,0,0);
    headPivot.rotation.set(0,0,0);
    armGroups.forEach((arm,i)=>{arm.rotation.set(0,0,0);});
    legGroups.forEach(leg=>leg.rotation.set(0,0,0));
    if(sitting){
      figure.position.y=-.23;
      legGroups.forEach((leg,i)=>{leg.rotation.x=-1.24;leg.rotation.z=(i?-.05:.05);});
      armGroups.forEach((arm,i)=>{arm.rotation.x=-.84;arm.rotation.z=(i?.24:-.24);});
      headPivot.rotation.y=.11*sway;figure.rotation.z=.02*sway;
      animateExtra();return;
    }
    if(emote==="dance"){
      figure.rotation.z=reduced?0:Math.sin(t*6.9)*.20;
      figure.rotation.y=reduced?0:Math.sin(t*3.7)*.24;
      figure.position.y=reduced?0:Math.abs(Math.sin(t*7.8))*.20;
      headPivot.rotation.z=reduced?0:-Math.sin(t*6.8)*.25;
      armGroups.forEach((arm,i)=>{arm.rotation.z=(i?-.75:.75)+(reduced?0:Math.sin(t*8+i)*.5);arm.rotation.x=Math.sin(t*6+i*2)*.35;});
      legGroups.forEach((leg,i)=>leg.rotation.x=reduced?0:Math.sin(t*8+i*Math.PI)*.67);
      animateExtra();return;
    }
    if(emote==="wave"){
      armGroups[1].rotation.z=-2.3;armGroups[1].rotation.x=reduced?0:Math.sin(t*10)*.37;
      headPivot.rotation.y=reduced?0:Math.sin(t*2)*.18;animateExtra();return;
    }
    if(emote==="coffee"){
      armGroups[1].rotation.x=-1.50;armGroups[1].rotation.z=-.28;
      headPivot.rotation.x=reduced?0:-.12+Math.sin(t*1.4)*.05;animateExtra();return;
    }
    if(walking){
      armGroups[0].rotation.x=run*.68;armGroups[1].rotation.x=-run*.68;
      legGroups[0].rotation.x=-run*.82;legGroups[1].rotation.x=run*.82;
      figure.position.y=reduced?0:Math.abs(Math.sin(t*11))*.10;
      headPivot.rotation.y=reduced?0:Math.sin(t*5)*.035;
    }else{
      figure.position.y=reduced?0:Math.sin(t*1.65)*.035;
      headPivot.rotation.y=reduced?0:sway*.07;
      armGroups[0].rotation.z=-.09+sway*.03;armGroups[1].rotation.z=.09-sway*.03;
    }
    animateExtra();
  }
  if(scene)scene.add(group);
  if(skin)applySkin(skin);
  const dispose=()=>{
    if(scene)scene.remove(group);
    premiumRig?.dispose();
    group.traverse(o=>{o.geometry?.dispose?.();});
    assets.forEach(m=>m.dispose?.());labelTexture?.dispose();
  };
  return {group,label,applySkin,animate,dispose};
}
