import {avatarEyes} from './avatar-eyes.js';
export const avatarOptions={
 gender:['여성','남성'],
 hair:['가르마','단발','웨이브','묶은 머리','짧은 머리'],
 face:['둥근형','타원형','각진형','턱이 좁은형'],
 glasses:['끔','켬'],
 hairColor:['검정','짙은 갈색','밤색','회갈색'],
 outfit:['카디건','셔츠','후드','재킷']
};
export const defaultAvatar={gender:0,hair:1,face:0,glasses:0,hairColor:0,outfit:0};
export function validAvatar(value){
 return value && Object.entries(avatarOptions).every(([key,choices])=>
  Number.isInteger(value[key]) && value[key]>=0 && value[key]<choices.length);
}
const art=new Map();
const appearances=new Map();
const hairTint=[[0,0,0],[16,6,2],[35,10,0],[19,18,17]];
const size=192;
// The inset crop centers the eyes without sampling adjacent portrait tiles.
const frameSize=176;
const eyeHeight=83;
const frameScale=size/frameSize;
function getArt(key){
 if(!art.has(key)){
  const image=new Image();
  image.src='./portrait-parts/'+key+'.webp';
  art.set(key,image.decode().then(()=>image).catch(error=>{art.delete(key);throw error}));
 }
 return art.get(key);
}
function fade(value,range){return Math.max(0,Math.min(1,value/range))}
// Lower hair sits beside the face. Map its outline separately from the crown.
const longHairBands={
 0:[[.34,.13,.39,.61,.87],[.58,.105,.33,.67,.895],[.76,.105,.35,.65,.895],[.88,.105,.34,.665,.895],[.96,.155,.28,.72,.85],[.985,.22,.24,.76,.78]],
 2:[[.34,.115,.38,.62,.885],[.58,.075,.34,.66,.925],[.76,.065,.34,.66,.935],[.88,.04,.33,.67,.96],[.95,.065,.30,.70,.935],[.98,.17,.24,.77,.83]]
};
const sideHairEnd=[[.91,.83,.96,.77,.65],[.66,.80,.67,.68,.61]];
function sideHairWeight(x,y,gender,hair){
 const bands=gender===0?longHairBands[hair]:undefined;
 if(!bands||y<bands[0][0]){
  const edge=Math.min(x,1-x);
  return Math.min(fade(edge-.10,.05),fade(.355-edge,.035),fade(sideHairEnd[gender][hair]-y,.055));
 }
 const lower=bands.findIndex(band=>y<=band[0]);
 if(lower<1)return 0;
 const above=bands[lower-1], below=bands[lower];
 const step=(y-above[0])/(below[0]-above[0]);
 const edge=i=>above[i]+(below[i]-above[i])*step;
 return Math.max(Math.min(fade(x-edge(1),.025),fade(edge(2)-x,.022)),
  Math.min(fade(x-edge(3),.022),fade(edge(4)-x,.025)));
}
function tintHair(ctx,{hairColor,gender,hair}){
 if(!hairColor)return;
 const pixels=ctx.getImageData(0,0,size,size);
 const data=pixels.data;
 const tint=hairTint[hairColor];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const offset=(y*size+x)*4;
  const r=data[offset],g=data[offset+1],b=data[offset+2];
  const px=x/size,py=y/size;
  if(r>=134||g>=116||b>=107)continue;
  const crown=Math.min(fade(.385-py,.035),fade(px-.11,.04),fade(.89-px,.04));
  const shape=Math.max(crown,sideHairWeight(px,py,gender,hair));
  if(!shape)continue;
  // Collar and shoulder fabric is warmer and usually lighter than the hair tips.
  const lower=fade(py-.77,.13);
  const pigment=fade(134-r-22*lower,32);
  const weight=Math.min(shape,pigment,fade(116-g-12*lower,27));
  for(let c=0;c<3;c++)data[offset+c]+=tint[c]*weight;
 }
 ctx.putImageData(pixels,0,0);
}
function drawGlasses(ctx,image,positions){
 const [left,right,bridge]=positions;
 const dx=right[0]-left[0],dy=right[1]-left[1];
 const width=Math.hypot(dx,dy)/.51;
 const frameHeight=image.height/image.width*width;
 ctx.save();
 ctx.translate(bridge[0],(left[1]+right[1])/2);
 ctx.rotate(Math.atan2(dy,dx));
 ctx.drawImage(image,-width/2,-frameHeight*.43,width,frameHeight);
 ctx.restore();
}
function drawPortrait(settings){
 const key=Object.keys(avatarOptions).map(option=>settings[option]).join('-');
 if(!appearances.has(key)){
  const base=[settings.gender,settings.hair,settings.face].join('-');
  const portraitKey=settings.outfit?base+'-'+settings.outfit:base;
  const image=getArt(portraitKey);
  const frames=settings.glasses?getArt('glasses-round'):null;
  const drawing=Promise.all([image,frames]).then(([portrait,glasses])=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   const landmarks=avatarEyes[portraitKey];
   const [leftEye,rightEye]=landmarks;
   const left=Math.max(0,Math.min(portrait.width-frameSize,(leftEye[0]+rightEye[0]-frameSize)/2));
   const top=Math.max(0,Math.min(portrait.height-frameSize,(leftEye[1]+rightEye[1])/2-eyeHeight));
   ctx.drawImage(portrait,left,top,frameSize,frameSize,0,0,size,size);
   tintHair(ctx,settings);
   if(glasses){
    ctx.save();
    ctx.scale(frameScale,frameScale);
    ctx.translate(-left,-top);
    drawGlasses(ctx,glasses,landmarks);
    ctx.restore();
   }
   return canvas;
  }).catch(error=>{appearances.delete(key);throw error});
  appearances.set(key,drawing);
  if(appearances.size>64)appearances.delete(appearances.keys().next().value);
 }
 return appearances.get(key);
}
export function customPortrait(settings){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=size;
 canvas.className='custom-portrait';
 canvas.setAttribute('aria-hidden','true');
 drawPortrait(settings).then(portrait=>{
  canvas.getContext('2d').drawImage(portrait,0,0);
  canvas.dataset.ready='true';
 }).catch(()=>{
  const image=new Image();
  image.alt='';image.src='./pm-avatars/'+(settings.gender===0?0:4)+'.webp';
  canvas.replaceWith(image);
 });
 return canvas;
}
