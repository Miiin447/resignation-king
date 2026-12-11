const activityOrder=['main','hidden','room','playing'];
const waiting=activity=>activity==='main'||activity==='room';

export function gameAlias(value){
 return typeof value==='string'&&value.trim().length<=12?value.trim():'';
}

function summarize(state){
 const summary={main:0,room:0,playing:0,aliases:{main:[],room:[]}};
 for(const connections of Object.values(state)){
  let activity, alias='';
  for(const entry of connections){
   const rank=activityOrder.indexOf(entry.activity);
   if(rank===-1||rank<activityOrder.indexOf(activity))continue;
   if(activity!==entry.activity)alias='';
   activity=entry.activity;
   if(waiting(activity))alias=alias||gameAlias(entry.alias);
  }
  if(activity===undefined||activity==='hidden')continue;
  summary[activity]++;
  if(alias)summary.aliases[activity].push(alias);
 }
 for(const names of Object.values(summary.aliases))names.sort((a,b)=>a.localeCompare(b,'ko'));
 return summary;
}

export function connectLobbyPresence(client,id,render,onRoomCreated){
 const channel=client.channel('resignation-king:lobby-presence:v1',{config:{presence:{key:id,enabled:true}}});
 let desired, published, synced=false, joined=false, publishing=false, retry;
 const listeners=new AbortController();
 const listen=(name,fn)=>window.addEventListener(name,fn,{signal:listeners.signal});
 let closed=false, paused=false, acknowledged=false, generation=0;
 const initialTimeout=setTimeout(()=>render(null,'unavailable'),12000);

 function refresh(){
  if(closed||!joined||!synced||!acknowledged||paused||!navigator.onLine)return;
  clearTimeout(initialTimeout);
  render(summarize(channel.presenceState()));
 }
 function unavailable(){
  clearTimeout(initialTimeout);
  acknowledged=false;
  render(null,'unavailable');
 }
 async function publish(){
  if(closed||!joined||paused||!navigator.onLine||publishing||!desired||desired===published)return;
  const payload=desired, attempt=generation;
  publishing=true;
  let result;
  try{result=await channel.track(payload)}catch{result='error'}
  publishing=false;
  if(attempt!==generation){publish();return}
  if(result==='ok'){
   published=payload;
   acknowledged=true;
   refresh();
   publish();
  }else{
   unavailable();
   retry=setTimeout(publish,4000);
  }
 }
 channel.on('broadcast',{event:'room-created'},onRoomCreated);
 channel.on('presence',{event:'sync'},()=>{synced=true;refresh()}).subscribe(status=>{
  if(closed)return;
  clearTimeout(retry);
  generation++;
  joined=status==='SUBSCRIBED';
  published=undefined;
  // The SDK may deliver the initial snapshot before the join acknowledgement.
  if(!joined){synced=false;unavailable()}
  publish();
 });
 listen('offline',unavailable);
 listen('online',()=>{
  published=undefined;
  publish();
 });
 listen('pagehide',()=>{
  paused=true;
  generation++;
  published=undefined;
  acknowledged=false;
  clearTimeout(retry);
  if(joined)channel.untrack().catch(()=>{});
 });
 listen('pageshow',()=>{
  if(!paused)return;
  paused=false;
  publish();
 });
 function update(activity,alias){
  const payload=waiting(activity)&&alias?{activity,alias}:{activity};
  if(payload.activity===desired?.activity&&payload.alias===desired?.alias)return;
  desired=payload;
  clearTimeout(retry);
  publish();
 }
 return {update, disconnect(){
  closed=true;generation++;
  listeners.abort();clearTimeout(retry);clearTimeout(initialTimeout);
  client.removeChannel(channel).catch(()=>{});
 },notifyRoomCreated(){
  if(joined && !paused)channel.send({type:'broadcast',event:'room-created',payload:{}}).catch(()=>{});
 }};
}
