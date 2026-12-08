const preference='resignation-king-effects';
let enabled=localStorage.getItem(preference)!=='off';
let context, master, paper;
const masterVolume=.62;
const AudioEngine=window.AudioContext||window.webkitAudioContext;

export function unlockSound(){
 if(!enabled||!AudioEngine)return;
 try{
  if(!context){
   context=new AudioEngine();
   master=context.createGain();
   master.gain.value=masterVolume;
   master.connect(context.destination);
   paper=context.createBuffer(1,Math.ceil(context.sampleRate*.11),context.sampleRate);
   const samples=paper.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  if(context.state==='suspended')context.resume().catch(()=>{});
 }catch{
  // A device without usable audio can still play the game.
 }
}
export function soundEnabled(){return enabled}
export function setSound(value){
 enabled=value;
 localStorage.setItem(preference,value?'on':'off');
 if(master)master.gain.setTargetAtTime(value ? masterVolume : 0,context.currentTime,.008);
 if(value)unlockSound();
}
function note(at,frequency,end,seconds,level,type='sine'){
 const oscillator=context.createOscillator();
 const envelope=context.createGain();
 oscillator.type=type;
 oscillator.frequency.setValueAtTime(frequency,at);
 oscillator.frequency.exponentialRampToValueAtTime(end,at+seconds);
 envelope.gain.setValueAtTime(.0001,at);
 envelope.gain.exponentialRampToValueAtTime(level,at+.005);
 envelope.gain.exponentialRampToValueAtTime(.0001,at+seconds);
 oscillator.connect(envelope).connect(master);
 oscillator.start(at);oscillator.stop(at+seconds+.01);
}
function strike(at,frequency,seconds,level){
 const source=context.createBufferSource(), filter=context.createBiquadFilter(), envelope=context.createGain();
 source.buffer=paper;
 filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.8;
 envelope.gain.setValueAtTime(level,at);
 envelope.gain.exponentialRampToValueAtTime(.0001,at+seconds);
 source.connect(filter).connect(envelope).connect(master);
 source.start(at);source.stop(at+seconds+.01);
}
export function playSound(cue,delay=0){
 if(!enabled||document.hidden||context?.state!=='running')return;
 const at=context.currentTime+.012+delay;
 switch(cue){
  case 'card':
   strike(at,1700,.064,.39);
   note(at+.009,205,122,.046,.24,'triangle');
   break;
  case 'round':
   strike(at,2400,.046,.22);
   note(at+.035,560,490,.09,.16,'triangle');
   break;
  case 'trick':
  case 'win':
   note(at,494,490,.105,.16,'triangle');
   note(at+.079,659,653,.15,.17,'triangle');
   if(cue==='win')note(at+.164,784,780,.21,.19,'triangle');
   break;
  case 'stress':
   note(at,128,78,.13,.27,'triangle');
   strike(at+.009,560,.096,.24);
   break;
  case 'end':
   note(at,392,386,.16,.17,'triangle');
   note(at+.12,294,289,.20,.17,'triangle');
   break;
 }
}
export function soundForUpdate(previous,next){
 if(!previous||previous.code!==next.code||next.timedOut)return;
 if(next.round>previous.round){playSound('round');return}
 const oldTricks=previous.history?.length??0, newTricks=next.history?.length??0;
 const cardPlayed=newTricks>oldTricks||(next.table?.length??0)>(previous.table?.length??0);
 if(cardPlayed)playSound('card');
 if(next.phase==='end'&&previous.phase!=='end'){
  playSound(next.winners.includes(next.me)?'win':'end',cardPlayed ? .12 : 0);
  return;
 }
 if(newTricks>oldTricks)playSound('trick',.12);
 if(next.me!=null&&previous.me!=null&&next.phase==='score'&&previous.phase!=='score'&&next.players[next.me].stress>previous.players[previous.me].stress){
  playSound('stress',newTricks>oldTricks ? .38 : .12);
 }
}
