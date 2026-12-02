function taskSublistCount(task){
 const steps=task.subtasks||[];
 return steps.length?`<small class="task-step-count">${steps.filter(step=>step.done).length}/${steps.length} steps</small>`:'';
}

function openTaskMenu(key,showSteps=false,scope=tab==='today'?'today':'all'){
 const task=data.tasks.find(item=>item.id===key);
 if(!task)return;
 showModal(`<div class="task-menu" data-task-menu="${key}" data-task-scope="${scope}">
  <div class="task-menu-heading"><h2>Task details</h2><button type="button" class="ghost" aria-label="Close task details" onclick="closeModal()">×</button></div>
  <form class="task-menu-title" onsubmit="event.preventDefault(); saveTaskMenu('${key}')">
   <label for="taskMenuTitle">Task title</label>
   <div class="task-menu-line"><input class="field" id="taskMenuTitle" maxlength="1000" required value="${esc(task.title)}"><button class="btn accent">Save</button></div>
  </form>
  <div class="task-menu-actions">
   <button class="ghost" onclick="insertAtTask('${key}',true)">＋ Add after</button>
   <button class="ghost" onclick="insertAtTask('${key}',false)">＋ Add before</button>
   <button class="ghost" onclick="openFullTask('${key}')">More details</button>
  </div>
  <details class="task-sublist" ${showSteps?'open':''}><summary>Sublist <span data-step-total></span></summary>
   <div data-step-list></div>
   <form class="task-menu-line" onsubmit="event.preventDefault(); addTaskStep('${key}',this)">
    <input class="field" name="step" aria-label="New subtask" maxlength="1000" required placeholder="Add a step…">
    <button type="submit" class="btn accent" aria-label="Add subtask">＋</button>
   </form>
  </details>
  <button class="ghost task-menu-delete" onclick="deleteTask('${key}')">Delete task</button>
 </div>`);
 paintTaskSteps(key);
}

function readTaskMenuTitle(task){
 const field=document.getElementById('taskMenuTitle');
 if(!field)return false;
 const title=field.value.trim();
 if(!title){field.focus();return false}
 task.title=title;
 return true;
}

function saveTaskMenu(key){
 const task=data.tasks.find(item=>item.id===key);
 if(task&&readTaskMenuTitle(task)){save();closeModal()}
}

function openFullTask(key){
 const task=data.tasks.find(item=>item.id===key);
 if(task&&readTaskMenuTitle(task)){save();openTask(key)}
}

function insertAtTask(key,after){
 const task=data.tasks.find(item=>item.id===key);
 const scope=document.querySelector('.task-menu')?.dataset.taskScope||'all';
 if(!task||!readTaskMenuTitle(task))return;
 save();
 closeModal();
 const slot=document.querySelector(`.notes-list[data-scope="${scope}"] [data-task-id="${key}"]`);
 const insertion=after?slot?.nextElementSibling:slot?.previousElementSibling;
 if(insertion?.classList.contains('notes-slot')){
  notesBegin(insertion);
  // Modal history restores the list on the next tick. Refocus the insertion after that render.
  window.addEventListener('popstate',()=>notesRestore(true),{once:true});
 }
}

function paintTaskSteps(key){
 const menu=document.querySelector(`[data-task-menu="${key}"]`);
 const task=data.tasks.find(item=>item.id===key);
 if(!menu||!task)return;
 const steps=task.subtasks||[];
 menu.querySelector('[data-step-total]').textContent=steps.length?`${steps.filter(step=>step.done).length}/${steps.length}`:'';
 menu.querySelector('[data-step-list]').innerHTML=steps.map(step=>`<div class="task-step">
  <label><input type="checkbox" ${step.done?'checked':''} onchange="changeTaskStep('${key}','${step.id}',this.checked)"><span>${esc(step.title)}</span></label>
  <button class="ghost" aria-label="Remove ${esc(step.title)}" onclick="changeTaskStep('${key}','${step.id}')">×</button>
 </div>`).join('');
}

function addTaskStep(key,form){
 const task=data.tasks.find(item=>item.id===key);
 const title=form.elements.step.value.trim();
 if(!task||!title)return;
 const steps=task.subtasks??=[];
 if(steps.length>=100)return showToast('This sublist already has 100 steps.');
 if(!readTaskMenuTitle(task))return;
 steps.push({id:id(),title,done:false});
 save();
 form.reset();
 paintTaskSteps(key);
 form.elements.step.focus();
}

function changeTaskStep(key,stepKey,done){
 const task=data.tasks.find(item=>item.id===key);
 const step=task?.subtasks?.find(item=>item.id===stepKey);
 if(!step)return;
 if(!readTaskMenuTitle(task)){paintTaskSteps(key);return}
 if(done===undefined)task.subtasks=task.subtasks.filter(item=>item.id!==stepKey);
 else step.done=done;
 save();
 paintTaskSteps(key);
}

const taskDeskRender=render;
render=()=>{
 taskDeskRender();
 const app=document.getElementById('app');
 if(tab!=='today')return;
 const focus=app.querySelector('.focus-panel');
 if(!focus)return;
 const heading=focus.querySelector('.panel-heading');
 const date=new Intl.DateTimeFormat('en-AU',{weekday:'long',day:'numeric',month:'long',timeZone:'Australia/Sydney'}).format(new Date());
 heading.insertAdjacentHTML('afterend',`<p class="today-date">${esc(date)}</p>`);
 app.querySelector('.all-tasks')?.remove();
 const shortcuts=app.querySelector('.compact-shortcuts');
 const aside=app.querySelector('.side-stack');
 if(shortcuts||aside){
  const tools=document.createElement('details');
  tools.className='today-tools';
  tools.innerHTML='<summary>Shortcuts</summary>';
  focus.after(tools);
  if(shortcuts)tools.append(shortcuts);
  if(aside)tools.append(aside);
 }
 const capture=app.querySelector('.compact-capture');
 if(capture)capture.textContent='+ Add task';
};
