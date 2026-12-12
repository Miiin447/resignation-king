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

// A zero bid can only break on a server-confirmed win and the final public bid.
export function zeroBidBreak(previous,next){
 if(!previous||previous.code!==next.code||previous.round!==next.round||
    (!next.exitRace&&!next.zeroBidRisk)||next.forfeitEnd||next.agreedRetirement)return null;
 const history=next.history??[], oldCount=previous.history?.length??0;
 const added=history.length-oldCount;
 if(added<0||added>1||!['play','teams-review','score','end'].includes(next.phase))return null;
 const feedback=next.event?.id===28;
 if(feedback&&history.length===1&&next.phase==='teams-review')return null;
 // The first win may already be in history when bid revisions are published.
 const published=feedback&&['bid-revision','teams-review'].includes(previous.phase)&&
  oldCount===1&&history.length>=1&&next.phase!=='teams-review';
 const index=published?0:added===1?history.length-1:-1;
 if(index<0)return null;
 const result=history[index], seat=result?.winner;
 if(result?.voided||!Number.isInteger(seat)||!result.table?.some(entry=>entry.seat===seat)||
    next.players?.[seat]?.bid!==0||next.players[seat].left)return null;
 if(history.slice(0,index).some(trick=>!trick.voided&&trick.winner===seat))return null;
 return {seat,number:index+1,deferred:published};
}

// Event 25 records the once-per-seat award in the public resolved trick.
// A card modifier or a forecast is not evidence of the event firing.
export function wordTrapRecipient(state,trick){
 if(state.event?.id!==25||trick?.voided)return;
 return trick?.stressEffects?.find(({seat,card,amount})=>
  card===undefined&&amount===1&&trick.table.some(entry=>entry.seat===seat))?.seat;
}
