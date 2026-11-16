/* Opt-in WebRTC office voice: Firebase RTDB is signaling/presence, NOT an audio server.
 * Audio is live peer-to-peer, never written to Firebase or Supabase.
 * 5 participants max on client; STUN-only needs TURN on restricted networks.
 */
export function createOfficeVoice({onStatus=()=>{},onRoster=()=>{},getName=()=>("Probot")}={}){
  const BASE="https://www.gstatic.com/firebasejs/11.10.0/";
  const PATH="sellerProOffice/v1";
  let stream=null,db=null,uid="",memberRef=null,signalRef=null,auth=null;
  let sdk=null,membersUnsub=null,signalUnsub=null,active=false,starting=false,muted=false,epoch=0;
  const peers=new Map(),sounds=new Map(),queued=new Map();
  const names=new Map(),limits={max:5},signalBacklog=[];
  const announce=(text,state="info")=>onStatus({text,state,active,muted});
  async function message(to,kind,body){
    if(!active||!db||!names.has(to))return;
    try{
      const r=sdk.push(sdk.ref(db,PATH+"/voiceSignals/"+to));
      await sdk.set(r,{from:uid,kind,body,at:sdk.serverTimestamp()});
    }catch(e){announce("Falha de sinalização de voz no Firebase.","warning");}
  }
  function shutPeer(id){
    const entry=peers.get(id);if(entry){try{entry.pc.close();}catch{}peers.delete(id);}
    const audio=sounds.get(id);if(audio){audio.srcObject=null;audio.remove();sounds.delete(id);}
    queued.delete(id);
  }
  async function peerFor(id){
    if(peers.has(id))return peers.get(id);
    if(!stream||!active||!names.has(id)||id===uid)return null;
    const pc=new RTCPeerConnection({iceServers:[
      {urls:"stun:stun.l.google.com:19302"},
      {urls:"stun:stun1.l.google.com:19302"}
    ]});
    const entry={pc,offered:false,negotiating:false};
    peers.set(id,entry);
    for(const track of stream.getAudioTracks())pc.addTrack(track,stream);
    pc.onicecandidate=e=>{
      if(e.candidate)void message(id,"ice",JSON.stringify(e.candidate.toJSON()));
    };
    pc.ontrack=e=>{
      if(!active)return;
      let a=sounds.get(id);
      if(!a){
        a=document.createElement("audio");a.autoplay=true;a.playsInline=true;
        a.setAttribute("aria-label","Áudio do colega "+(names.get(id)||"Suporte"));
        a.dataset.voiceUid=id;a.style.display="none";document.body.append(a);sounds.set(id,a);
      }
      a.srcObject=e.streams[0]||new MediaStream([e.track]);
      a.play().catch(()=>announce("Áudio remoto bloqueado. Clique em Ouvir colegas para liberar a reprodução.","warning"));
    };
    pc.onconnectionstatechange=()=>{
      if(!active)return;
      if(pc.connectionState==="failed"||pc.connectionState==="closed")shutPeer(id);
      if(pc.connectionState==="connected")announce("Voz conectada com a equipe.","online");
    };
    return entry;
  }
  async function createOffer(id){
    const entry=await peerFor(id);if(!entry||entry.offered||entry.negotiating)return;
    entry.negotiating=true;
    try{
      const offer=await entry.pc.createOffer();
      await entry.pc.setLocalDescription(offer);
      entry.offered=true;
      await message(id,"offer",JSON.stringify(entry.pc.localDescription));
    }catch(e){shutPeer(id);announce("Não foi possível iniciar a chamada WebRTC.","warning");}
    finally{entry.negotiating=false;}
  }
  async function handleSignal(signal){
    const from=signal?.from,kind=signal?.kind;
    if(!active||!names.has(from)||from===uid||!["offer","answer","ice"].includes(kind))return;
    if(typeof signal.body!=="string"||signal.body.length>16000)return;
    if(Math.abs(Date.now()-(Number(signal.at)||0))>60000)return;
    let data;
    try{data=JSON.parse(signal.body);}catch{return;}
    const entry=await peerFor(from);if(!entry)return;
    const pc=entry.pc;
    try{
      if(kind==="offer"){
        if(pc.signalingState!=="stable")return;
        await pc.setRemoteDescription(new RTCSessionDescription(data));
        const pending=queued.get(from)||[];queued.delete(from);
        for(const c of pending){try{await pc.addIceCandidate(new RTCIceCandidate(c));}catch{}}
        const answer=await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await message(from,"answer",JSON.stringify(pc.localDescription));
      }else if(kind==="answer"){
        if(pc.signalingState!=="have-local-offer")return;
        await pc.setRemoteDescription(new RTCSessionDescription(data));
        const pending=queued.get(from)||[];queued.delete(from);
        for(const c of pending){try{await pc.addIceCandidate(new RTCIceCandidate(c));}catch{}}
      }else if(kind==="ice"){
        if(pc.remoteDescription)await pc.addIceCandidate(new RTCIceCandidate(data));
        else queued.set(from,[...(queued.get(from)||[]).slice(-19),data]);
      }
    }catch(e){announce("Problema ao negociar áudio com outro participante.","warning");}
  }
  async function join(){
    if(active||starting)return false;
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
      announce("Voz requer HTTPS e navegador com suporte a microfone/WebRTC.","warning");return false;
    }
    starting=true;
    const generation=++epoch;
    try{
      const [a,d]=await Promise.all([import(BASE+"firebase-app.js"),import(BASE+"firebase-database.js")]);
      if(generation!==epoch)throw Error("Entrada na voz cancelada");
      sdk=d;const firebaseApp=a.getApps().find(x=>x.name==="seller-pro-office-firebase");
      if(!firebaseApp)throw Error("Firebase ainda não está conectado");
      const authSDK=await import(BASE+"firebase-auth.js");
      auth=authSDK.getAuth(firebaseApp);
      uid=auth.currentUser?.uid||"";
      if(!uid)throw Error("A presença Firebase precisa estar conectada antes do áudio");
      db=d.getDatabase(firebaseApp);
      memberRef=d.ref(db,PATH+"/voiceMembers/"+uid);
      signalRef=d.ref(db,PATH+"/voiceSignals/"+uid);
      const members=await d.get(d.ref(db,PATH+"/voiceMembers"));
      const already=members.val()||{};
      const others=Object.keys(already).filter(id=>id!==uid);
      if(others.length>=limits.max-1)throw Error("Sala de voz cheia (limite experimental de "+limits.max+" pessoas)");
      // Permission requested only in this direct user-initiated action.
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(generation!==epoch){
        stream.getTracks().forEach(track=>track.stop());stream=null;
        throw Error("Entrada na voz cancelada");
      }
      active=true;muted=false;
      // Set deletion before publishing membership; never record audio or store streams.
      await d.onDisconnect(memberRef).remove();
      if(generation!==epoch)throw Error("Entrada na voz cancelada");
      await d.set(memberRef,{name:String(getName()).slice(0,22)||"Probot",joinedAt:d.serverTimestamp()});
      if(generation!==epoch)throw Error("Entrada na voz cancelada");
      signalUnsub=d.onChildAdded(signalRef,async snapshot=>{
        const messageValue=snapshot.val();
        try{
          if(messageValue?.from&&!names.has(messageValue.from))signalBacklog.push(messageValue);
          else await handleSignal(messageValue);
        }finally{d.remove(snapshot.ref).catch(()=>{});}
      },e=>announce("Regras Firebase não permitem receber sinais de voz.","warning"));
      membersUnsub=d.onValue(d.ref(db,PATH+"/voiceMembers"),snap=>{
        const members=snap.val()||{};
        names.clear();Object.entries(members).forEach(([id,v])=>{
          if(v&&typeof v.name==="string")names.set(id,v.name.slice(0,22));
        });
        onRoster(Array.from(names.entries()).map(([id,name])=>({id,name,self:id===uid})));
        for(const id of peers.keys())if(!names.has(id))shutPeer(id);
        if(signalBacklog.length){
          const ready=signalBacklog.splice(0);
          ready.forEach(m=>{if(names.has(m.from))void handleSignal(m);});
        }
        for(const id of names.keys()){
          if(id===uid||peers.has(id))continue;
          // Lexicographic initiator prevents a WebRTC offer collision.
          if(uid<id)void createOffer(id);
        }
      },()=>announce("Sem permissão para ler a sala de voz no Firebase.","warning"));
      announce("Microfone ativo • áudio direto por WebRTC","online");
      return true;
    }catch(err){
      const problem=err?.name==="NotAllowedError"?"Permissão de microfone negada.":String(err?.message||"Erro de conexão de voz").slice(0,150);
      await leave();
      announce(problem,"warning");return false;
    }finally{starting=false;}
  }
  function setMuted(mute){
    muted=Boolean(mute);
    for(const track of stream?.getAudioTracks()||[])track.enabled=!muted;
    announce(muted?"Microfone silenciado.":"Microfone ligado.","online");
  }
  async function leave(){
    epoch++;active=false;muted=false;names.clear();signalBacklog.length=0;onRoster([]);
    membersUnsub?.();signalUnsub?.();membersUnsub=null;signalUnsub=null;
    for(const id of Array.from(peers.keys()))shutPeer(id);
    for(const track of stream?.getTracks()||[])track.stop();
    stream=null;
    if(memberRef&&sdk){
      try{await sdk.remove(memberRef);}catch{}
      try{await sdk.onDisconnect(memberRef).cancel();}catch{}
    }
    memberRef=null;signalRef=null;uid="";
    announce("Voz desligada. Microfone liberado.","idle");
  }
  function resumeAudio(){
    Promise.all(Array.from(sounds.values()).map(audio=>audio.play().catch(()=>{})))
      .then(()=>announce("Reprodução de colegas solicitada.","online"));
  }
  return {join,leave,setMuted,resumeAudio,get active(){return active},get muted(){return muted}};
}
