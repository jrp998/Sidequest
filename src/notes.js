// Direct task capture and ordering. Drafts are kept outside rendered DOM.
let notesDraft=null;
const orderControl=()=>`<label class="notes-order">Sort <select aria-label="Task order" onchange="data.settings.taskOrder=this.value;save()"><option value="added" ${data.settings.taskOrder!=='manual'?'selected':''}>Order added</option><option value="manual" ${data.settings.taskOrder==='manual'?'selected':''}>My order</option></select></label>`;
function notesSlot(anchor,after,category,scope='all'){return `<div class="notes-slot" data-anchor="${esc(anchor)}" data-after="${after}" data-category="${esc(category)}" data-scope="${scope}"><button class="notes-insert" aria-label="${anchor?'Insert task '+(after?'after':'before')+' '+esc(data.tasks.find(t=>t.id===anchor)?.title):'Add task'}" type="button" onclick="notesBegin(this.parentElement)">${anchor?'':'Add task'}</button></div>`}
function notesRows(items,category='Inbox',scope='all'){
 return `<div class="notes-list" data-category="${esc(category)}" data-scope="${scope}">${items.map(t=>notesSlot(t.id,false,category==='*'?t.category:category,scope)+`<div class="item notes-row" data-task-id="${t.id}"><input type="checkbox" ${t.done?'checked':''} aria-label="Complete ${esc(t.title)}" onchange="toggleTask('${t.id}')"><span class="name ${t.done?'done':''}" ><button class="task-title" aria-keyshortcuts="Shift+Enter Alt+ArrowUp Alt+ArrowDown Delete" onclick="inlineTitle(this,'${t.id}')" onkeydown="notesTaskKey(event)">${esc(t.title)}</button>${notesDetails(t,category,scope)}</span>${t.priority==='high'?'<span class="dot high" role="img" aria-label="High priority" title="High priority"></span>':''}${scope!=='today'?`<button class="mini-pin ${inToday(t)?'pinned':''}" aria-label="${inToday(t)?'Remove from':'Add to'} Today" onclick="pin('${t.id}')">${inToday(t)?'✓ Today':'+ Today'}</button>`:''}</div>`).join('')}${notesSlot(items.at(-1)?.id||'',true,category==='*'?'Inbox':category,scope)}</div>`;
}
backlogItems=()=>{let a=orderedTasks(data.tasks.filter(t=>!t.done),data.settings.taskOrder);if(backlogFilter==='not-today')a=a.filter(t=>!t.today);if(backlogFilter==='high')a=a.filter(t=>t.priority==='high');if(backlogSearch.trim())a=a.filter(t=>(t.title+' '+t.category).toLowerCase().includes(backlogSearch.toLowerCase()));return a};
renderBacklog=()=>{const el=document.getElementById('backlogItems');if(el)el.innerHTML=notesRows(backlogItems(),'*');const count=document.getElementById('backlogCount');if(count)count.textContent=backlogItems().length+' showing';notesRestore()};
taskGroupsHtml=()=>{const groups=[...new Set([...cats,...data.tasks.map(t=>t.category||'Inbox')])],q=taskSearch.trim().toLowerCase();let visible=0;const html=groups.map(c=>{const all=orderedTasks(data.tasks.filter(t=>(t.category||'Inbox')===c),data.settings.taskOrder),shown=all.filter(t=>(showTaskDone||!t.done)&&(!q||(t.title+' '+c+' '+(t.notes||'')).toLowerCase().includes(q)));if(!shown.length)return '';visible+=shown.length;return `<section class="task-group" aria-label="${esc(c)}"><div class="task-group-heading"><div><h3>${esc(c)}</h3><span class="sub muted">${all.filter(t=>!t.done).length} open</span></div><button class="group-add" aria-label="Add task to ${esc(c)}" onclick="notesBegin(this.closest('section').querySelector('.notes-slot:last-child'))">+ Add</button></div>${notesRows(shown,c)}</section>`}).join('');return visible?html:notesRows([],'Inbox')};
const notesRender=render;
render=()=>{notesRender();const caption=document.querySelector('.backlog-caption');if(caption)caption.firstElementChild.innerHTML=orderControl();const tools=document.querySelector('.task-tools');if(tools)tools.insertAdjacentHTML('beforeend',orderControl());if(tab==='today')renderBacklog();else notesRestore();const host=document.querySelector('.backlog-tools,.task-tools');if(host)host.insertAdjacentHTML('afterend','<p class="notes-hint">Tap between tasks to add. Hold to move. Swipe right for details or left to remove.</p>')};
function notesBegin(slot){if(!slot)return;if(typeof inlineDraft!=='undefined'&&inlineDraft){showToast('Save or cancel the title you’re editing first.');return}if(notesDraft?.text.trim()){showToast('Save or cancel the task you’re typing first.');document.querySelector('.notes-editor input')?.focus();return}document.querySelector('.notes-editor')?.remove();notesDraft={anchor:slot.dataset.anchor,after:slot.dataset.after==='true',category:slot.dataset.category,text:'',view:tab,scope:slot.dataset.scope||'all'};notesRestore(true)}
function notesRestore(focus=false){if(!notesDraft||notesDraft.view!==tab)return;const d=notesDraft;let slot=[...document.querySelectorAll('.notes-slot')].find(s=>s.dataset.anchor===d.anchor&&s.dataset.after===String(d.after)&&s.dataset.category===d.category&&(s.dataset.scope||'all')===(d.scope||'all'));if(!slot&&d.after){slot=document.querySelector(`.notes-list[data-scope="${d.scope||'all'}"] [data-task-id="${d.anchor}"]`)?.nextElementSibling;if(slot?.classList.contains('notes-slot')){d.anchor=slot.dataset.anchor;d.after=slot.dataset.after==='true';d.category=slot.dataset.category}else slot=null}if(!slot)return;slot.querySelector('.notes-editor')?.remove();const form=document.createElement('form');form.className='notes-editor';form.innerHTML=`<input aria-label="New task" maxlength="1000" placeholder="Type a task…" value="${esc(d.text)}" autocomplete="off"><button type="submit" class="notes-save">Add</button><button type="button" aria-label="Cancel new task" class="notes-cancel">×</button>`;form.querySelector('input').oninput=e=>notesDraft.text=e.target.value;form.querySelector('input').onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();notesCancel()}};form.querySelector('[type=button]').onclick=notesCancel;form.onsubmit=e=>{e.preventDefault();const title=notesDraft.text.trim();if(!title)return;const task={id:id(),title,category:d.category||'Inbox',done:false,today:d.scope==='today',todaySelectedOn:d.scope==='today'?day():'',priority:tab==='today'&&backlogFilter==='high'?'high':'normal',notes:'',images:[],createdAt:Date.now()};data.tasks.push(task);placeTask(data,task.id,d.anchor,d.after);notesDraft={...d,anchor:task.id,after:true,text:''};backlogSearch='';taskSearch='';save();notesRestore(true);showToast('Task added')};slot.append(form);if(focus)form.querySelector('input').focus()}
function notesCancel(){notesDraft=null;document.querySelector('.notes-editor')?.remove()}
function notesMove(key,anchor,after){if(!placeTask(data,key,anchor,after))return;save();showToast('Order saved',()=>undoBoard())}
function notesTaskKey(event) {
 const row=event.target.closest('.notes-row');
 const key=row.dataset.taskId;
 if (event.key==='ContextMenu'||(event.shiftKey&&(event.key==='F10'||event.key==='Enter'))) {
  event.preventDefault();
  openTask(key);
 } else if (event.key==='Delete') {
  event.preventDefault();
  if (!event.repeat) removeTask(key);
 } else if (event.altKey&&['ArrowUp','ArrowDown'].includes(event.key)) {
  event.preventDefault();
  const rows=[...row.parentElement.querySelectorAll('.notes-row')];
  const after=event.key==='ArrowDown';
  const other=rows[rows.indexOf(row)+(after?1:-1)];
  if (!other) return;
  const listIndex=[...document.querySelectorAll('.notes-list')].indexOf(row.parentElement);
  notesMove(key,other.dataset.taskId,after);
  const moved=[...document.querySelectorAll('.notes-list')][listIndex];
  [...(moved?.querySelectorAll('.notes-row')||[])].find(item=>item.dataset.taskId===key)?.querySelector('.task-title').focus();
 }
}

// Let vertical touch movement scroll until a stationary hold activates reordering.
(()=>{
 const holdDelay=400, slop=9, swipeThreshold=70;
 let gesture=null, timer=0, frame=0, suppressClick=null;
 function clear() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  gesture?.row.classList.remove('notes-dragging','notes-swiping','notes-swipe-left','notes-swipe-right');
  gesture?.row.style.removeProperty('--swipe-offset');
  gesture?.target?.classList.remove('notes-drop-before','notes-drop-after');
  document.body.classList.remove('task-drag-active');
  gesture=null;
 }
 function updateTarget() {
  const {list,x,y,row}=gesture;
  const bounds=list.getBoundingClientRect();
  let hit=null, after=false;
  if (x>=bounds.left-20&&x<=bounds.right+20&&y>=bounds.top-12&&y<=bounds.bottom+12) {
   let distance=Infinity;
   for (const item of list.querySelectorAll('.notes-row')) {
    const rect=item.getBoundingClientRect();
    const gap=Math.max(rect.top-y,y-rect.bottom,0);
    if (gap>=distance) continue;
    hit=item;
    distance=gap;
    after=y>(rect.top+rect.bottom)/2;
   }
  }
  gesture.target?.classList.remove('notes-drop-before','notes-drop-after');
  gesture.target=hit===row?null:hit;
  gesture.after=after;
  gesture.target?.classList.add(after?'notes-drop-after':'notes-drop-before');
 }
 function autoscroll() {
  if (!gesture?.row.isConnected) {clear();return}
  const {y}=gesture;
  const offset=y<80?-9:y>innerHeight-80?9:0;
  if (offset) {window.scrollBy(0,offset);updateTarget()}
  frame=requestAnimationFrame(autoscroll);
 }
 function begin(event,point,id) {
  if (gesture||inlineDraft||notesDraft?.text.trim()||document.querySelector('#modal .overlay')) return;
  const row=event.target.closest('.notes-row');
  if (!row||event.target.closest('input,textarea,select,form,a,button:not(.task-title)')) return;
  const {clientX:x,clientY:y}=point;
  suppressClick=null;
  gesture={id,row,list:row.parentElement,x,y,startX:x,startY:y,mode:'pending',target:null};
  timer=setTimeout(()=>{
   if (!row.isConnected) {clear();return}
   gesture.mode='drag';
   row.classList.add('notes-dragging');
   document.body.classList.add('task-drag-active');
   autoscroll();
  },holdDelay);
 }
 function move(event,point,id) {
  if (gesture?.id!==id) return;
  if (!gesture.row.isConnected) {clear();return}
  const {row,startX,startY}=gesture;
  const dx=point.clientX-startX, dy=point.clientY-startY;
  gesture.x=point.clientX;
  gesture.y=point.clientY;
  if (gesture.mode==='pending') {
   if (Math.abs(dx)<slop&&Math.abs(dy)<slop) return;
   clearTimeout(timer);
   if (Math.abs(dx)<=Math.abs(dy)*1.2) {clear();return}
   gesture.mode='swipe';
   row.classList.add('notes-swiping');
  }
  if (event.cancelable) event.preventDefault();
  if (gesture.mode==='drag') {updateTarget();return}
  row.classList.toggle('notes-swipe-left',dx<0);
  row.classList.toggle('notes-swipe-right',dx>0);
  row.style.setProperty('--swipe-offset',Math.max(-92,Math.min(dx,92))+'px');
 }
 function finish(event,point,id) {
  if (gesture?.id!==id) return;
  const {row,mode,target,after,startX}=gesture;
  clear();
  if (mode==='pending'||!row.isConnected) return;
  if (event.cancelable) event.preventDefault();
  suppressClick=row;
  const key=row.dataset.taskId;
  const dx=point.clientX-startX;
  if (mode==='drag'&&target?.isConnected) notesMove(key,target.dataset.taskId,after);
  if (mode==='swipe'&&dx>=swipeThreshold) openTask(key);
  if (mode==='swipe'&&dx<=-swipeThreshold) removeTask(key);
 }
 function touch(event,handler) {
  for (const point of event.changedTouches) handler(event,point,'touch-'+point.identifier);
 }
 document.addEventListener('touchstart',event=>{
  if (event.touches.length!==1) {clear();return}
  touch(event,begin);
 },{passive:true});
 document.addEventListener('touchmove',event=>touch(event,move),{passive:false});
 document.addEventListener('touchend',event=>touch(event,finish),{passive:false});
 document.addEventListener('touchcancel',event=>touch(event,(_,__,id)=>{if (gesture?.id===id) clear()}));
 document.addEventListener('pointerdown',event=>{
  if (event.pointerType!=='touch'&&event.button===0) begin(event,event,event.pointerId);
 });
 document.addEventListener('pointermove',event=>move(event,event,event.pointerId),{passive:false});
 document.addEventListener('pointerup',event=>finish(event,event,event.pointerId));
 document.addEventListener('pointercancel',event=>{if (gesture?.id===event.pointerId) clear()});
 window.addEventListener('blur',clear);
 document.addEventListener('click',event=>{
  if (event.detail&&suppressClick?.contains(event.target)) {
   event.preventDefault();
   event.stopImmediatePropagation();
   suppressClick=null;
  }
 },true);
 document.addEventListener('contextmenu',event=>{
  const title=event.target.closest('.notes-row .task-title');
  if (!title) return;
  event.preventDefault();
  if (!gesture&&event.button===2) openTask(title.closest('.notes-row').dataset.taskId);
 });
})();
// Keep the handle as an accessible tap-to-close control; swiping works on the whole sheet.
(()=>{const show=showModal;showModal=html=>{show(html);const sheet=document.querySelector('#modal .sheet');if(!sheet||sheet.querySelector('.sheet-grip'))return;const handle=document.createElement('button');handle.className='sheet-grip';handle.type='button';handle.setAttribute('aria-label','Close panel – drag down or tap');handle.innerHTML='<span></span>';handle.onclick=()=>closeModal();sheet.prepend(handle);}})();
// Pull to dismiss anywhere in a panel, without stealing normal scroll or dedicated controls.
function installPanelDismiss(selector) {
 const threshold=80, slop=8;
 const protectedTarget='input,textarea,select,[contenteditable]:not([contenteditable="false"]),canvas,[draggable="true"],[role="slider"],.task-handle,.task-grip,.sketch-canvas,[data-no-panel-dismiss]';
 let gesture=null, ignoreClickUntil=0;
 const atTop=(target,panel)=>{
  for(let el=target;el;el=el.parentElement){
   if(el===panel||/auto|scroll|overlay/.test(getComputedStyle(el).overflowY)){
    if(el.scrollTop>2) return false;
   }
   if(el===panel)return true;
  }
  return false;
 };
 function reset(){
  if(gesture?.active){
   const {panel,transform,transition}=gesture;
   panel.style.transform=transform;
   panel.style.transition=transition;
  }
  gesture=null;
 }
 function begin(event,point,id){
  ignoreClickUntil=0;
  reset();
  const target=event.target.closest?.(selector)?event.target:null;
  if(!target||target.closest(protectedTarget))return;
  const panel=target.closest(selector);
  // The dedicated drag handle still works even if the panel was scrolled.
  const handle=!!target.closest('.sheet-grip,.modalhead');
  if(!handle&&!atTop(target,panel))return;
  gesture={panel,target,id,x:point.clientX,y:point.clientY,active:false,handle,dy:0,transform:panel.style.transform,transition:panel.style.transition};
 }
 function move(event,point,id){
  const g=gesture;
  if(!g||g.id!==id)return;
  if(!g.panel.isConnected||g.target.closest('.task-held,.notes-dragging')||document.body.classList.contains('task-drag-active')){reset();return}
  const dx=point.clientX-g.x,dy=point.clientY-g.y;
  if(!g.active){
   if(Math.abs(dx)<slop&&Math.abs(dy)<slop)return;
   if(dy<=0||dy<Math.abs(dx)*1.25||(!g.handle&&!atTop(g.target,g.panel))||!event.cancelable){reset();return}
   g.active=true;
   g.panel.style.transition='none';
  }
  if(event.cancelable)event.preventDefault();
  g.dy=Math.max(0,dy);
  g.panel.style.transform='translateY('+g.dy+'px)';
 }
 function finish(event,point,id){
  const g=gesture;
  if(!g||g.id!==id)return;
  const dy=point.clientY-g.y,dx=point.clientX-g.x;
  const close=g.active&&dy>=threshold&&dy>=Math.abs(dx)*1.25&&g.panel.isConnected;
  if(g.active){
   if(event.cancelable)event.preventDefault();
   ignoreClickUntil=Date.now()+350;
  }
  reset();
  if(close)closeModal();
 }
 function touch(event,handler){
  for(const point of event.changedTouches)handler(event,point,'touch-'+point.identifier);
 }
 document.addEventListener('touchstart',event=>{
  if(event.touches.length!==1){reset();return}
  touch(event,begin);
 },{capture:true,passive:true});
 document.addEventListener('touchmove',event=>touch(event,move),{capture:true,passive:false});
 document.addEventListener('touchend',event=>touch(event,finish),{capture:true,passive:false});
 document.addEventListener('touchcancel',reset,{capture:true,passive:true});
 document.addEventListener('pointerdown',event=>{
  if(event.pointerType!=='touch'&&event.button===0)begin(event,event,event.pointerId);
 },true);
 document.addEventListener('pointermove',event=>{
  if(event.pointerType!=='touch')move(event,event,event.pointerId);
 },{capture:true,passive:false});
 document.addEventListener('pointerup',event=>{
  if(event.pointerType!=='touch')finish(event,event,event.pointerId);
 },true);
 document.addEventListener('pointercancel',event=>{
  if(event.pointerType!=='touch'&&gesture?.id===event.pointerId)reset();
 },true);
 window.addEventListener('blur',reset);
 document.addEventListener('click',event=>{
  if(event.detail&&Date.now()<ignoreClickUntil){
   event.preventDefault();event.stopImmediatePropagation();ignoreClickUntil=0;
  }
 },true);
}

installPanelDismiss('#modal .sheet');

function notesDetails(t,category,scope){const project=data.ideas.find(p=>p.id===t.projectId);const parts=[category==='*'&&t.category!=='Inbox'?t.category:'',scope!=='today'&&inToday(t)?'Today':'',project?.title,t.planned?'Plan '+t.planned:'',t.deadline?'Due '+t.deadline:'',t.minutes?t.minutes+' min':'',t.context&&t.context!=='Any'&&!(category==='*'&&(t.category||'').toLowerCase().includes(t.context.toLowerCase()))?t.context:''].filter(Boolean);const unique=[...new Set(parts)];return unique.length?'<small class="taskmeta">'+unique.map(esc).join(' · ')+'</small>':''}
function compactOrderControl(){return `<label class="compact-order" title="Sort: ${data.settings.taskOrder==='manual'?'My order':'Order added'}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4v16m-4-4 4 4 4-4M16 20V4m-4 4 4-4 4 4"/></svg><select aria-label="Sort Today tasks" onchange="data.settings.taskOrder=this.value;save()"><option value="added" ${data.settings.taskOrder!=='manual'?'selected':''}>Order added</option><option value="manual" ${data.settings.taskOrder==='manual'?'selected':''}>My order</option></select></label>`}
