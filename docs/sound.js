const preference='resignation-king-effects';
let enabled=localStorage.getItem(preference)!=='off';
let context, master, makeupGain, paper;
let soundChange=0;
const volumePreference='resignation-king-volume';
const masterVolume=1.85, defaultVolume=80;
const outputGain=()=>masterVolume*volume/defaultVolume+Math.max(0,volume-defaultVolume)*.0375;
const peakVolumeBoost=()=>1+Math.max(0,volume-defaultVolume)/(100-defaultVolume);
let volume=savedVolume();
function savedVolume(){
 const stored=localStorage.getItem(volumePreference);
 const value=stored===null?defaultVolume:Number(stored);
 return Number.isFinite(value)?Math.min(100,Math.max(0,value)):defaultVolume;
}
export function soundVolume(){return volume}
export function setVolume(value){
 volume=Math.min(100,Math.max(0,value));
 localStorage.setItem(volumePreference,String(volume));
 updateGain();
}
function updateGain(){
 if(!master)return;
 const now=context.currentTime;
 master.gain.cancelScheduledValues(now);
 if(!enabled)master.gain.setValueAtTime(0,now);
 else master.gain.setTargetAtTime(outputGain(),now,.008);
 makeupGain.gain.cancelScheduledValues(now);
 makeupGain.gain.setTargetAtTime(.75*peakVolumeBoost(),now,.008);
}
export async function previewSound(){
 if(enabled&&volume>0&&await prepareAudio()&&enabled)playSound('turn');
}
export const leaveCueMs=330;
const AudioEngine=window.AudioContext||window.webkitAudioContext;

async function prepareAudio(){
 if(!AudioEngine)return false;
 try{
  if(!context){
   context=new AudioEngine();
   const mix=context.createDynamicsCompressor();
   mix.threshold.value=-6;
   mix.knee.value=5;
   mix.ratio.value=8;
   mix.attack.value=.002;
   mix.release.value=.095;
   makeupGain=context.createGain();
   // The limiter curve below expects half-scale input.
   makeupGain.gain.value=.75*peakVolumeBoost();
   const limiter=context.createWaveShaper();
   limiter.curve=Float32Array.from({length:2049},(_,i)=>{
    const sample=(i/1024-1)*2;
    const magnitude=Math.abs(sample);
    const knee=.78, margin=.18;
    return Math.sign(sample)*(magnitude<=knee?magnitude:knee+margin*Math.tanh((magnitude-knee)/margin));
   });
   mix.connect(makeupGain).connect(limiter).connect(context.destination);
   master=context.createGain();
   master.gain.value=enabled?outputGain():0;
   master.connect(mix);
   paper=context.createBuffer(1,Math.ceil(context.sampleRate*.18),context.sampleRate);
   const samples=paper.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  if(context.state==='suspended')await context.resume();
  return context.state==='running';
 }catch{return false}
}
export function unlockSound(){
 if(enabled)return prepareAudio();
}
export function soundEnabled(){return enabled}
export async function setSound(value){
 enabled=value;
 localStorage.setItem(preference,value?'on':'off');
 updateGain();
 const change=++soundChange;
 if(!value||!await prepareAudio()||change!==soundChange)return;
 chime(context.currentTime+.012,[586,880],{step:.105,length:.23,level:.2});
}
function note(at,frequency,end,seconds,level,type='sine'){
 const oscillator=context.createOscillator();
 const envelope=context.createGain();
 oscillator.type=type;
 oscillator.frequency.setValueAtTime(frequency,at);
 oscillator.frequency.exponentialRampToValueAtTime(end,at+seconds);
 envelope.gain.setValueAtTime(.0001,at);
 envelope.gain.exponentialRampToValueAtTime(level,at+.005);
 envelope.gain.exponentialRampToValueAtTime(level*.62,at+seconds*.37);
 envelope.gain.exponentialRampToValueAtTime(level*.15,at+seconds*.78);
 envelope.gain.exponentialRampToValueAtTime(.0001,at+seconds);
 oscillator.connect(envelope).connect(master);
 oscillator.start(at);oscillator.stop(at+seconds+.01);
}
function strike(at,frequency,seconds,level){
 const source=context.createBufferSource(), filter=context.createBiquadFilter(), envelope=context.createGain();
 source.buffer=paper;
 filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.8;
 envelope.gain.setValueAtTime(level,at);
 envelope.gain.exponentialRampToValueAtTime(level*.16,at+seconds*.60);
 envelope.gain.exponentialRampToValueAtTime(.0001,at+seconds);
 source.connect(filter).connect(envelope).connect(master);
 source.start(at);source.stop(at+seconds+.01);
}
// Short office-style chimes synthesize locally with the other effects.
function chime(at,frequencies,{step=.1,length=.17,level=.17,type='triangle'}={}){
 frequencies.forEach((frequency,index)=>
  note(at+index*step,frequency,frequency*.997,length,level,type));
}
export function playSound(cue,delay=0){
 if(!enabled||!volume||document.hidden||context?.state!=='running')return false;
 const at=context.currentTime+.012+delay;
 switch(cue){
  case 'tap':
   note(at,490,320,.16,.11,'sine');
   break;
  case 'select':
   chime(at,[520,650],{step:.06,length:.15,level:.10,type:'sine'});
   break;
  case 'open':
  case 'close':
   chime(at,cue==='open'?[430,610]:[610,430],{step:.08,length:.15,level:.10,type:'sine'});
   break;
  case 'bid-confirm':
   strike(at,1400,.15,.24);
   chime(at+.025,[523,698,932],{step:.105,length:.26,level:.21});
   break;
  case 'confirm':
   strike(at,1260,.12,.21);
   chime(at+.025,[440,587],{step:.085,length:.21,level:.15});
   break;
  case 'chat-send':
   chime(at,[740,1110],{step:.08,length:.19,level:.14,type:'sine'});
   break;
  case 'blocked':
   chime(at,[310,235],{step:.11,length:.19,level:.15,type:'sine'});
   break;
  case 'reconnect':
   chime(at,[400,600,800],{step:.11,length:.22,level:.16});
   break;
  case 'card':
   strike(at,1700,.13,.34);
   note(at+.018,205,122,.12,.22,'triangle');
   break;
  case 'round':
   strike(at,2400,.052,.22);
   chime(at+.035,[523,659,784,1046],{step:.11,length:.27,level:.21});
   break;
  case 'round-end':
   chime(at,[784,659,523],{step:.14,length:.3,level:.22});
   note(at+.28,392,392,.32,.12,'sine');
   break;
  case 'trick':
  case 'win':
   chime(at,cue==='win'?[494,659,784]:[494,659],{step:.079,length:.15});
   break;
  case 'stress':
   note(at,128,78,.13,.27,'triangle');
   strike(at+.009,560,.096,.24);
   break;
  case 'retire':
   strike(at,880,.1,.33);
   note(at,155,69,.18,.27,'triangle');
   break;
  case 'end':
   chime(at,[392,294],{step:.12,length:.22});
   break;
  case 'join':
   strike(at,1120,.08,.22);
   chime(at+.03,[540,810],{step:.09,length:.19,level:.14});
   break;
  case 'leave':
   note(at,330,182,.29,.18,'triangle');
   strike(at+.08,770,.15,.25);
   break;
  case 'chat':
   chime(at,[988,1319],{step:.085,length:.18,level:.17,type:'sine'});
   break;
  case 'ready':
   chime(at,[659,784,1046],{step:.086,length:.21,level:.19});
   break;
  case 'bids':
   strike(at,1950,.05,.19);
   chime(at+.035,[622,831],{step:.085,length:.15,level:.15});
   break;
  case 'turn':
   chime(at,[740,988,1245],{step:.105,length:.24,level:.21,type:'sine'});
   note(at+.11,494,494,.20,.08,'triangle');
   break;
  default:return false;
 }
 return true;
}
export async function playInteractionSound(cue){
 if(!playSound(cue)&&enabled&&volume&&await prepareAudio())playSound(cue);
}
export function roomPlayerCount(state){
 return state.players?.filter(player=>!player.left).length??0;
}
export function soundForUpdate(previous,next){
 if(!previous||previous.code!==next.code||next.timedOut)return;
 const before=roomPlayerCount(previous),after=roomPlayerCount(next);
 const presenceShift=after-before+(next.spectators?.length??0)-(previous.spectators?.length??0);
 if(presenceShift)playSound(presenceShift>0?'join':'leave');
 const waiting=next.waiting??[], oldWaiting=previous.waiting??[];
 if(waiting.some(entry=>!oldWaiting.some(old=>old.seat===entry.seat)))playSound('blocked');
 else if(oldWaiting.some(entry=>!waiting.some(current=>current.seat===entry.seat)&&!next.players[entry.seat]?.left))playSound('reconnect');
 if(next.round>previous.round){playSound('round');return}
 const oldTricks=previous.history?.length??0, newTricks=next.history?.length??0;
 const cardPlayed=newTricks>oldTricks||(next.table?.length??0)>(previous.table?.length??0);
 if(cardPlayed)playSound('card');
 const ownBid=previous.phase==='bid'&&previous.myBid==null&&next.myBid!=null;
 if(ownBid)playSound('bid-confirm');
 if(next.phase==='play'&&previous.phase==='bid')playSound('bids',ownBid ? .43 : 0);
 const newSettlement=['score','end'].includes(next.phase)&&!['score','end'].includes(previous.phase)&&newTricks>oldTricks;
 if(newTricks>oldTricks)playSound('trick',.12);
 if(!newSettlement){
  if(next.phase==='end'&&previous.phase!=='end')playSound(next.winners.includes(next.me)?'win':'end',.17);
  return;
 }
 playSound(next.phase==='end'&&next.winners.includes(next.me)?'win':'round-end',2.75);
 const player=next.players[next.me],beforePlayer=previous.players[previous.me];
 if(player?.out&&!beforePlayer?.out)playSound('retire',2.63);
 else if(player?.stress>beforePlayer?.stress)playSound('stress',2.63);
}
