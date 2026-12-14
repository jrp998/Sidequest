function grindReadUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function grindReadButton(story) {
  const url = grindReadUrl(story.url);
  if (!url) return '';
  const item = {url,title:String(story.title || '').slice(0,1000),
    notes:String(story.summary || '').slice(0,30000),source:String(story.source || '').slice(0,200)};
  const saved = data.savedReads.some(read => read.url === url);
  return `<button class="grind-save-icon" type="button" aria-pressed="${saved}" aria-label="Save article"
    title="${saved ? 'Remove from Saved reads' : 'Save to Saved reads'}"
    data-grind-read="${esc(JSON.stringify(item))}" onclick="toggleGrindRead(this)">${grindBookmarkGlyph}</button>`;
}

function toggleGrindRead(button) {
  const item = JSON.parse(button.dataset.grindRead);
  const current = data.savedReads.find(read => read.url === item.url);
  if (current) data.savedReads = data.savedReads.filter(read => read.url !== item.url);
  else data.savedReads.push({...item,id:id(),createdAt:Date.now()});
  save();
  syncGrindReadButtons();
}

function syncGrindReadButtons() {
  document.querySelectorAll('[data-grind-read]').forEach(button => {
    const saved = data.savedReads.some(read => read.url === JSON.parse(button.dataset.grindRead).url);
    button.setAttribute('aria-pressed', String(saved));
    button.title = saved ? 'Remove from Saved reads' : 'Save to Saved reads';
  });
}
window.addEventListener('popstate', syncGrindReadButtons);

function grindSavedReadsHtml() {
  return data.savedReads.slice().reverse().map(read => `<article class="grind-reflection-entry">
    <h3>${esc(read.title)}</h3><p>${esc(read.notes)}</p>
    ${jayTodayLink(read.source || 'Open article', read.url)}
    <button class="ghost grind-tool" type="button" onclick="removeGrindRead('${esc(read.id)}')">Remove</button>
  </article>`).join('') || '<p class="muted">Saved articles will appear here.</p>';
}

function openGrindSavedReads() {
  showModal(`<div class="hrow"><h2>Saved reads</h2><button class="ghost" type="button" onclick="closeModal()" aria-label="Close saved reads">✕</button></div>
    <div id="grind-saved-reads">${grindSavedReadsHtml()}</div>`);
}

function removeGrindRead(key) {
  data.savedReads = data.savedReads.filter(read => read.id !== key);
  save();
  document.getElementById('grind-saved-reads').innerHTML = grindSavedReadsHtml();
}

function grindMasonLately() {
  const daysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const format = new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',weekday:'short',day:'numeric',month:'short'});
  const moments = data.masonMoments.filter(moment => Number.isFinite(moment.createdAt))
    .sort((a,b) => b.createdAt - a.createdAt);
  const entries = items => items.map(moment => `<li><time>${esc(format.format(moment.createdAt))}</time>
    <p>${esc(moment.notes)}</p></li>`).join('');
  const recent = entries(moments.filter(moment => moment.createdAt >= daysAgo));
  const older = entries(moments.filter(moment => moment.createdAt < daysAgo));
  return `${recent ? `<ul class="grind-mason-moments">${recent}</ul>`
    : '<p class="jay-note">The last seven days of moments you save will show here.</p>'}
    ${older ? `<details><summary>Earlier moments</summary><ul class="grind-mason-moments">${older}</ul></details>` : ''}
    <button class="grind-tool" type="button" onclick="openGrindMasonNote()">Remember this</button>`;
}

function openGrindMasonNote() {
  const section = document.querySelector('.jay-mason');
  showModal(`<div class="hrow"><h2>Remember this</h2><button class="ghost" type="button" onclick="closeModal()" aria-label="Close note">✕</button></div>
    <form class="grind-reflection-form" id="grind-mason-note">
      <label for="grind-mason-text">A moment with Mason</label>
      <textarea name="moment" id="grind-mason-text" maxlength="2000" rows="4" required></textarea>
      <button class="btn" type="submit">Save moment</button>
    </form>`);
  document.getElementById('grind-mason-note').addEventListener('submit', event => {
    event.preventDefault();
    const notes = event.currentTarget.elements.moment.value.trim();
    if (!notes) return;
    data.masonMoments.push({id:id(),title:'Mason, lately',notes,createdAt:Date.now()});
    save();
    if (section) section.innerHTML = '<h3>Mason, lately</h3>' + grindMasonLately();
    closeModal();
  });
}

function bindGrindListen(paper, edition) {
  const button = paper.querySelector('.grind-listen');
  const status = paper.querySelector('.grind-listen-status');
  if (!edition || !window.speechSynthesis || typeof SpeechSynthesisUtterance !== 'function') {
    status.textContent = edition ? 'Read-aloud is unavailable on this device.' : '';
    return;
  }
  button.hidden = false;
  const synth = window.speechSynthesis;
  let playback = null;
  let observer;
  function stop() {
    const previous = playback;
    playback = null;
    observer?.disconnect();
    if (previous) synth.cancel();
    button.setAttribute('aria-pressed', 'false');
    button.title = 'Listen to the edition';
  }
  function play() {
    const blocks = [...paper.querySelectorAll('.jay-weather > p, .jay-agenda .jay-story, .jay-agenda > p, .jay-news .jay-story, .jay-pick .jay-story')];
    const script = ['The Jayly Grind.', ...blocks.map(block => {
      const title = block.querySelector('h4');
      return title ? `${title.textContent}. ${block.querySelector('p')?.textContent || ''}` : block.textContent.trim();
    }).filter(Boolean)];
    const voices = synth.getVoices();
    const voice = voices.find(v => v.localService && /^en[-_]AU$/i.test(v.lang))
      || voices.find(v => /^en[-_]AU$/i.test(v.lang))
      || voices.find(v => v.localService && /^en[-_]/i.test(v.lang));
    const current = playback = {};
    let index = 0;
    function next() {
      if (playback !== current) return;
      if (index >= script.length) {
        stop();
        status.textContent = 'Edition finished.';
        return;
      }
      const utterance = new SpeechSynthesisUtterance(script[index++]);
      utterance.lang = voice?.lang || 'en-AU';
      if (voice) utterance.voice = voice;
      utterance.rate = 1.08;
      current.utterance = utterance;
      utterance.onend = next;
      utterance.onerror = () => {
        if (playback !== current) return;
        stop();
        status.textContent = 'Read-aloud could not play on this device.';
      };
      synth.speak(utterance);
    }
    observer = new MutationObserver(() => { if (!paper.isConnected) stop(); });
    observer.observe(document.getElementById('modal'),{childList:true});
    button.setAttribute('aria-pressed', 'true');
    button.title = 'Stop listening';
    status.textContent = '';
    next();
  }
  button.addEventListener('click', () => playback ? stop() : play());
}
