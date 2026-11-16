/**
 * Seller Pro Office — Firebase Realtime Database multiplayer connection.
 * This is isolated from Supabase operational tables. SupabaseApp is read only
 * to obtain the current display name; it is NEVER used to store office data.
 * Firebase Anonymous Authentication provides device-level identities only:
 * display names are NOT securely verified against Seller Pro Auth.
 * Configure Firebase Console Authentication + RTDB Rules before production.
 */
const FIREBASE_VERSION="11.10.0";
const BASE="https://www.gstatic.com/firebasejs/"+FIREBASE_VERSION+"/";
const CONFIG={
  apiKey:"AIzaSyBzPH542tB0EchGrLpj_Sn4kUYyr4HBKTI",
  authDomain:"gamesellerpro.firebaseapp.com",
  databaseURL:"https://gamesellerpro-default-rtdb.firebaseio.com",
  projectId:"gamesellerpro",
  storageBucket:"gamesellerpro.firebasestorage.app",
  messagingSenderId:"567118025527",
  appId:"1:567118025527:web:bc6590d7dd7ab206a300b2",
  measurementId:"G-4Y5BRSS8Z2"
};
const NETWORK_PATH="sellerProOffice/v1";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const clean=(value,max=28)=>String(value||"").replace(/[\u0000-\u001f<>]/g,"").replace(/\s+/g," ").trim().slice(0,max);
export async function connectOfficeRealtime({onPeople=()=>{},onMessages=()=>{},onStatus=()=>{},getPose=()=>({}),getSkin=()=>null}={}){
  let disposed=false,connected=false,canWrite=false,lastSent=0,lastMessage=0,unsubs=[],ping=null,sessionKey=null,me=null,connWatcher=null,lastPoseKey="";
  let api={sendPosition:()=>{},sendMessage:async()=>false,emote:()=>{},dispose:async()=>{},get connected(){return false;}};
  const status=(message,level="info")=>{if(!disposed)onStatus({message,level,connected});};
  const [appSdk,authSdk,dbSdk]=await Promise.all([
    import(BASE+"firebase-app.js"),
    import(BASE+"firebase-auth.js"),
    import(BASE+"firebase-database.js")
  ]);
  if(disposed)return api;
  const firebaseApp=appSdk.getApps().find(a=>a.name==="seller-pro-office-firebase")||appSdk.initializeApp(CONFIG,"seller-pro-office-firebase");
  const auth=authSdk.getAuth(firebaseApp);
  const credential=await authSdk.signInAnonymously(auth);
  me=credential.user;
  // Anonymous auth grants an isolated Firebase UID per device, not verified staff identity.
  const fb=dbSdk.getDatabase(firebaseApp);
  const app=window.SellerProApp;
  let name="Visitante";
  try{
    if(app?.ready)await Promise.race([app.ready,new Promise(resolve=>setTimeout(resolve,5000))]);
    name=clean(app?.profile?.nome||app?.user?.email?.split("@")[0]||"Visitante",22)||"Visitante";
  }catch{}
  const sessionId=(crypto?.randomUUID?.()||Math.random().toString(36).slice(2)).replace(/[^a-zA-Z0-9-]/g,"").slice(0,45);
  const presenceRoot=dbSdk.ref(fb,NETWORK_PATH+"/presence");
  const ownRef=dbSdk.ref(fb,NETWORK_PATH+"/presence/"+me.uid+"/"+sessionId);
  const connectedRef=dbSdk.ref(fb,".info/connected");
  const chatRoot=dbSdk.ref(fb,NETWORK_PATH+"/messages");
  const roomIds=new Set(["lobby","hub","control","support","meeting","ads","ares","stock","lojas","warehouse","academy","leadership","finance","studio"]);
  const allowedEmotes=new Set(["idle","wave","coffee","dance","celebrate"]);
  const snapshotPose=()=>{
    const p=getPose()||{},skin=getSkin?.()||{};
    return {
      name,
      x:clamp(Number(p.x)||0,-112,112),z:clamp(Number(p.z)||0,-112,112),
      yaw:((Number(p.yaw)||0)+Math.PI)%(Math.PI*2)-Math.PI,
      room:roomIds.has(p.room)?p.room:"lobby",
      color:/^#[a-f\d]{6}$/i.test(skin.accent||"")?skin.accent:"#ffae55",
      emote:allowedEmotes.has(p.emote)?p.emote:"idle",
      skinId:/^[a-z][a-z0-9-]{1,39}$/.test(skin.id||"")?skin.id:"classic",
      seat:Boolean(p.sitting),
      updatedAt:dbSdk.serverTimestamp()
    };
  };
  async function pushPose(force=false){
    if(!connected||!canWrite||disposed)return;
    const now=performance.now();
    if(!force&&now-lastSent<330)return;
    const pose=snapshotPose();
    const poseKey=[pose.x.toFixed(2),pose.z.toFixed(2),pose.yaw.toFixed(2),pose.room,pose.emote,pose.color,pose.skinId,pose.seat].join("|");
    if(!force&&poseKey===lastPoseKey)return;
    lastSent=now;lastPoseKey=poseKey;
    try{await dbSdk.set(ownRef,pose);}catch(err){
      canWrite=false;status("Firebase não permitiu publicar presença. Verifique as regras do Realtime Database.","warning");
    }
  }
  api.sendPosition=()=>{void pushPose(false);};
  api.emote=()=>{void pushPose(true);};
  api.sendMessage=async(text)=>{
    if(!connected||!canWrite||disposed)return false;
    const v=clean(text,210);if(!v||performance.now()-lastMessage<2500)return false;
    lastMessage=performance.now();
    try{
      await dbSdk.set(dbSdk.push(chatRoot),{
        uid:me.uid,
        name,
        text:v,
        ts:dbSdk.serverTimestamp()
      });
      return true;
    }catch(err){status("Mensagem não enviada. Revise as regras do Firebase.","warning");return false;}
  };
  api.dispose=async()=>{
    if(disposed)return;
    disposed=true;connected=false;canWrite=false;
    if(ping)clearInterval(ping);
    unsubs.forEach(fn=>{try{fn();}catch{}});unsubs=[];
    try{await dbSdk.remove(ownRef);}catch{}
    try{await dbSdk.onDisconnect(ownRef).cancel();}catch{}
  };
  Object.defineProperty(api,"connected",{get:()=>connected&&canWrite});
  // Read errors are reported. Never auto-install permissive rules.
  unsubs.push(dbSdk.onValue(presenceRoot,snapshot=>{
    const all=snapshot.val()||{},people=[];
    Object.entries(all).forEach(([uid,instances])=>{
      if(!instances||typeof instances!=="object")return;
      Object.entries(instances).forEach(([sid,p])=>{
        if(!p||typeof p!=="object")return;
        if(uid===me.uid&&sid===sessionId)return;
        if(people.length>=40)return;
        if(Date.now()-(Number(p.updatedAt)||0)>100000)return;
        people.push({id:uid+"/"+sid,name:clean(p.name,22)||"Visitante",
          x:clamp(Number(p.x)||0,-112,112),z:clamp(Number(p.z)||0,-112,112),yaw:Number(p.yaw)||0,
          color:/^#[a-f\d]{6}$/i.test(p.color||"")?p.color:"#89b9ff",
          room:roomIds.has(p.room)?p.room:"lobby",emote:allowedEmotes.has(p.emote)?p.emote:"idle",skinId:/^[a-z][a-z0-9-]{1,39}$/.test(p.skinId||"")?p.skinId:"classic",seat:p.seat===true});
      });
    });
    onPeople(people);
  },err=>status("Leitura de presença bloqueada no Firebase. Aplique as regras do projeto.","warning")));
  unsubs.push(dbSdk.onValue(dbSdk.query(chatRoot,dbSdk.limitToLast(35)),snapshot=>{
    const messages=[];
    snapshot.forEach(child=>{
      const m=child.val();
      if(!m||typeof m!=="object")return;
      const ts=Number(m.ts)||0;
      if(Date.now()-ts>86400000)return;
      messages.push({id:child.key,name:clean(m.name,22),text:clean(m.text,210),ts,own:m.uid===me.uid});
    });
    onMessages(messages);
  },err=>status("Chat do escritório bloqueado pelas regras do Firebase.","warning")));
  unsubs.push(dbSdk.onValue(connectedRef,async snapshot=>{
    const online=snapshot.val()===true;connected=online;
    if(!online){canWrite=false;lastPoseKey="";onPeople([]);status("Conectando ao Firebase em tempo real…","info");return;}
    try{
      // Important: register onDisconnect BEFORE first presence write.
      await dbSdk.onDisconnect(ownRef).remove();
      canWrite=true;
      await pushPose(true);
      if(canWrite)status("Escritório online • dados em tempo real pelo Firebase","online");
      else status("Firebase negou a escrita. Configure Realtime Database Rules.","warning");
    }catch(err){
      canWrite=false;status("Firebase sem permissão de presença. Configure Authentication e as regras fornecidas.","warning");
    }
  },err=>status("Não foi possível observar a conexão Firebase.","warning")));
  ping=setInterval(()=>{if(connected)void pushPose(true);},25000);
  status("Iniciando presença no Firebase Realtime Database…");
  return api;
}
