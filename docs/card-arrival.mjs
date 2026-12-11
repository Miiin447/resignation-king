// Presentation only: derive arrivals from authoritative snapshots, not animation events.
export function cardArrivals(previous,next){
 const none={live:[],completed:[]};
 if(!previous||previous.code!==next.code||previous.round!==next.round)return none;
 const oldCount=previous.history?.length??0, count=next.history?.length??0;
 if(count<oldCount||count>oldCount+1)return none; // Don't replay on catch-up.
 const fresh=(cards,known)=>cards.filter(t=>!known.some(p=>p.seat===t.seat&&p.card===t.card)).map(t=>t.seat);
 const oldTable=previous.table??[];
 return {
  live:next.phase==='play'?fresh(next.table??[],previous.trick===next.trick?oldTable:[]):[],
  completed:count===oldCount+1?fresh(next.history.at(-1)?.table??[],previous.trick===count?oldTable:[]):[]
 };
}
const clamp=(n,max)=>Math.max(-max,Math.min(max,n));
export function cardFlight(source,dest,own,index=0){
 const x=source?clamp((source.left+source.width/2)-(dest.left+dest.width/2),150):0;
 const y=source?clamp((source.top+source.height/2)-(dest.top+dest.height/2),92):own?48:-36;
 const angle=x===0?(own?-5:5):(x<0?-8:8);
 const translate=y===0&&x===0?(own?32:-28):y;
 return {
  frames:[
   {translate:x+'px '+translate+'px',rotate:angle+'deg',scale:'.86',opacity:.35},
   {offset:.74,translate:'0px 0px',rotate:'0deg',scale:'1.035',opacity:1,boxShadow:'0 0 0 3px rgba(53,148,149,.65)'},
   {translate:'0px 0px',rotate:'0deg',scale:'1',opacity:1,boxShadow:'0 0 0 0 transparent'}
  ],
  options:{duration:320,delay:Math.min(index,3)*28,easing:'cubic-bezier(.18,.76,.32,1)',fill:'backwards'}
 };
}
