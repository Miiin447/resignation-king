const maxPeers=8;
const maxPacketSize=96*1024;
const maxSignalSize=16*1024;
const utf8=new TextEncoder();

export const peerSyncAvailable=typeof RTCPeerConnection==='function'&&!!globalThis.crypto?.subtle;

export function publicRoomSnapshot(snapshot){
 const {me,hand,legal,myBid,spectating,peerKey,peerTag,peerProof,signalTopic,teamsReviewCards,...shared}=snapshot;
 return shared;
}

export async function roomVerifier(key){
 try{
  const publicKey=await crypto.subtle.importKey('jwk',{kty:'OKP',crv:'Ed25519',x:key},'Ed25519',false,['verify']);
  return async (state,tags,signature)=>{
   try{
    const bytes=Uint8Array.from(atob(signature),letter=>letter.charCodeAt(0));
    return await crypto.subtle.verify('Ed25519',publicKey,bytes,utf8.encode(JSON.stringify([state,tags])));
   }catch{return false}
  };
 }catch{return null}
}

export function connectRoomPeers(channel,onPacket,{spectating=false,onOutcome=()=>{}}={}){
 const id=crypto.randomUUID();
 const peers=new Map();
 let closed=false;
 const signal=(kind,to,sdp)=>channel.send({
  type:'broadcast',event:'room-peer-v1',payload:{kind,from:id,to,sdp,spectating}
 }).catch(()=>{});

 function remove(remote){
  const peer=peers.get(remote);
  if(!peer)return;
  peers.delete(remote);
  clearTimeout(peer.measureTimer);
  if(!closed)recordOutcome(peer,false);
  peer.connection.close();
 }
 function recordOutcome(peer,success){
  if(peer.measured)return;
  peer.measured=true;
  clearTimeout(peer.measureTimer);
  onOutcome(success);
 }
 function bind(remote,peer,data){
  peer.data=data;
  data.onopen=()=>recordOutcome(peer,true);
  if(data.readyState==='open')recordOutcome(peer,true);
  data.onmessage=({data:message})=>{
   if(typeof message!=='string'||message.length>maxPacketSize)return;
   try{
    const packet=JSON.parse(message);
    if(Array.isArray(packet)&&packet.length===3)onPacket(packet);
   }catch{}
  };
  data.onclose=()=>remove(remote);
 }
 function create(remote){
  if(peers.size>=(spectating?2:maxPeers))return;
  const connection=new RTCPeerConnection({iceServers:[{urls:'stun:stun.cloudflare.com:3478'}]});
  const peer={connection,data:null,measured:false};
  peer.measureTimer=setTimeout(()=>recordOutcome(peer,false),15000);
  peers.set(remote,peer);
  connection.ondatachannel=({channel:data})=>bind(remote,peer,data);
  connection.onconnectionstatechange=()=>{
   if(['failed','closed'].includes(connection.connectionState))remove(remote);
  };
  return peer;
 }
 async function description(remote,peer,offer){
  const {connection}=peer;
  const desc=await (offer?connection.createOffer():connection.createAnswer());
  await connection.setLocalDescription(desc);
  if(connection.iceGatheringState!=='complete'){
   await new Promise(resolve=>{
    function done(){
     clearTimeout(timer);
     connection.removeEventListener('icegatheringstatechange',change);
     resolve();
    }
    function change(){if(connection.iceGatheringState==='complete')done()}
    const timer=setTimeout(done,2500);
    connection.addEventListener('icegatheringstatechange',change);
   });
  }
  if(!closed&&peers.get(remote)===peer)await signal(offer?'offer':'answer',remote,connection.localDescription?.sdp);
 }

 channel.on('broadcast',{event:'room-peer-v1'},async ({payload})=>{
  if(closed||!payload||(spectating&&payload.spectating===true))return;
  const {kind,from,to,sdp}=payload;
  if(typeof from!=='string'||!(/^[a-f0-9-]{36}$/).test(from)||from===id)return;
  if(kind!=='hello'&&to!==id)return;
  try{
   if(kind==='hello'||kind==='invite'){
    if(peers.has(from))return;
    if(id>from){if(kind==='hello')await signal('invite',from);return}
    const peer=create(from);
    if(!peer)return;
    bind(from,peer,peer.connection.createDataChannel('room-state-v1'));
    await description(from,peer,true);
   }else if(typeof sdp==='string'&&sdp.length<=maxSignalSize){
    if(kind==='offer'&&id>from&&!peers.has(from)){
     const peer=create(from);
     if(!peer)return;
     await peer.connection.setRemoteDescription({type:'offer',sdp});
     await description(from,peer,false);
    }else if(kind==='answer'&&id<from){
     const peer=peers.get(from);
     if(peer?.connection.signalingState==='have-local-offer'){
      await peer.connection.setRemoteDescription({type:'answer',sdp});
     }
    }
   }
  }catch{remove(from)}
 });
 return {
  announce:()=>signal('hello'),
  get connected(){return [...peers.values()].some(peer=>peer.data?.readyState==='open')},
  publish(snapshot){
   const proof=snapshot.peerProof;
   if(!proof)return;
   const message=JSON.stringify([publicRoomSnapshot(snapshot),...proof]);
   if(message.length>maxPacketSize)return;
   for(const {data} of peers.values()){
    if(data?.readyState==='open'&&data.bufferedAmount<maxPacketSize){
     try{data.send(message)}catch{}
    }
   }
  },
  close(){
   closed=true;
   for(const remote of peers.keys())remove(remote);
  }
 };
}
