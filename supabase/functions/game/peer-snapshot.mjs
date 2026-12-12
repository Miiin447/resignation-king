const utf8=new TextEncoder();
const prefix=Uint8Array.of(48,46,2,1,0,48,5,6,3,43,101,112,4,34,4,32);
const base64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));

export function peerSnapshots(sign){
 let keys;
 async function loadKeys(){
  const seed=(await sign('resignation-king:peer-ed25519:v1')).match(/../g).map(byte=>parseInt(byte,16));
  const privateKey=await crypto.subtle.importKey('pkcs8',Uint8Array.of(...prefix,...seed),'Ed25519',true,['sign']);
  const {x}=await crypto.subtle.exportKey('jwk',privateKey);
  return {privateKey,publicKey:x};
 }

 async function tag(code,seat,uid,{hand,legal,myBid}){
  return (await sign('peer-private:v1:'+JSON.stringify([code,seat,uid,hand,legal,myBid]))).slice(0,32);
 }

 return async (result,state,view,options)=>{
  if(!options?.peerSync||!('hand' in result))return result;
  try{
   const {hand,legal,myBid,me,spectating,teamsReviewCards,...shared}=result;
   const selfTag=me===null?null:await tag(result.code,me,state.players[me].uid,result);
   let peerKey,peerProof;
   // Reveal cards only in the authenticated room response for each active player.
   const share=options.peerPublish===true&&result.event?.id!==13;
   if(options.peerKey===true||share){
    keys??=loadKeys();
    const {privateKey,publicKey}=await keys;
    if(options.peerKey===true)peerKey=publicKey;
    if(share){
     const tags={};
     for(const player of state.players){
      if(!player.left)tags[player.seat]=await tag(result.code,player.seat,player.uid,view(state,player.uid));
     }
     const signature=await crypto.subtle.sign('Ed25519',privateKey,utf8.encode(JSON.stringify([shared,tags])));
     peerProof=[tags,base64(signature)];
    }
   }
   return {...result,peerTag:selfTag,peerKey,peerProof};
  }catch{
   // A signing failure must not affect normal gameplay.
   return result;
  }
 };
}
