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
// Eye centers in the cropped portrait grid, grouped by hair row and face column.
const eyeHeights=[[80,78,76,85,81],[85,84,84,85,82]];
const eyeColumns=[
 [[82,120],[88,124],[86,122],[83,120]],
 [[76,118],[78,119],[77,120],[77,118]]
];
function getArt(key){
 if(!art.has(key)){
  const image=new Image();
  image.src='./portrait-parts/'+key+'.webp';
  art.set(key,image.decode().then(()=>image).catch(error=>{art.delete(key);throw error}));
 }
 return art.get(key);
}
function fade(value,range){return Math.max(0,Math.min(1,value/range))}
function tintHair(ctx,hairColor){
 if(!hairColor)return;
 const pixels=ctx.getImageData(0,0,size,size);
 const data=pixels.data;
 const tint=hairTint[hairColor];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const offset=(y*size+x)*4;
  const r=data[offset],g=data[offset+1],b=data[offset+2];
  const px=x/size,py=y/size;
  const hairRegion=py<.38||(py<.73&&(px<.34||px>.66));
  if(!hairRegion || px<=.18 || px>=.83 || r>=134 || g>=116 || b>=107)continue;
  const weight=Math.min(fade(134-r,32),fade(116-g,27));
  for(let c=0;c<3;c++)data[offset+c]+=tint[c]*weight;
 }
 ctx.putImageData(pixels,0,0);
}
// Find the pupil near the portrait grid's expected eye location.
function eyeCenter(ctx,x,y){
 const radius=6,span=2*radius+1;
 const pixels=ctx.getImageData(x-radius,y-radius,span,span).data;
 let total=0,dx=0,dy=0;
 for(let row=0;row<span;row++)for(let col=0;col<span;col++){
  const offset=(row*span+col)*4;
  const dark=Math.max(0,115-pixels[offset]);
  const weight=dark*dark*Math.exp(-((col-radius)**2+(row-radius)**2)/22);
  total+=weight;
  dx+=(col-radius)*weight;
  dy+=(row-radius)*weight;
 }
 return total?[x+dx/total,y+dy/total]:[x,y];
}
function drawGlasses(ctx,image,settings){
 const height=eyeHeights[settings.gender][settings.hair];
 const [left,right]=eyeColumns[settings.gender][settings.face].map(x=>eyeCenter(ctx,x,height));
 const width=(right[0]-left[0])/.51;
 const frameHeight=image.height/image.width*width;
 ctx.save();
 ctx.translate((left[0]+right[0])/2,(left[1]+right[1])/2);
 ctx.rotate(Math.atan2(right[1]-left[1],right[0]-left[0]));
 ctx.drawImage(image,-width/2,-frameHeight*.46,width,frameHeight);
 ctx.restore();
}
function drawPortrait(settings){
 const key=Object.keys(avatarOptions).map(option=>settings[option]).join('-');
 if(!appearances.has(key)){
  const base=[settings.gender,settings.hair,settings.face].join('-');
  const image=getArt(settings.outfit?base+'-'+settings.outfit:base);
  const frames=settings.glasses?getArt('glasses-round'):null;
  const drawing=Promise.all([image,frames]).then(([portrait,glasses])=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(portrait,0,0,size,size);
   tintHair(ctx,settings.hairColor);
   if(glasses)drawGlasses(ctx,glasses,settings);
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
