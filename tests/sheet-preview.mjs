// Single-user loopback fixture. No Supabase, persistence or multiplayer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dispatch} from '../supabase/functions/game/service.mjs';
import {act,view} from '../supabase/functions/game/rules.mjs';
const docs=fileURLToPath(new URL('../docs/',import.meta.url));
let s,code,version=0;
async function api(a){
 if(a.type==='create'){
  await dispatch({create:async(c,state)=>{code=c;s=state;return true}},'P0',a);
  ['구름PM','토리PM','두부PM','후추PM','보리PM'].forEach((name,i)=>act(s,'P'+(i+1),{type:'join',name}));
  version++;
 }else if(a.type==='start'){
  act(s,'P0',a);
  Object.assign(s,{round:5,phase:'bid',event:23,turn:0,trick:1,history:[],table:[],order:[0,1,2,3,4,5],winners:[]});
  for(const p of s.players)Object.assign(p,{stress:[3,1,5,2,4,2][p.seat],hand:[p.seat+1,13+p.seat,21+p.seat,32+p.seat,43+p.seat],bid:null});
  for(const p of s.players.slice(1))act(s,p.uid,{type:'bid',value:p.seat%2});
  version++;
 }else if(a.type==='bid'){
  act(s,'P0',a);
  s.turn=3;
  for(const p of s.players.slice(3))act(s,p.uid,{type:'play',value:p.hand[0]});
  version++;
 }else if(!s||!['read','pulse','play'].includes(a.type))return {rooms:[],notes:[],messages:[],version:0,image:''};
 return {code,version,serverNow:Date.now(),...view(s,'P0',false),chat:[],waiting:[],spectators:[]};
}
http.createServer(async(req,res)=>{
 try{
 const host='127.0.0.1:8736';
 if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host){res.writeHead(403);return res.end()}
 res.setHeader('Content-Security-Policy',"default-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'");
 res.setHeader('Cache-Control','no-store');
 const p=new URL(req.url,'http://'+host).pathname;
 if(p==='/appearance.js' && new URL(req.headers.referer||'http://'+host).searchParams.has('sheet')){
  res.setHeader('Content-Type','text/javascript');
  return res.end("try { localStorage.setItem('resignation-king-skin','sheet'); history.replaceState(null,'','/'); } catch {}\n"+fs.readFileSync(path.join(docs,'appearance.js'),'utf8'));
 }
 if(p==='/api/game'||p==='/api/session'){
  let body='';for await(const chunk of req)body+=chunk;
  return res.end(JSON.stringify(p.endsWith('session')?{token:'local'}:await api(JSON.parse(body))));
 }
 const f=path.resolve(docs,p==='/'?'index.html':'.'+decodeURIComponent(p));
 if(!f.startsWith(docs)||!fs.statSync(f,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml',mp3:'audio/mpeg',wav:'audio/wav',webp:'image/webp'})[path.extname(f).slice(1)]||'application/octet-stream');
 if(p==='/config.js')return res.end("export const url='',publishableKey=''");
 if(p==='/')return res.end(fs.readFileSync(f,'utf8').replace(/^---[\s\S]*?---/,'').replaceAll('{{ site.github.build_revision }}','sheet'));
 fs.createReadStream(f).pipe(res);
 }catch(e){console.error(e.message);res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
}).listen(8736,'127.0.0.1');
