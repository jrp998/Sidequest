function jayTodayLink(label, url) {
  if (typeof url !== 'string') return '';
  try {
    if (new URL(url).protocol !== 'https:') return '';
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
  } catch {
    return '';
  }
}

function jayTodayHeadlinePhoto(image) {
  if (typeof image?.url !== 'string') return '';
  try {
    const url = new URL(image.url);
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    return `<figure class="jay-headline-image">
      <img src="${esc(url.href)}" alt="${esc(image.alt || '')}" width="240" height="160"
        loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.closest('figure').hidden=true">
      ${image.credit ? `<figcaption>${jayTodayLink(image.credit, image.sourceUrl) || esc(image.credit)}</figcaption>` : ''}
    </figure>`;
  } catch {
    return '';
  }
}

function jayTodayStory(story, lead = false, saveable = false) {
  const access = story.access === 'paywalled' ? '<span class="jay-access">Subscription</span>' : '';
  const link = jayTodayLink(story.source || 'Read more', story.url);
  const saveButton = saveable === true ? grindReadButton(story) : '';
  return `<article class="jay-story"><h4>${esc(story.title)}</h4>
    ${lead === true ? jayTodayHeadlinePhoto(story.image) : ''}
    <p>${esc(story.summary)}</p>
    <div class="jay-byline">${saveButton ? `<span class="jay-source-inline">${link}${saveButton}</span>` : link}${access}</div></article>`;
}

function jayTodayDateLabel(date) {
  return new Intl.DateTimeFormat('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney'
  }).format(new Date(date + 'T12:00:00Z'));
}

function jayTodayCondition(code, night) {
  if(!Number.isFinite(code))return ['','Condition unavailable'];
  if (code === 0) return night ? ['🌙', 'Clear night'] : ['☀️', 'Sunny'];
  if (code === 1 || code === 2) return night ? ['☁️', 'Partly cloudy at night'] : ['🌤️', 'Partly sunny'];
  if (code === 3) return ['☁️', night ? 'Cloudy at night' : 'Cloudy'];
  if (code === 45 || code === 48) return ['🌫️', night ? 'Fog at night' : 'Fog'];
  if (code >= 95) return ['⛈️', night ? 'Thunderstorms at night' : 'Thunderstorms'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86)
    return ['🌨️', night ? 'Snow at night' : 'Snow'];
  if (code >= 51) return ['🌧️', night ? 'Rain at night' : 'Rain'];
  return night ? ['🌙', 'Night'] : ['', 'Condition unavailable'];
}

function jayTodayHourIcon(hour) {
  const [icon, label] = jayTodayCondition(hour.code, hour.night);
  return `<span class="jay-hour-icon" role="img" aria-label="${label}" title="${label}">
    ${icon || '–'}${hour.night && icon !== '🌙' ? '<small aria-hidden="true">🌙</small>' : ''}</span>`;
}

function jayTodayCurrentHour(now = new Date()) {
  return Number(new Intl.DateTimeFormat('en-AU', {
    timeZone: 'Australia/Sydney', hour: 'numeric', hourCycle: 'h23'
  }).formatToParts(now).find(part => part.type === 'hour').value);
}

function jayTodayTileHour(time) {
  const twelve = /^(1[0-2]|0?[1-9])(?::00)?\s*([ap])\.?m\.?$/i.exec(String(time).trim());
  if (twelve) return Number(twelve[1]) % 12 + (twelve[2].toLowerCase() === 'p' ? 12 : 0);
  const twentyFour = /^([01]?\d|2[0-3]):00$/.exec(String(time).trim());
  return twentyFour ? Number(twentyFour[1]) : null;
}

function jayTodayHourStrip(hours, source = '') {
  const now = jayTodayCurrentHour();
  return `<ul class="jay-hours" aria-label="Hourly forecast" tabindex="0">
    ${hours.map(hour => {
      const index = jayTodayTileHour(hour.time);
      const current = index === now;
      const label = index == null ? hour.time : (index % 12 || 12) + (index < 12 ? ' am' : ' pm');
      const temp=compactJayTemp(hour.temperature);
      return `<li${hour.night ? ' class="jay-hour-night"' : ''}${index == null ? '' : ` data-hour="${index}"`}
        ${current ? 'aria-current="time"' : ''}>
      <span class="jay-hour-time">${current ? 'Now' : esc(label)}</span>${jayTodayHourIcon(hour)}<strong>${esc(temp)}</strong>
      <span class="jay-hour-extra jay-hour-amount">${esc(hour.amount ?? '–')}</span>
      <span class="jay-hour-extra jay-note">${hour.rain == null ? '–' : esc(hour.rain) + ' rain'}</span>
      <span class="jay-hour-extra jay-hour-wind">${hour.wind ? `<span aria-hidden="true">≋</span> <span class="jay-visually-hidden">Wind </span>${esc(hour.wind)}` : '–'}</span>
    </li>`;
    }).join('')}</ul>${source}`;
}

function centerJayTodayHour(panel) {
  const strip = panel.querySelector('.jay-hours');
  if (!strip) return;
  const now = jayTodayCurrentHour();
  const tile = strip.querySelector('[aria-current="time"]') ||
    Array.from(strip.querySelectorAll('[data-hour]')).reduce((closest, candidate) =>
      !closest || Math.abs(Number(candidate.dataset.hour) - now) < Math.abs(Number(closest.dataset.hour) - now)
        ? candidate : closest, null);
  if (!tile) return;
  const bounds = tile.getBoundingClientRect();
  strip.scrollLeft += bounds.left + bounds.width / 2 - strip.getBoundingClientRect().left - strip.clientWidth / 2;
}

function compactJayTemp(value){
  const m=String(value??'').trim().match(/^(-?\d+(?:\.\d+)?)(?:\s*°C?)?$/i);
  return m?Math.round(Number(m[1]))+'°':'–';
}

function jayWeatherAtGlance(weather) {
  const summary = typeof weather.summary === 'string' ? weather.summary : '';
  const low = weather.low ?? summary.match(/(-?\d+(?:\.\d+)?\s*°C?)\s+low\b/i)?.[1];
  const high = weather.high ?? summary.match(/(-?\d+(?:\.\d+)?\s*°C?)\s+high\b/i)?.[1];
  return `<span class="jay-weather-range" aria-label="Low ${esc(compactJayTemp(low))}, high ${esc(compactJayTemp(high))}">${esc(compactJayTemp(low))}–${esc(compactJayTemp(high))}</span>`;
}

function jayWeatherExtra(weather){
  if(!weather)return '';
  const rain=weather.rainWindow??(typeof weather.summary==='string'?weather.summary.match(/(?:main )?rain window\s*[:–—]?\s*([^·|]+)/i)?.[1]?.trim():null);
  return `<div class="jay-weather-extra jay-weather-extra-summary">${rain?`<span>${esc(rain)}</span>`:''}${weather.total?`<span>${esc(weather.total)} forecast rain</span>`:''}${weather.outlook?`<span>${esc(weather.outlook)}</span>`:''}</div>`;
}

const jayTodayHourlySource = 'https://open-meteo.com/en/docs';

function jayTodayWeatherSources(weather) {
  const source = weather?.source || 'Forecast source';
  const combined = /Bureau of Meteorology.*Open-Meteo/i.test(source);
  const primary = jayTodayLink(combined ? 'Bureau of Meteorology · Daily forecast' : source, weather?.url);
  const hourly = combined && weather?.hourly === true
    ? jayTodayLink('Open-Meteo · Hourly forecast', jayTodayHourlySource) : '';
  return `<details class="jay-weather-sources"${primary || hourly ? '' : ' hidden'}>
    <summary aria-label="Weather sources" title="Weather sources">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 11v5m0-8h.01"/>
      </svg>
    </summary>
    <div class="jay-weather-source-links">
      <strong>Weather sources</strong>
      ${primary}${hourly}
    </div>
  </details>`;
}

function jayWeatherDaysHtml(daily,date){
  if(!Array.isArray(daily?.time))return '<p class="jay-note">The next two days are unavailable.</p>';
  const fmt=(n,suffix,round=true)=>Number.isFinite(n)?(round?Math.round(n):n.toFixed(1))+suffix:'–';
  return [1,2].map(offset=>{
    const day=new Date(Date.parse(date+'T12:00Z')+offset*86400000).toISOString().slice(0,10),i=daily.time.indexOf(day);
    const label=new Intl.DateTimeFormat('en-AU',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(day+'T12:00Z'));
    if(i<0)return `<article class="jay-next-day"><strong>${esc(label)}</strong><small>Forecast unavailable</small></article>`;
    const [symbol,condition]=jayTodayCondition(daily.weather_code?.[i],false);
    return `<article class="jay-next-day"><strong>${offset===1?'Tomorrow':'Following day'} <small>${esc(label)}</small></strong><div class="jay-next-temp"><span role="img" aria-label="${esc(condition)}" title="${esc(condition)}">${symbol||'–'}</span><b>${fmt(daily.temperature_2m_min?.[i],'°')}–${fmt(daily.temperature_2m_max?.[i],'°')}</b></div><div class="jay-next-stats"><span>Peak rain chance <b>${fmt(daily.precipitation_probability_max?.[i],'%')}</b></span><span>Rain <b>${fmt(daily.precipitation_sum?.[i],' mm',false)}</b></span><span>Max wind <b>${fmt(daily.wind_speed_10m_max?.[i],' km/h')}</b></span></div></article>`;
  }).join('');
}

function jayTodayWeather(weather) {
  const hourly = weather?.hourly === true && Array.isArray(weather.hours) && weather.hours.length;
  return `<section class="jay-section jay-weather">
    <header class="jay-weather-header">
      <h3>Albion Park weather</h3>
      <button class="jay-weather-toggle" type="button" aria-expanded="false">Details <span aria-hidden="true">⌄</span></button>
      ${jayTodayWeatherSources(weather)}
    </header>
    <div class="jay-weather-summary-row"><div class="jay-live-glance">${weather?jayWeatherAtGlance(weather):''}</div><div class="jay-weather-tabs" role="group" aria-label="Forecast range"><button type="button" data-weather-tab="today" aria-pressed="true">Today</button><button type="button" data-weather-tab="next" aria-pressed="false">Next 2 days</button></div></div>
    <div class="jay-weather-today">
      <div class="jay-hourly">${hourly ? jayTodayHourStrip(weather.hours) : '<p class="jay-note" role="status">Loading hourly forecast…</p>'}</div>
      <p class="jay-weather-key" hidden>Rain amount · rain chance · wind</p>
      ${jayWeatherExtra(weather)}
    </div>
    <div class="jay-weather-next" hidden><div class="jay-next-grid"><p class="jay-note" role="status">Loading the next two days…</p></div></div>
  </section>`;
}

function jayBindWeather(panel){
  const weather=panel.querySelector('.jay-weather');if(!weather||weather.dataset.bound)return;
  weather.dataset.bound='yes';const tabs=[...weather.querySelectorAll('[data-weather-tab]')],today=weather.querySelector('.jay-weather-today'),next=weather.querySelector('.jay-weather-next'),toggle=weather.querySelector('.jay-weather-toggle');
  tabs.forEach(button=>button.addEventListener('click',()=>{
    const showNext=button.dataset.weatherTab==='next';tabs.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));today.hidden=showNext;next.hidden=!showNext;toggle.hidden=showNext;weather.classList.toggle('jay-show-next',showNext);
    if(!showNext)centerJayTodayHour(panel);
  }));
  toggle.addEventListener('click',()=>{
    const expand=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(expand));toggle.textContent=expand?'Details ⌃':'Details ⌄';weather.classList.toggle('jay-weather-expanded',expand);weather.querySelector('.jay-weather-key').hidden=!expand;
    panel.classList.toggle('jay-weather-expanded',expand);centerJayTodayHour(panel);
  });
}

function jayLiveGlance(forecast,date){
  const d=forecast.daily||{},i=d.time?.indexOf(date)??-1;
  return i<0?'':jayWeatherAtGlance({low:d.temperature_2m_min?.[i],high:d.temperature_2m_max?.[i]});
}

function jayTodayHourlyValues(hourly, date) {
  const format = (value, unit) => Number.isFinite(value) ? value + unit : null;
  const compass = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  return hourly.time.flatMap((time, index) => {
    const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):00$/.exec(time);
    if (!match || match[1] !== date) return [];
    const hour = Number(match[2]);
    // Open-Meteo reports precipitation for the hour ending at each timestamp.
    // The tile labels the beginning of that hour.
    const nowCode = hourly.weather_code?.[index];
    const nextCode = hourly.weather_code?.[index+1];
    const wind = hourly.wind_speed_10m?.[index];
    const degrees = hourly.wind_direction_10m?.[index];
    const direction = wind > 0 && Number.isFinite(degrees)
      ? compass[(Math.round(degrees / 22.5) % 16 + 16) % 16] + ' ' : '';
    return [{
      time: (hour % 12 || 12) + (hour < 12 ? ' am' : ' pm'),
      temperature: format(hourly.temperature_2m?.[index], '°C'),
      rain: format(hourly.precipitation_probability?.[index + 1], '%'),
      amount: format(hourly.precipitation?.[index + 1], ' mm'),
      code: nextCode >= 51 || nowCode >= 51 ? nextCode ?? nowCode : nowCode,
      night: hourly.is_day?.[index] === 0,
      wind: Number.isFinite(wind) ? direction + Math.round(wind) + ' km/h' : null
    }];
  });
}

async function fetchSideQuestWeather() {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: '-34.57', longitude: '150.78', timezone: 'Australia/Sydney',
    current: 'temperature_2m,wind_speed_10m,weather_code,is_day',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,precipitation_probability_max,weather_code',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,is_day,wind_speed_10m,wind_direction_10m',
    wind_speed_unit: 'kmh', forecast_days: '3'
  });
  const response = await fetch(url, {signal: AbortSignal.timeout(8000)});
  if (!response.ok) throw Error('Weather unavailable');
  return response.json();
}

async function loadJayTodayHourly(panel, date) {
  const container = panel.querySelector('.jay-hourly');
  if (!container) return;
  jayBindWeather(panel);
  const next=panel.querySelector('.jay-next-grid');
  try {
    const forecast = await fetchSideQuestWeather();
    if(!panel.isConnected)return;
    const summary = panel.querySelector('.sidequest-weather-summary');
    if (summary) summary.innerHTML = sideQuestWeatherSummary(forecast, date);
    if(next)next.innerHTML=jayWeatherDaysHtml(forecast.daily,date);
    const glance=panel.querySelector('.jay-live-glance');if(glance){const range=jayLiveGlance(forecast,date);if(range)glance.innerHTML=range;}
    const sources=panel.querySelector('.jay-weather-sources'),hourlyLink=jayTodayLink('Open-Meteo · Hourly and 3-day forecast',jayTodayHourlySource);
    if(sources){const links=sources.querySelector('.jay-weather-source-links');if(![...links.querySelectorAll('a')].some(link=>link.href===jayTodayHourlySource))links.insertAdjacentHTML('beforeend',hourlyLink);sources.hidden=false;}
    const hours=Array.isArray(forecast.hourly?.time)?jayTodayHourlyValues(forecast.hourly,date):[];
    if(hours.length){container.innerHTML=jayTodayHourStrip(hours,sources?'':`<div class="jay-byline">${hourlyLink}</div>`);centerJayTodayHour(panel)}
    else if(!container.querySelector('.jay-hours'))container.innerHTML='<p class="jay-note" role="status">Hourly forecast temporarily unavailable.</p>';
  } catch {
    const loading=container.querySelector('[role="status"]');
    if(loading)loading.textContent='Hourly forecast temporarily unavailable.';
    if(next)next.innerHTML='<p class="jay-note">The next two days are temporarily unavailable.</p><button type="button" class="jay-weather-toggle" data-weather-retry>Try again</button>';
    next?.querySelector('[data-weather-retry]')?.addEventListener('click',()=>loadJayTodayHourly(panel,date),{once:true});
  }
}

function jayTodaySection(title, content, sectionClass) {
  return content ? `<section class="jay-section ${sectionClass}"><h3>${title}</h3>${content}</section>` : '';
}

function jayTodayAssignedTask(task, date) {
  return !task.done && (task.planned === date ||
    (task.today && (task.todayReviewedOn || task.todaySelectedOn) === date));
}

function jayTodayIssue({today, issue}) {
  if (!issue) return '<p class="jay-status">Today’s edition is pending. Check back shortly.</p>' +
    jayTodayWeather(null)+jayTodaySection('The Last Sip',grindPuzzleSetHtml(grindEditionPuzzles(null,today)),'jay-puzzle');
  const {edition_date: date, edition} = issue;
  const {weather, events = [], headlines = [], pick, picks, home, quote} = edition;
  const entries = date === today ? events.slice(0, 3) : [];
  const tasks = data.tasks.filter(task => jayTodayAssignedTask(task, today))
    .slice(0, Math.max(0, 3 - Math.min(entries.length, 1)));
  const onDeck = [
    ...tasks.map(task => `<p><strong>${esc(task.title)}</strong> <span class="jay-note">· SideQuest task</span></p>`),
    ...entries.slice(0, 3 - tasks.length).map(jayTodayStory)
  ].join('') || '<p class="jay-note">Nothing on deck yet.</p>';
  const news = headlines.length
    ? `<div class="jay-news-grid">${headlines.map((story, index) => jayTodayStory(story, index === 0, true)).join('')}</div>` : '';
  const personal = (Array.isArray(picks) && picks.length ? picks : [pick])
    .filter(Boolean).map(story => jayTodayStory(story, false, true)).join('');
  return `${date !== today ? '<p class="jay-status">Today’s edition is pending. The hourly forecast is for today.</p>' : ''}
    <div class="jay-brief">
      ${jayTodayWeather(date === today ? weather : null)}
      ${jayTodaySection('On Deck', onDeck, 'jay-agenda')}
    </div>
    ${jayTodaySection('The Headlines', news, 'jay-news')}
    <div class="jay-features">
      ${jayTodaySection('For Jay', personal, 'jay-pick')}
      ${jayTodaySection('A Moment at Home', home ? grindReflectiveText(home) : '', 'jay-home')}
    </div>
    ${jayTodaySection('Mason, lately', grindMasonLately(), 'jay-mason')}
    ${jayTodaySection('Today’s Quote', quote?.text ? grindReflectiveText(quote.text, quote.author, quote.url) : '', 'grind-quote')}
    ${jayTodaySection('The Last Sip', grindPuzzleSetHtml(grindEditionPuzzles(edition,date)), 'jay-puzzle')}`;
}

async function openJayToday() {
  showModal(`<div class="jay-paper">
    <nav class="jay-reader-nav" aria-label="Newsletter navigation">
      <button class="jay-back" type="button" onclick="closeModal()">← SideQuest</button>
      <button class="jay-back" type="button" onclick="openGrindReflections()">Reflections</button>
    </nav>
    <header class="jay-masthead">
      <h2 class="jay-masthead-title">The Jayly Grind</h2>
      <div class="jay-masthead-art"><img src="/jaylie-grind-blue-masthead.webp" alt="" width="1350" height="450" fetchpriority="high"></div>
      <p class="jay-date"></p>
    </header>
    <div class="grind-edition-tools">
      <button class="grind-tool grind-toolbar-icon grind-listen" type="button" aria-label="Listen to the edition"
        aria-pressed="false" title="Listen to the edition" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>
        </svg>
      </button>
      <button class="grind-tool grind-toolbar-icon" type="button" aria-label="Saved reads" title="Saved reads"
        onclick="openGrindSavedReads()">${grindBookmarkGlyph}</button>
      <button class="grind-tool grind-toolbar-icon grind-push" type="button" aria-label="Edition alerts"
        aria-pressed="false" title="Turn on edition alerts" hidden>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9m-8 12a2 2 0 0 0 4 0"/>
          <path class="grind-bell-muted" d="m4 4 16 16"/>
        </svg>
      </button>
      <span class="jay-note grind-listen-status" role="status"></span>
      <span class="jay-note grind-push-status" role="status"></span>
    </div>
    <div class="jay-edition" aria-busy="true"><p role="status">Opening your edition…</p></div>
  </div>`);
  const panel = document.querySelector('#modal .jay-edition');
  const paper = panel.closest('.jay-paper');
  paper.querySelector('.jay-back').focus();
  bindGrindPush(paper);
  try {
    const response = await fetch('/api/jay-today', {cache: 'no-store'});
    if (!response.ok) throw Error(response.status === 401 ? 'Sign in again to read The Jayly Grind.' : 'The Jayly Grind is temporarily unavailable.');
    const result = await response.json();
    paper.querySelector('.jay-date').textContent = jayTodayDateLabel(result.issue?.edition_date || result.today);
    panel.innerHTML = jayTodayIssue(result);
    bindGrindListen(paper, result.issue?.edition);
    centerJayTodayHour(panel);
    loadJayTodayHourly(panel, result.today);
    const puzzleDate=result.issue?.edition_date||result.today;
    bindGrindPuzzleSet(panel,grindEditionPuzzles(result.issue?.edition,puzzleDate),puzzleDate);
  } catch (error) {
    panel.textContent = error.message || 'The Jayly Grind is temporarily unavailable.';
  } finally {
    panel.setAttribute('aria-busy', 'false');
  }
}

const renderWithoutJayToday = render;
render = () => {
  renderWithoutJayToday();
  const url = new URL(location.href);
  if (ready && !preview && url.searchParams.get('edition') === 'today') {
    url.searchParams.delete('edition');
    history.replaceState(history.state, '', url);
    openJayToday();
  }
  if (tab === 'more') {
    document.querySelector('#app')?.insertAdjacentHTML('beforeend',
      '<div class="card"><button class="ghost" type="button" onclick="openGrindReflections()">Reflections</button></div>');
  }
  if (tab !== 'today') return;
  const anchor = document.querySelector('#app .top + .quiet-sync') || document.querySelector('#app .top');
  anchor?.insertAdjacentHTML('afterend', `<button class="card jay-tile jay-tile-editorial" type="button" onclick="openJayToday()">
    <span class="jay-tile-copy"><strong>The Jayly Grind</strong><small>Your daily edition <span aria-hidden="true">›</span></small></span></button>`);
};
