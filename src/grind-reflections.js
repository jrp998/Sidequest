let grindSelection = null;
const grindBookmarkGlyph = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16l-6-4-6 4z"/></svg>';

document.addEventListener('selectionchange', () => {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) return;
  const range = selection.getRangeAt(0);
  const node = range.commonAncestorContainer;
  const source = (node.nodeType === 1 ? node : node.parentElement)?.closest('.grind-excerpt');
  const text = selection.toString().trim();
  grindSelection = source && text ? {source, text} : null;
});

function grindReflectiveText(text, attribution, url) {
  return `<div class="grind-reflective"><blockquote><span class="grind-excerpt">${esc(text)}</span>&nbsp;<button
    class="grind-save-icon" type="button" aria-label="Save excerpt to Reflections" title="Save excerpt to Reflections"
    onpointerdown="captureGrindSelection(this)" onclick="saveGrindExcerpt(this)">
      ${grindBookmarkGlyph}
    </button></blockquote>
    ${attribution ? `<div class="jay-byline">${jayTodayLink(attribution, url) || esc(attribution)}</div>` : ''}
    <span class="jay-visually-hidden" role="status"></span>
  </div>`;
}

function captureGrindSelection(button) {
  const selection = window.getSelection();
  const source = button.closest('.grind-reflective').querySelector('.grind-excerpt');
  if (selection?.rangeCount && !selection.isCollapsed) {
    const range = selection.getRangeAt(0);
    grindSelection = source.contains(range.commonAncestorContainer)
      ? {source, text: selection.toString().trim()} : null;
  }
}

function saveGrindExcerpt(button) {
  const container = button.closest('.grind-reflective');
  const source = container.querySelector('.grind-excerpt');
  const text = (grindSelection?.source === source ? grindSelection.text : source.textContent).trim();
  const attribution = container.querySelector('.jay-byline')?.textContent.trim().replace(/\s*↗$/, '') || 'The Jaylie Grind';
  const url = container.querySelector('a')?.getAttribute('href') || '';
  const status = container.querySelector('[role="status"]');
  button.classList.add('is-saved');
  if (data.reflections.some(item => item.kind === 'excerpt' && item.text === text && item.title === attribution)) {
    status.textContent = 'Already in Reflections';
    return;
  }
  data.reflections.push({id:id(),title:attribution.slice(0,1000),kind:'excerpt',text:text.slice(0,30000),notes:'',url,createdAt:Date.now()});
  save();
  grindSelection = null;
  window.getSelection()?.removeAllRanges();
  status.textContent = 'Saved to Reflections';
}

function grindReflectionEntries() {
  return data.reflections.slice().sort((a,b) => b.createdAt - a.createdAt).map(item => `<article class="grind-reflection-entry">
    <p class="grind-saved-text">${esc(item.text)}</p>
    ${item.kind === 'excerpt' ? `<p class="sub muted">${jayTodayLink(item.title,item.url) || esc(item.title)}</p>` : ''}
    <label>Notes<textarea rows="2" maxlength="30000" data-reflection-note="${esc(item.id)}">${esc(item.notes || '')}</textarea></label>
    <button class="ghost" type="button" onclick="saveGrindReflectionNote('${esc(item.id)}')">Save notes</button>
  </article>`).join('') || '<p class="muted">Saved excerpts and notes will appear here.</p>';
}

function openGrindReflections() {
  showModal(`<div class="hrow"><h2>Reflections</h2><button type="button" class="ghost" onclick="closeModal()" aria-label="Close Reflections">✕</button></div>
    <form class="grind-reflection-form" onsubmit="addGrindReflection(event)">
      <label for="grind-reflection-text">New note</label>
      <textarea id="grind-reflection-text" name="reflection" rows="3" maxlength="30000" required></textarea>
      <button class="btn" type="submit">Add note</button>
    </form>
    <div id="grind-reflection-entries">${grindReflectionEntries()}</div>`);
}

function addGrindReflection(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const text = form.elements.reflection.value.trim();
  if (!text) return;
  data.reflections.push({id:id(),title:'Note',kind:'note',text,notes:'',createdAt:Date.now()});
  save();
  form.reset();
  document.getElementById('grind-reflection-entries').innerHTML = grindReflectionEntries();
  showToast('Note saved');
}

function saveGrindReflectionNote(key) {
  const item = data.reflections.find(entry => entry.id === key);
  const field = document.querySelector(`[data-reflection-note="${CSS.escape(key)}"]`);
  if (!item || !field) return;
  item.notes = field.value.trim();
  save();
  showToast('Notes saved');
}
