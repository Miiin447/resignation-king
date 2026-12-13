let config, pending=false, queued=false, timer, peerMetrics=[0,0,0];
let lobbyInteractionAt;
function requestPulse(){
 if(pending)queued=true;
 else pulse();
}
async function pulse(){
 if(!config||pending)return;
 const current=config;
 pending=true;
 const metrics=peerMetrics;peerMetrics=[0,0,0];
 try{
  const response=await fetch(current.endpoint,{
   method:'POST',headers:current.headers,body:JSON.stringify({type:'pulse',code:current.code,presenceV2:true,cardRulesV2:true,balanceRulesV1:true,agreedRetirementV1:true,allBidMissV1:true,bidErrorPenaltyV1:true,bidRewardV1:true,fullBidRewardV1:true,deepGraceV1:true,specialCardsV3:true,outcomesV1:true,peerSync:current.peerSync,publicRoomAlias:current.publicRoomAlias,...(Number.isFinite(lobbyInteractionAt)?{lobbyIdleAge:Math.max(0,Date.now()-lobbyInteractionAt)}:{}),peerMetrics:metrics.some(Boolean)?metrics:undefined}),
   signal:AbortSignal.timeout(8000)
  });
  if(response.ok){
   const snapshot=await response.json();
   if(config===current)postMessage(snapshot);
  }
 }catch{
  // A later pulse or a page refresh will retry.
 }finally{
  pending=false;
  if(queued){queued=false;pulse()}
 }
}
onmessage=({data})=>{
 if(data==='pulse'){requestPulse();return}
 if(data?.lobbyActivity!==undefined){lobbyInteractionAt=data.lobbyActivity??undefined;if(data.immediate)requestPulse();return}
 if(Number.isInteger(data?.peerMetric)&&data.peerMetric>=0&&data.peerMetric<3){peerMetrics[data.peerMetric]++;return}
 config=data;
 lobbyInteractionAt=config?.lobbyInteractionAt;
 clearInterval(timer);
 if(config){requestPulse();timer=setInterval(pulse,config.spectating?30000:12000)}
};
