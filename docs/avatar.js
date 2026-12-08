export const avatarOptions={
 gender:['여성','남성','중성'],
 hair:['가르마','단발','웨이브','묶은 머리','짧은 머리'],
 face:['둥근형','타원형','각진형','턱이 좁은형'],
 glasses:['끔','켬'],
 hairColor:['검정','짙은 갈색','밤색','회갈색'],
 skin:['밝은 베이지','따뜻한 베이지','구릿빛','짙은 갈색'],
 outfit:['카디건','셔츠','후드','재킷']
};
export const defaultAvatar={gender:0,hair:1,face:0,glasses:0,hairColor:0,skin:1,outfit:0};
export function validAvatar(value){
 return value && Object.entries(avatarOptions).every(([key,choices])=>
  Number.isInteger(value[key]) && value[key]>=0 && value[key]<choices.length);
}
export function customPortrait(settings){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=160;
 canvas.className='custom-portrait';
 canvas.setAttribute('aria-hidden','true');
 const ctx=canvas.getContext('2d');
 const skin=['#f3d0b4','#e6b18d','#c98b68','#9f634c'][settings.skin];
 const shadow=['#d69b7c','#c48668','#a5664d','#7e4b3c'][settings.skin];
 const hair=['#24242a','#40302e','#683e34','#66605c'][settings.hairColor];
 const jacket=['#707f57','#647a94','#646277','#8b6454'][settings.outfit];
 const paper=['#e2c4b6','#d6dfd1','#d8d4e6'][settings.gender];
 const ink='#433132';
 function path(d,fill,stroke=ink,width=1.5){
  const shape=new Path2D(d);
  if(fill){ctx.fillStyle=fill;ctx.fill(shape)}
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke(shape)}
 }
 function oval(x,y,rx,ry,fill,stroke=null){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.4;ctx.stroke()}
 }
 const bg=ctx.createLinearGradient(0,0,160,160);
 bg.addColorStop(0,'#f7eddd');bg.addColorStop(1,paper);
 ctx.fillStyle=bg;ctx.fillRect(0,0,160,160);
 path('M14 160 Q17 136 37 126 L66 115 H94 L122 126 Q145 135 149 160 Z',jacket);
 path('M67 101 L65 124 Q80 140 95 124 L93 101 Z',skin);
 path('M65 120 Q80 141 95 120 L100 160 H60 Z','#eee2d1');
 const clothes=[
  'M63 121 L53 160 M97 121 L106 160 M62 148 L62 151',
  'M64 120 L57 131 L69 145 L80 134 L91 145 L103 131 L96 120',
  'M64 118 Q46 119 48 134 Q51 143 67 143 M96 118 Q114 119 112 134 Q109 143 93 143 M67 143 L66 156 M93 143 L94 156',
  'M63 120 L48 131 L54 138 L48 145 L61 160 M97 120 L112 131 L106 138 L112 145 L99 160'
 ];
 path(clothes[settings.outfit],null,'#423f3c');
 const hairBack=[
  'M45 66 Q37 29 63 22 Q87 10 112 29 Q124 46 116 72 Z',
  'M40 63 Q36 29 59 20 Q89 12 112 30 Q125 44 122 83 L128 113 Q111 124 98 114 H62 Q45 124 30 113 Z',
  'M35 64 Q25 49 43 36 Q44 21 63 20 Q76 8 94 20 Q116 21 122 42 Q135 50 126 70 Q137 85 125 100 Q135 120 113 124 H47 Q25 117 36 102 Q24 91 34 78 Z',
  'M106 44 Q126 40 134 61 Q140 80 133 116 Q118 125 114 97 Z M44 71 Q35 31 61 22 Q85 10 110 30 Q123 47 115 71 Z',
  'M44 73 Q40 49 47 34 Q59 18 81 22 Q108 24 116 39 Q121 48 116 73 Z'
 ];
 path(hairBack[settings.hair],hair);
 oval(45,80,7,10,skin,ink);oval(115,80,7,10,skin,ink);
 const face=[
  'M46 61 Q50 40 80 40 Q110 40 114 61 L115 80 Q114 110 80 121 Q46 110 45 80 Z',
  'M47 58 Q51 38 80 38 Q109 38 113 58 L112 83 Q108 115 80 122 Q52 115 48 83 Z',
  'M45 58 Q50 39 80 39 Q110 39 115 58 L114 98 Q107 111 95 118 H65 Q51 111 46 98 Z',
  'M44 58 Q53 38 80 38 Q107 38 116 58 L113 84 Q105 110 87 119 Q80 123 73 119 Q55 110 47 84 Z'
 ];
 path(face[settings.face],skin);
 path('M48 91 Q57 112 80 118 Q100 113 110 95 Q102 113 84 120 Q73 124 57 111 Z',shadow,null);
 const bangs=[
  'M44 74 Q38 49 52 33 Q67 17 89 24 Q117 24 118 62 L113 72 Q102 64 94 42 Q76 59 54 58 L48 75 Z',
  'M41 75 Q35 51 48 34 Q65 15 86 21 Q113 20 119 54 L121 76 L113 76 Q109 60 103 49 Q86 56 75 40 Q64 56 50 57 L48 75 Z',
  'M38 68 Q35 47 50 33 Q46 24 67 24 Q80 14 91 25 Q108 20 114 37 Q126 43 122 66 L114 77 Q107 70 106 57 Q94 54 85 42 Q72 57 52 58 L46 74 Z',
  'M43 74 Q35 49 53 32 Q72 15 94 23 Q116 30 117 56 L115 73 Q99 63 93 40 Q76 58 51 59 L47 75 Z',
  'M45 71 Q39 52 47 38 Q64 21 85 26 L99 23 Q121 36 117 55 L113 71 L109 49 Q98 47 93 40 Q72 52 51 52 L49 71 Z'
 ];
 path(bangs[settings.hair],hair);
 path('M53 43 Q67 29 89 29 M55 47 Q68 34 81 34',null,'#9f847359',1.4);
 const brow=settings.gender===1?'M54 69 L69 67 M91 67 L106 69':'M54 69 Q61 65 69 67 M91 67 Q98 65 106 69';
 path(brow,null,ink,settings.gender===1?2.6:1.8);
 if(settings.gender===0)path('M55 77 L52 74 M105 77 L108 74',null,ink,1.35);
 oval(62,78,7,3.8,'#fff4e7',ink);oval(98,78,7,3.8,'#fff4e7',ink);
 oval(63,78,2.8,3.5,'#372c2c');oval(97,78,2.8,3.5,'#372c2c');
 path('M80 81 L77 92 Q80 95 84 92',null,shadow,1.7);
 path(settings.gender===1?'M71 102 Q80 105 89 101':'M71 101 Q80 107 89 101',null,'#885450',1.8);
 if(settings.glasses){
  oval(62,79,12,9,'#fff6e719',ink);oval(98,79,12,9,'#fff6e719',ink);
  path('M74 78 Q80 74 86 78 M45 76 L50 77 M110 77 L115 76',null,ink,2.2);
 }
 return canvas;
}
