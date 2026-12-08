export const avatarOptions={
 gender:['여성','남성'],
 hair:['가르마','단발','웨이브','묶은 머리','짧은 머리'],
 face:['둥근형','타원형','각진형','턱이 좁은형'],
 glasses:['끔','켬'],
 hairColor:['검정','짙은 갈색','밤색','회갈색'],
 skin:['밝은 베이지','따뜻한 베이지','구릿빛','짙은 갈색'],
 outfit:['올리브','네이비','차콜','브라운']
};
export const defaultAvatar={gender:0,hair:1,face:0,glasses:0,hairColor:0,skin:1,outfit:0};
export function validAvatar(value){
 return value && Object.entries(avatarOptions).every(([key,choices])=>
  Number.isInteger(value[key]) && value[key]>=0 && value[key]<choices.length);
}
const art=new Map();
const appearances=new Map();
const hairTint=[[0,0,0],[16,6,2],[35,10,0],[19,18,17]];
const skinTint=[[13,9,6],[0,0,0],[-18,-29,-32],[-37,-52,-57]];
const outfitTint=[[0,0,0],[-15,-8,21],[-14,-17,-10],[24,-11,-15]];
const size=192;
// Eye centers in the cropped portrait grid, grouped by hair row and face column.
const eyeHeights=[[80,78,76,85,81],[85,84,84,85,82]];
const eyeColumns=[
 [[82,120],[88,124],[86,122],[83,120]],
 [[76,118],[78,119],[77,120],[77,118]]
];
function getArt(gender,hair,face){
 const key=gender+'-'+hair+'-'+face;
 if(!art.has(key)){
  const image=new Image();
  image.src='./portrait-parts/'+key+'.webp';
  art.set(key,image.decode().then(()=>image).catch(error=>{art.delete(key);throw error}));
 }
 return art.get(key);
}
function fade(value,range){return Math.max(0,Math.min(1,value/range))}
function tintPortrait(ctx,settings){
 if(!settings.hairColor&&settings.skin===1&&!settings.outfit)return;
 const pixels=ctx.getImageData(0,0,size,size);
 const data=pixels.data;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const offset=(y*size+x)*4;
  const r=data[offset],g=data[offset+1],b=data[offset+2];
  const px=x/size,py=y/size;
  const hairRegion=py<.38||(py<.73&&(px<.34||px>.66));
  let tint, weight;
  if(hairRegion && px>.18 && px<.83 && r<134 && g<116 && b<107){
   tint=hairTint[settings.hairColor];
   weight=Math.min(fade(134-r,32),fade(116-g,27));
  }else if(py>.27&&py<.88&&px>.23&&px<.77&&r>102&&r-g>11&&g-b>5){
   tint=skinTint[settings.skin];
   weight=Math.min(fade(px-.23,.11),fade(.77-px,.11),fade(.88-py,.15),
    fade(py-.27,.1),fade(r-102,28),fade(r-g-11,16),fade(g-b-5,12));
  }else if(py>.73&&(px<.4||px>.6)&&g>b+1&&g>=r-19){
   tint=outfitTint[settings.outfit];
   weight=Math.min(fade(py-.73,.12),fade(Math.abs(px-.5)-.1,.1),
    fade(g-b-1,12),fade(g-r+19,17));
  }
  if(tint)for(let c=0;c<3;c++)data[offset+c]+=tint[c]*weight;
 }
 ctx.putImageData(pixels,0,0);
}
function drawGlasses(ctx,points){
 const [left,right]=points;
 ctx.strokeStyle='#493934';ctx.lineWidth=2.4;ctx.lineCap='round';
 for(const [x,y] of points){
  ctx.beginPath();ctx.ellipse(x,y+1,13,10,-.03,0,Math.PI*2);ctx.stroke();
 }
 ctx.beginPath();ctx.moveTo(left[0]+13,left[1]);ctx.quadraticCurveTo((left[0]+right[0])/2,left[1]-4,right[0]-13,right[1]);
 ctx.moveTo(left[0]-13,left[1]-1);ctx.lineTo(left[0]-19,left[1]-4);
 ctx.moveTo(right[0]+13,right[1]-1);ctx.lineTo(right[0]+19,right[1]-4);ctx.stroke();
}
function drawPortrait(settings){
 const key=Object.keys(avatarOptions).map(option=>settings[option]).join('-');
 if(!appearances.has(key)){
  const drawing=getArt(settings.gender,settings.hair,settings.face).then(image=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.drawImage(image,0,0,size,size);
   tintPortrait(ctx,settings);
   if(settings.glasses){
    const height=eyeHeights[settings.gender][settings.hair];
    drawGlasses(ctx,eyeColumns[settings.gender][settings.face].map(x=>[x,height]));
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
