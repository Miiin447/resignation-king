let config, pending=false, timer;
async function pulse(){
 if(!config||pending)return;
 const current=config;
 pending=true;
 try{
  const response=await fetch(current.endpoint,{
   method:'POST',headers:current.headers,body:JSON.stringify({type:'pulse',code:current.code,peerSync:current.peerSync}),
   signal:AbortSignal.timeout(8000)
  });
  if(response.ok&&config===current)postMessage(await response.json());
 }catch{
  // A later pulse or a page refresh will retry.
 }finally{pending=false}
}
onmessage=({data})=>{
 if(data==='pulse'){pulse();return}
 config=data;
 clearInterval(timer);
 if(config){pulse();timer=setInterval(pulse,12000)}
};
