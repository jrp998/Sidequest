// Compact app chrome and system-aware appearance.
const systemAppearance=window.matchMedia('(prefers-color-scheme: dark)');
function applyAppearance(){const mode=data.settings.appearance||'system';document.body.classList.toggle('dark',mode==='dark'||mode==='system'&&systemAppearance.matches);const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=document.body.classList.contains('dark')?'#101d31':'#f7f9fc'}
function appearancePanel(){const selected=data.settings.appearance||'system';showModal(`<h2>Appearance</h2><p class="muted">System follows your device’s light and dark setting.</p><div class="actions">${[['system','System'],['light','Light'],['dark','Dark']].map(([key,name])=>`<button class="${selected===key?'btn':'ghost'}" aria-pressed="${selected===key}" onclick="data.settings.appearance='${key}';save();appearancePanel()">${name}</button>`).join('')}</div><button class="ghost" onclick="closeModal()">Back</button>`)}
systemAppearance.addEventListener('change',applyAppearance);
function compactWeather() {
  showModal(`<h2>Weather</h2><div class="sidequest-weather">
    <div class="sidequest-weather-summary"></div>
    ${jayTodayWeather(null)}
  </div><button class="ghost" type="button" onclick="closeModal()">Back</button>`);
  const panel = document.querySelector('#modal .sidequest-weather');
  if (panel) loadJayTodayHourly(panel, sydneyEditionDate());
}
const chromeIcon=path=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
const weatherIcon=chromeIcon('<path d="M12 3v2M4 11H2M5 4l1.5 1.5M19 4l-1.5 1.5"/><path d="M8 14a5 5 0 1 1 9-4"/><path d="M8 20h11a3 3 0 0 0 0-6h-.5a4.5 4.5 0 0 0-8.6-1.2A3.6 3.6 0 0 0 8 20Z"/>');
const compactRender=render;
render=()=>{compactRender();applyAppearance();const top=document.querySelector('#app .top');if(!top)return;top.innerHTML=`<div class="compact-brand">SideQuest</div><div class="compact-tools"><button class="icon-control" aria-label="Weather in Albion Park" title="Weather" onclick="compactWeather()">${weatherIcon}</button><button class="btn compact-capture" onclick="quickTaskAdd()">+ Add</button></div>`;document.querySelector('#app .weather-panel')?.remove();const shortcuts=[...document.querySelectorAll('#app .gg-launch')];if(shortcuts.length){const row=document.createElement('div');row.className='compact-shortcuts';shortcuts[0].before(row);shortcuts.forEach(button=>row.append(button))}if(tab==='more'){const oldDark=document.querySelector('#app input[onchange*="setting(\'dark\'"]');oldDark?.closest('label')?.remove();top.insertAdjacentHTML('afterend',`<section class="card"><h3>Tools</h3><div class="actions"><button class="ghost" onclick="findAnything()">Search everything</button><button class="ghost" onclick="reviewInbox()">Inbox · ${data.inbox?.length||0}</button><button class="ghost" onclick="appearancePanel()">Appearance</button></div><p class="tiny">Inbox holds captures until you turn them into tasks or Lab ideas.</p></section>`)}};
