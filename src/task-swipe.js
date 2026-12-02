// Touch gestures share a target. Vertical movement scrolls unless a hold has already engaged.
(() => {
 let gesture;
 let suppressUntil=0;

 function finish(){
  if(!gesture)return;
  clearTimeout(gesture.timer);
  gesture.row.classList.remove('task-swiping','task-held');
  gesture.target?.classList.remove('notes-drop-before','notes-drop-after');
  gesture.row.style.removeProperty('--task-swipe-x');
  gesture=undefined;
 }

 document.addEventListener('touchstart',event=>{
  if(event.touches.length!==1){finish();return}
  suppressUntil=0;
  const title=event.target.closest('.task-title');
  const row=title?.closest('.notes-row');
  if(!row||notesDraft?.text.trim()||quickDraft?.text.trim())return;
  const touch=event.changedTouches[0];
  const tracked={row,x:touch.clientX,y:touch.clientY,id:touch.identifier,mode:'pending'};
  gesture=tracked;
  tracked.timer=setTimeout(()=>{
   if(gesture!==tracked||!row.isConnected)return;
   tracked.mode='reorder';
   suppressUntil=Infinity;
   row.classList.add('task-held');
  },380);
 },{passive:true});

 document.addEventListener('touchmove',event=>{
  if(!gesture)return;
  const touch=[...event.changedTouches].find(item=>item.identifier===gesture.id);
  if(!touch)return;
  const {row,x,y}=gesture;
  if(!row.isConnected){finish();return}
  const dx=x-touch.clientX;
  const dy=Math.abs(y-touch.clientY);
  if(gesture.mode==='pending'){
   if(Math.max(Math.abs(dx),dy)<12)return;
   clearTimeout(gesture.timer);
   if(dx<12||dx<dy*1.35){finish();return}
   gesture.mode='sublist';
   row.classList.add('task-swiping');
  }
  if(event.cancelable)event.preventDefault();
  if(gesture.mode==='sublist'){
   row.style.setProperty('--task-swipe-x',-Math.min(150,Math.max(0,dx))+'px');
   return;
  }
  gesture.target?.classList.remove('notes-drop-before','notes-drop-after');
  const target=document.elementFromPoint(row.getBoundingClientRect().left+20,touch.clientY)?.closest('.notes-row');
  gesture.target=target!==row&&target?.parentElement===row.parentElement?target:null;
  if(gesture.target){
   const rect=target.getBoundingClientRect();
   gesture.after=touch.clientY>rect.top+rect.height/2;
   target.classList.add(gesture.after?'notes-drop-after':'notes-drop-before');
  }
  if(touch.clientY<75)window.scrollBy(0,-12);
  if(touch.clientY>innerHeight-100)window.scrollBy(0,12);
 },{passive:false});

 document.addEventListener('touchend',event=>{
  if(!gesture)return;
  const touch=[...event.changedTouches].find(item=>item.identifier===gesture.id);
  if(!touch)return;
  const {row,mode,x,target,after}=gesture;
  finish();
  if(mode==='pending'||!row.isConnected)return;
  if(event.cancelable)event.preventDefault();
  suppressUntil=performance.now()+500;
  if(mode==='sublist'&&x-touch.clientX>=72)openTaskMenu(row.dataset.taskId,true,row.parentElement.dataset.scope);
  if(mode==='reorder'&&target?.isConnected)notesMove(row.dataset.taskId,target.dataset.taskId,after);
 },{passive:false});

 document.addEventListener('touchcancel',()=>{finish();suppressUntil=0},{passive:true});
 document.addEventListener('contextmenu',event=>{
  if(gesture&&event.target.closest('.task-title'))event.preventDefault();
 });
 document.addEventListener('click',event=>{
  if(event.detail===0||performance.now()>suppressUntil||!event.target.closest('.task-title'))return;
  event.preventDefault();
  event.stopImmediatePropagation();
 },true);
})();
