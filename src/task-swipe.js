// A left swipe deletes through the same recovery path as the task options.
(() => {
 let gesture;
 let suppressedClick;
 const startSlop = 12;

 function reset() {
  if (!gesture) return;
  const {row} = gesture;
  row.classList.remove('task-swiping', 'task-swipe-ready');
  row.style.removeProperty('--task-swipe-x');
  row.style.removeProperty('--task-swipe-opacity');
  gesture = undefined;
 }

 document.addEventListener('pointerdown', event => {
  suppressedClick = undefined;
  if (gesture) reset();
  if (event.pointerType !== 'touch' || !event.isPrimary || event.button !== 0) return;
  if (inlineDraft || notesDraft?.text.trim() || quickDraft?.text.trim()) return;
  if (event.target.closest('input, textarea, select, a, .task-options, .task-grip, .mini-pin')) return;
  const row = event.target.closest('#app .notes-row[data-task-id]');
  if (!row) return;
  const threshold = Math.min(130, Math.max(88, row.clientWidth * 0.32));
  gesture = {row, threshold, pointer:event.pointerId, x:event.clientX, y:event.clientY, active:false};
 }, {capture:true, passive:true});

 document.addEventListener('pointermove', event => {
  if (gesture?.pointer !== event.pointerId) return;
  const {row, threshold, x, y} = gesture;
  if (!row.isConnected) return reset();
  const distance = x - event.clientX;
  const vertical = Math.abs(y - event.clientY);
  if (!gesture.active) {
   if (Math.max(Math.abs(distance), vertical) < startSlop) return;
   if (distance < startSlop || distance < vertical * 1.35) return reset();
   gesture.active = true;
   row.classList.add('task-swiping');
  }
  const offset = Math.max(0, Math.min(distance, row.clientWidth));
  row.classList.toggle('task-swipe-ready', offset >= threshold);
  row.style.setProperty('--task-swipe-x', -offset + 'px');
  row.style.setProperty('--task-swipe-opacity', Math.min(1, offset / 70));
 }, {passive:true});

 document.addEventListener('pointerup', event => {
  if (gesture?.pointer !== event.pointerId) return;
  const {active, row, threshold, x} = gesture;
  const deleteTaskOnRelease = active && row.isConnected && x - event.clientX >= threshold;
  reset();
  if (!active) return;
  suppressedClick = {x:event.clientX, y:event.clientY, time:performance.now()};
  if (deleteTaskOnRelease) trashItem('tasks', row.dataset.taskId, {dismiss:false});
 });

 document.addEventListener('pointercancel', event => {
  if (gesture?.pointer === event.pointerId) reset();
 });

 // Browsers can still deliver a click after a horizontal touch movement.
 document.addEventListener('click', event => {
  if (!suppressedClick || event.detail === 0 || performance.now() - suppressedClick.time > 500) return;
  if (Math.hypot(event.clientX - suppressedClick.x, event.clientY - suppressedClick.y) > 30) return;
  suppressedClick = undefined;
  event.preventDefault();
  event.stopImmediatePropagation();
 }, true);
})();
