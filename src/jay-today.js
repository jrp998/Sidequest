function jayTodayLink(label, url) {
  if (typeof url !== 'string') return '';
  try {
    if (new URL(url).protocol !== 'https:') return '';
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  } catch {
    return '';
  }
}

function jayTodayStory(story) {
  return `<article class="jay-story"><h4>${esc(story.title)}</h4>
    <p>${esc(story.summary)}</p>${jayTodayLink(story.source || 'Read more', story.url)}</article>`;
}

function jayTodayIssue({today, issue}) {
  if (!issue) return '<p>Today’s edition is pending. Check back shortly.</p>';
  const {edition_date: date, edition} = issue;
  const dateLabel = new Intl.DateTimeFormat('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Australia/Sydney'
  }).format(new Date(date + 'T12:00:00Z'));
  const {weather, events = [], headlines = [], pick, home, puzzle} = edition;
  const entries = date === today ? events.slice(0, 3) : [];
  const tasks = data.tasks.filter(task => !task.done && (
    task.deadline === today || inToday(task, today)
  )).slice(0, Math.max(0, 3 - Math.min(entries.length, 1)));
  const onDeck = [
    ...tasks.map(task => `<p><strong>${esc(task.title)}</strong> <span class="muted">· SideQuest task</span></p>`),
    ...entries.slice(0, 3 - tasks.length).map(jayTodayStory)
  ].join('') || '<p class="muted">Nothing on deck yet.</p>';
  const forecast = (weather?.hours || []).map(hour => `<li>
    <span>${esc(hour.time)}</span><strong>${esc(hour.temperature ?? '–')}</strong>
    <span>${esc(hour.rain ?? '–')}</span></li>`).join('');
  const sections = [
    ['Albion Park weather', weather ? `<p><strong>${esc(weather.summary)}</strong></p>
     <p>${esc(weather.outlook)}</p>${forecast ? `<ul class="jay-hours" aria-label="Forecast times, temperatures and rain chances" tabindex="0">${forecast}</ul>` : ''}
     ${weather.note ? `<p class="sub muted">${esc(weather.note)}</p>` : ''}
     ${jayTodayLink(weather.source || 'Forecast source', weather.url)}` : '<p>Forecast unavailable.</p>'],
    ['On Deck', onDeck],
    ['The Headlines', headlines.map(jayTodayStory).join('')],
    ['One for Jay', pick ? jayTodayStory(pick) : ''],
    ['A Moment at Home', home ? `<p>${esc(home)}</p>` : ''],
    ['The Last Sip', puzzle ? `<p>${esc(puzzle.question)}</p>
      <details><summary>Reveal answer</summary><p>${esc(puzzle.answer)}</p></details>` : '']
  ];
  return `<p class="jay-date muted">${esc(dateLabel)} · ${date === today ? 'Today’s edition' : 'Latest edition'}</p>
    ${date !== today ? '<p>Today’s edition is pending. Forecast below is from the previous edition.</p>' : ''}
    ${sections.filter(([, content]) => content).map(([title,content]) => `<section class="jay-section"><h3>${title}</h3>${content}</section>`).join('')}`;
}

async function openJayToday() {
  showModal('<div class="hrow"><h2>Jay Today</h2><button class="ghost" type="button" aria-label="Close Jay Today" onclick="closeModal()">✕</button></div><div class="jay-edition" aria-live="polite"><p>Opening your edition…</p></div>');
  const panel = document.querySelector('#modal .jay-edition');
  try {
    const response = await fetch('/api/jay-today', {cache: 'no-store'});
    if (!response.ok) throw Error(response.status === 401 ? 'Sign in again to read Jay Today.' : 'Jay Today is temporarily unavailable.');
    panel.innerHTML = jayTodayIssue(await response.json());
  } catch (error) {
    panel.textContent = error.message || 'Jay Today is temporarily unavailable.';
  }
}

const renderWithoutJayToday = render;
render = () => {
  renderWithoutJayToday();
  if (tab !== 'today') return;
  const anchor = document.querySelector('#app .quiet-sync') || document.querySelector('#app .top');
  anchor?.insertAdjacentHTML('afterend', `<button class="card jay-tile" type="button" onclick="openJayToday()">
    <span><strong>Jay Today</strong><small>Weather, headlines and what’s on today</small></span>
    <span aria-hidden="true">→</span></button>`);
};
