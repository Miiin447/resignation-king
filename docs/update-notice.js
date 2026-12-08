const versionPattern=/^[a-f0-9]{40}$/;
const current=document.querySelector('meta[name="game-version"]')?.content;
const notice=document.getElementById('update-notice');
const message=document.getElementById('update-message');
let latest, dismissed, lastCheck=0, checking=false;

async function checkForUpdate(){
 if(document.hidden||checking||Date.now()-lastCheck<5000)return;
 lastCheck=Date.now();
 checking=true;
 try{
  const url=new URL('./build-version.json',import.meta.url);
  url.searchParams.set('check',String(lastCheck));
  const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(8000)});
  if(!response.ok)return;
  const {version}=await response.json();
  if(typeof version!=='string'||!versionPattern.test(version)||version===current||version===dismissed||version===latest)return;
  latest=version;
  notice.hidden=false;
  message.textContent='새 버전이 나왔어요. 한 번 새로고침해 주세요.';
 }catch{
  // Retry during the next check; a failed version request does not affect play.
 }finally{checking=false}
}

if(versionPattern.test(current??'')){
 document.getElementById('update-later').onclick=()=>{
  dismissed=latest;
  notice.hidden=true;
 };
 document.getElementById('update-reload').onclick=()=>{
  const url=new URL(location.href);
  url.searchParams.set('build',latest);
  location.replace(url);
 };
 document.addEventListener('visibilitychange',checkForUpdate);
 window.addEventListener('focus',checkForUpdate);
 setInterval(checkForUpdate,60_000);
 checkForUpdate();
}
