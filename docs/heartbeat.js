let config, pending=false, timer, peerMetrics=[0,0,0];
async function pulse(){
 if(!config||pending)return;
 const current=config;
 pending=true;
 const metrics=peerMetrics;peerMetrics=[0,0,0];
 try{
  const response=await fetch(current.endpoint,{
   method:'POST',headers:current.headers,body:JSON.stringify({type:'pulse',code:current.code,presenceV2:true,peerSync:current.peerSync,peerMetrics:metrics.some(Boolean)?metrics:undefined}),
   signal:AbortSignal.timeout(8000)
  });
  if(response.ok&&config===current)postMessage(await response.json());
 }catch{
  // A later pulse or a page refresh will retry.
 }finally{pending=false}
}
onmessage=({data})=>{
 if(data==='pulse'){pulse();return}
 if(Number.isInteger(data?.peerMetric)&&data.peerMetric>=0&&data.peerMetric<3){peerMetrics[data.peerMetric]++;return}
 config=data;
 clearInterval(timer);
 if(config){pulse();timer=setInterval(pulse,config.spectating?30000:12000)}
};
