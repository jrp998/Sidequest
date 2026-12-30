// A temporary, private planning workspace. Records live on the synced board, not in source.
const holidaySections=[
 ['priority','Household priorities','Actions we’ve agreed to make time for.'],
 ['leisure','Time together','Make the good stuff happen first.'],
 ['gym','Personal time','Track the sessions you’ve agreed to protect.'],
 ['appointments','Appointments & admin','Confirmed dates and things to organise.'],
 ['secondary','Secondary projects','Only when there’s time and energy.'],
 ['bonus','Bonus','Nice to do, no pressure.'],
 ['later','Parked ideas','Not commitments for this break.'],
 ['decisions','Still to decide','No responsibility is assumed here.'],
 ['schedule','Suggested rhythm','A flexible guide, not a booking.']
];
let holidayOwnerFilter='all';
const holidayPlan=()=>data.settings.holidayPlan;
const holidayItems=()=>data.holidayItems||[];
const holidayTabVisible=(plan,date=day())=>!!plan&&!plan.hidden&&date<=plan.hideAfter;
const holidayDateLabel=date=>date?new Intl.DateTimeFormat('en-AU',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')):'';
const holidayProgress=items=>({done:items.filter(x=>x.done).length,total:items.length});
function holidayRow(item){
 const detail=[item.owner||'',item.planned?holidayDateLabel(item.planned):''].filter(Boolean).join(' · ');
 if(item.section==='schedule')return `<div class="holiday-rhythm-row"><strong>${esc(item.title)}</strong>${item.notes?`<p>${esc(item.notes)}</p>`:''}</div>`;
 return `<div class="holiday-row${item.done?' holiday-done':''}">
 <label class="holiday-check"><input type="checkbox" aria-label="Complete ${esc(item.title)}" ${item.done?'checked':''} onchange="toggleHolidayItem('${esc(item.id)}')"><span><strong>${esc(item.title)}</strong>${detail?`<small>${esc(detail)}</small>`:''}${item.notes?`<small class="holiday-detail">${esc(item.notes)}</small>`:''}</span></label>
 <button class="holiday-edit" type="button" aria-label="Edit ${esc(item.title)}" onclick="editHolidayItem('${esc(item.id)}')">⋯</button></div>`;
}
function holidaySectionHtml(section,items){
 const [key,label,description]=section,progress=holidayProgress(items);
 if(!items.length)return '';
 const groups=[...new Set(items.map(x=>x.group))];
 const grouped=groups.map(group=>`<div class="holiday-group">${group?`<h3>${esc(group)}</h3>`:''}${items.filter(x=>x.group===group).map(holidayRow).join('')}</div>`).join('');
 const content=`<p class="holiday-section-note">${esc(description)}</p>${grouped}`;
 const count=key==='schedule'?'':`<span class="holiday-count">${progress.done}/${progress.total}</span>`;
 if(['secondary','bonus','later','decisions','schedule'].includes(key))return `<details class="holiday-panel" data-holiday-section="${key}"><summary><h2>${label}</h2>${count}<span class="holiday-chevron" aria-hidden="true">›</span></summary>${content}</details>`;
 return `<section class="holiday-panel"><header><h2>${label}</h2>${count}</header>${content}</section>`;
}
function renderHolidayPlan(){
 const plan=holidayPlan();
 if(!plan)return '<div class="card"><h2>No holiday plan</h2><p>There is no holiday plan on this board.</p></div>';
 const items=holidayItems(),ownerOptions=[...new Set(items.map(x=>x.owner).filter(Boolean))].sort();
 const visible=items.filter(x=>holidayOwnerFilter==='all'||x.owner===holidayOwnerFilter||['schedule','decisions'].includes(x.section));
 const work=holidayProgress(items.filter(x=>x.section==='priority'));
 const gym=holidayProgress(items.filter(x=>x.section==='gym'));
 return `<section class="holiday-page" aria-label="Holiday plan">
 <header class="holiday-hero"><span class="holiday-date">${holidayDateLabel(plan.start)} – ${holidayDateLabel(plan.end)}</span><h1>${esc(plan.title)}</h1><ul>${plan.goals.map(g=>`<li>${esc(g)}</li>`).join('')}</ul>
 <div class="holiday-stats"><div><strong>${work.done}/${work.total}</strong><span>Priority actions</span></div><div><strong>${gym.done}/${gym.total}</strong><span>Personal sessions</span></div></div></header>
 <div class="holiday-tools"><label for="holidayOwner">Show</label><select id="holidayOwner" onchange="holidayOwnerFilter=this.value;render()"><option value="all">Everyone</option>${ownerOptions.map(o=>`<option value="${esc(o)}" ${holidayOwnerFilter===o?'selected':''}>${esc(o)}</option>`).join('')}</select><button class="ghost" onclick="editHolidayItem('')">+ Add item</button></div>
 ${holidaySections.map(section=>holidaySectionHtml(section,visible.filter(x=>x.section===section[0]))).join('')}
 <footer class="holiday-footer"><p>${holidayTabVisible(plan)?'This tab stays in navigation until '+esc(holidayDateLabel(plan.hideAfter))+'. After that, find your plan in More.':'Your plan is kept in More, even when the tab is hidden.'}</p>
 <button class="ghost" onclick="exportHolidayPlan()">Export holiday plan</button><button class="ghost" onclick="changeHolidayVisibility()">${plan.hidden?'Show tab during break':'Hide temporary tab'}</button></footer></section>`;
}
function toggleHolidayItem(key){const item=holidayItems().find(x=>x.id===key);if(!item)return;item.done=!item.done;item.completedOn=item.done?day():'';save()}
function editHolidayItem(key){
 const old=holidayItems().find(x=>x.id===key),item=old||{title:'',section:'priority',group:'',owner:'',notes:'',planned:'',done:false};
 showModal(`<h2>${old?'Edit holiday item':'Add holiday item'}</h2>
 <label for="holidayTitle">Title</label><input id="holidayTitle" class="field" maxlength="1000" value="${esc(item.title)}">
 <label for="holidaySection">Section</label><select id="holidaySection">${holidaySections.map(s=>`<option value="${s[0]}" ${item.section===s[0]?'selected':''}>${s[1]}</option>`).join('')}</select>
 <label for="holidayGroup">Project or group (optional)</label><input id="holidayGroup" class="field" maxlength="100" value="${esc(item.group)}">
 <label for="holidayPerson">Owner (optional)</label><input id="holidayPerson" class="field" maxlength="80" value="${esc(item.owner)}" placeholder="Leave blank if not agreed">
 <label for="holidayWhen">Date (optional)</label><input type="date" id="holidayWhen" class="field" value="${esc(item.planned||'')}">
 <label for="holidayDetails">Notes</label><textarea id="holidayDetails" rows="3" maxlength="30000">${esc(item.notes||'')}</textarea>
 <div class="actions"><button class="btn" onclick="saveHolidayItem('${esc(key)}')">Save</button><button class="ghost" onclick="closeModal()">Cancel</button>${old?`<button class="ghost" onclick="deleteHolidayItem('${esc(key)}')">Remove</button>`:''}</div>`);
}
function saveHolidayItem(key){
 const title=document.getElementById('holidayTitle').value.trim();if(!title)return showToast('Enter a title.');
 const item={title,section:document.getElementById('holidaySection').value,group:document.getElementById('holidayGroup').value.trim(),owner:document.getElementById('holidayPerson').value.trim(),planned:document.getElementById('holidayWhen').value,notes:document.getElementById('holidayDetails').value};
 const old=holidayItems().find(x=>x.id===key);if(old)Object.assign(old,item);else{data.holidayItems??=[];data.holidayItems.push({id:id(),...item,done:false})}
 save();closeModal();
}
function deleteHolidayItem(key){if(!confirm('Remove this item from the holiday plan?'))return;data.holidayItems=holidayItems().filter(x=>x.id!==key);save();closeModal();showToast('Holiday item removed',()=>undoBoard())}
function changeHolidayVisibility(){const plan=holidayPlan();if(!plan)return;plan.hidden=!plan.hidden;if(plan.hidden){save();go('more')}else save()}
function exportHolidayPlan(){
 const plan=holidayPlan();if(!plan)return;
 const lines=[plan.title,plan.start+' – '+plan.end,...plan.goals];
 for(const [section,label] of holidaySections){const entries=holidayItems().filter(x=>x.section===section);if(!entries.length)continue;lines.push('',label,...entries.map(x=>`- ${x.done?'[x]':'[ ]'} ${x.group?x.group+': ':''}${x.title}${x.owner?' | '+x.owner:''}${x.planned?' | '+x.planned:''}${x.notes?' | '+x.notes:''}`))}
 const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='holiday-plan-'+plan.start+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
const holidayRender=render;
render=()=>{
 const openSections=tab==='holiday'?[...document.querySelectorAll('details[data-holiday-section][open]')].map(el=>el.dataset.holidaySection):[];
 holidayRender();
 const plan=holidayPlan();if(!plan)return;
 if(holidayTabVisible(plan)||tab==='holiday'){
  const btn=document.createElement('button');btn.type='button';btn.className='tab holiday-tab'+(tab==='holiday'?' active':'');btn.setAttribute('aria-current',tab==='holiday'?'page':'false');btn.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/><circle cx="12" cy="12" r="5"/></svg>Holiday';btn.onclick=()=>go('holiday');document.querySelector('#tabs .tab:last-child')?.before(btn);
 }
 if(tab==='holiday')document.querySelectorAll('details[data-holiday-section]').forEach(el=>{el.open=openSections.includes(el.dataset.holidaySection)});
 if(tab==='more')document.querySelector('#app .top')?.insertAdjacentHTML('afterend',`<section class="card holiday-more"><h3>${esc(plan.title)}</h3><p class="muted">${holidayTabVisible(plan)?'Your temporary holiday workspace.':'Your saved holiday plan.'}</p><button class="ghost" onclick="go('holiday')">Open holiday plan</button></section>`);
};
