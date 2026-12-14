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
  const access = story.access === 'paywalled' ? '<span class="jay-access">Subscription</span>' : '';
  return `<article class="jay-story"><h4>${esc(story.title)}</h4>
    <p>${esc(story.summary)}</p>
    <div class="jay-byline">${jayTodayLink(story.source || 'Read more', story.url)}${access}</div></article>`;
}

function jayTodayDateLabel(date) {
  return new Intl.DateTimeFormat('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney'
  }).format(new Date(date + 'T12:00:00Z'));
}

function jayTodayWeather(weather) {
  if (!weather) return '<p>Forecast unavailable.</p>';
  const hours = weather.hours || [];
  const hasAmounts = hours.some(hour => hour.amount != null && hour.amount !== '');
  const forecast = hours.map(hour => `<li>
    <span>${esc(hour.time)}</span><strong>${esc(hour.temperature ?? '–')}</strong>
    <span>${hour.rain == null ? '–' : esc(hour.rain) + ' chance'}</span>
    ${hasAmounts ? `<span>${esc(hour.amount || '–')}</span>` : ''}</li>`).join('');
  return `<p class="jay-weather-summary">${esc(weather.summary)}</p>
    <p class="jay-rain-total">${weather.total != null && weather.total !== ''
      ? `<strong>${esc(weather.total)}</strong> forecast rainfall` : 'Daily rainfall amount unavailable'}</p>
    <p>${esc(weather.outlook)}</p>
    ${forecast ? `<ul class="jay-hours" aria-label="Forecast times, temperatures, rain chances${hasAmounts ? ' and amounts' : ''}" tabindex="0">${forecast}</ul>` : ''}
    ${weather.note ? `<p class="jay-note">${esc(weather.note)}</p>` : ''}
    <div class="jay-byline">${jayTodayLink(weather.source || 'Forecast source', weather.url)}</div>`;
}

function jayTodaySection(title, content, sectionClass) {
  return content ? `<section class="jay-section ${sectionClass}"><h3>${title}</h3>${content}</section>` : '';
}

function jayTodayIssue({today, issue}) {
  if (!issue) return '<p class="jay-status">Today’s edition is pending. Check back shortly.</p>';
  const {edition_date: date, edition} = issue;
  const {weather, events = [], headlines = [], pick, home, quote, puzzle} = edition;
  const entries = date === today ? events.slice(0, 3) : [];
  const tasks = data.tasks.filter(task => !task.done && (
    task.deadline === today || inToday(task, today)
  )).slice(0, Math.max(0, 3 - Math.min(entries.length, 1)));
  const onDeck = [
    ...tasks.map(task => `<p><strong>${esc(task.title)}</strong> <span class="jay-note">· SideQuest task</span></p>`),
    ...entries.slice(0, 3 - tasks.length).map(jayTodayStory)
  ].join('') || '<p class="jay-note">Nothing on deck yet.</p>';
  const news = headlines.length ? `<div class="jay-news-grid">${headlines.map(jayTodayStory).join('')}</div>` : '';
  return `${date !== today ? '<p class="jay-status">Today’s edition is pending. Forecast below is from the previous edition.</p>' : ''}
    <div class="jay-brief">
      ${jayTodaySection('Albion Park weather', jayTodayWeather(weather), 'jay-weather')}
      ${jayTodaySection('On Deck', onDeck, 'jay-agenda')}
    </div>
    ${jayTodaySection('The Headlines', news, 'jay-news')}
    <div class="jay-features">
      ${jayTodaySection('One for Jay', pick ? jayTodayStory(pick) : '', 'jay-pick')}
      ${jayTodaySection('A Moment at Home', home ? grindReflectiveText(home) : '', 'jay-home')}
    </div>
    ${jayTodaySection('Today’s Quote', quote?.text ? grindReflectiveText(quote.text, quote.author, quote.url) : '', 'grind-quote')}
    ${jayTodaySection('The Last Sip', grindPuzzleHtml(puzzle), 'jay-puzzle')}`;
}

async function openJayToday() {
  showModal(`<div class="jay-paper">
    <nav class="jay-reader-nav" aria-label="Newsletter navigation">
      <button class="jay-back" type="button" onclick="closeModal()">← SideQuest</button>
      <button class="jay-back" type="button" onclick="openGrindReflections()">Reflections</button>
    </nav>
    <header class="jay-masthead">
      <h2>The Jaily Grind</h2>
      <p class="jay-date"></p>
      <img src="/jay-today-masthead.webp" alt="" width="1280" height="427" fetchpriority="high">
    </header>
    <div class="jay-edition" aria-busy="true"><p role="status">Opening your edition…</p></div>
  </div>`);
  const panel = document.querySelector('#modal .jay-edition');
  const paper = panel.closest('.jay-paper');
  paper.querySelector('.jay-back').focus();
  try {
    const response = await fetch('/api/jay-today', {cache: 'no-store'});
    if (!response.ok) throw Error(response.status === 401 ? 'Sign in again to read The Jaily Grind.' : 'The Jaily Grind is temporarily unavailable.');
    const result = await response.json();
    paper.querySelector('.jay-date').textContent = jayTodayDateLabel(result.issue?.edition_date || result.today);
    panel.innerHTML = jayTodayIssue(result);
    bindGrindPuzzle(panel, result.issue?.edition?.puzzle);
  } catch (error) {
    panel.textContent = error.message || 'The Jaily Grind is temporarily unavailable.';
  } finally {
    panel.setAttribute('aria-busy', 'false');
  }
}

const renderWithoutJayToday = render;
render = () => {
  renderWithoutJayToday();
  if (tab === 'more') {
    document.querySelector('#app')?.insertAdjacentHTML('beforeend',
      '<div class="card"><button class="ghost" type="button" onclick="openGrindReflections()">Reflections</button></div>');
  }
  if (tab !== 'today') return;
  const anchor = document.querySelector('#app .quiet-sync') || document.querySelector('#app .top');
  anchor?.insertAdjacentHTML('afterend', `<button class="card jay-tile" type="button" onclick="openJayToday()">
    <span><strong>The Jaily Grind</strong><small>Weather, headlines and what’s on today</small></span>
    <span aria-hidden="true">→</span></button>`);
};
