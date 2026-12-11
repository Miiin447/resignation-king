self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
  const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  const game=windows.find(client=>client.url.startsWith(self.registration.scope));
  if(game)await game.focus();
 })());
});
