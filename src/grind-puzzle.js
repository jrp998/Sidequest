function grindLadder(puzzle) {
  const words = Array.isArray(puzzle.words) ? puzzle.words : [];
  const length = words[0]?.length;
  if (words.length < 3 || words.length > 8 || !words.every(word =>
    typeof word === 'string' && /^[A-Za-z]{3,7}$/.test(word) && word.length === length
  )) return '';
  const rows = words.map((word, index) => {
    const end = index === 0 || index === words.length - 1;
    return end ? `<li><strong>${esc(word.toUpperCase())}</strong></li>`
      : `<li><input name="step" maxlength="${length}" required pattern="[a-zA-Z]{${length}}" autocomplete="off" autocapitalize="characters" aria-label="Intermediate word ${index}"></li>`;
  });
  return `<ol class="grind-ladder">${rows.join('')}</ol>`;
}

function grindLogic(puzzle) {
  if (!Array.isArray(puzzle.choices) || puzzle.choices.length < 2 || puzzle.choices.length > 6 ||
      !puzzle.choices.every(choice => typeof choice === 'string') || !Number.isInteger(puzzle.correct) ||
      puzzle.correct < 0 || puzzle.correct >= puzzle.choices.length) return '';
  return `<div class="grind-choices">${puzzle.choices.map((choice,index) =>
    `<label><input type="radio" name="choice" value="${index}" required> <span>${esc(choice)}</span></label>`).join('')}</div>`;
}

function grindCrossword(puzzle) {
  const rows = puzzle.rows;
  if (!Array.isArray(rows) || rows.length < 3 || rows.length > 7 ||
      !rows.every(row => typeof row === 'string' && /^[A-Z.]{3,7}$/.test(row) && row.length === rows[0].length) ||
      !Array.isArray(puzzle.clues) || !puzzle.clues.length || puzzle.clues.length > 20 ||
      !puzzle.clues.every(clue => typeof clue === 'string')) return '';
  let number = 0;
  const markup = rows.flatMap((row,y) => [...row].map((letter,x) => {
    if (letter === '.') return '<span class="grind-block" aria-hidden="true"></span>';
    const across = (!x || row[x-1] === '.') && /[A-Z]/.test(row[x+1] || '');
    const down = (!y || rows[y-1][x] === '.') && /[A-Z]/.test(rows[y+1]?.[x] || '');
    const clue = across || down ? ++number : '';
    return `<label>${clue ? `<span aria-hidden="true">${clue}</span>` : ''}
      <input name="cell" maxlength="1" pattern="[A-Za-z]" required autocomplete="off" autocapitalize="characters"
        aria-label="Row ${y+1}, column ${x+1}${clue ? ', clue ' + clue : ''}"></label>`;
  }));
  return `<div class="grind-crossword" style="--columns:${rows[0].length}">${markup.join('')}</div>
    <ul class="grind-clues">${puzzle.clues.map(clue => `<li>${esc(clue)}</li>`).join('')}</ul>`;
}

function grindPuzzleHtml(puzzle) {
  if (!puzzle?.question) return '';
  const layouts = {
    ladder: grindLadder, logic: grindLogic, crossword: grindCrossword
  };
  if(['sudoku','slide','groups'].includes(puzzle.type))return '<p class="jay-puzzle-question">'+esc(puzzle.question)+'</p>'+grindMiniGameHtml(puzzle);
  const game = Object.hasOwn(layouts,puzzle.type) ? layouts[puzzle.type](puzzle) : '';
  return `<p class="jay-puzzle-question">${esc(puzzle.question)}</p>
    ${game ? `<form class="grind-game">${game}
      <button class="grind-bookmark" type="submit">Check answer</button>
      <p class="grind-game-status" role="status"></p>
    </form>` : ''}
    ${puzzle.answer ? `<details><summary>Reveal answer</summary><p>${esc(puzzle.answer)}</p></details>` : ''}${!game&&puzzle.type==='riddle'?'<button type="button" class="grind-bookmark" data-mark-solved>I solved it</button>':''}`;
}

const grindPuzzleLabels={logic:['Logic','◈'],ladder:['Word ladder','↕'],crossword:['Crossword','▦'],riddle:['Riddle','?'],sudoku:['Sudoku','#'],slide:['Sliding tiles','▧'],groups:['Four of a kind','◫']};
function grindEditionPuzzles(edition,date=sydneyEditionDate()) {
  const allowed=['logic','ladder','crossword','riddle'];
  const puzzles=Array.isArray(edition?.puzzles)?edition.puzzles.filter(p=>allowed.includes(p?.type)&&typeof p.question==='string'&&p.question.trim()).slice(0,3):[];
  if(!puzzles.length&&edition?.puzzle?.question){const p=edition.puzzle;if(!p.type||allowed.includes(p.type))puzzles.push({...p,type:p.type||'riddle'})}
  return [...puzzles,...makeGrindGames(date)];
}

function grindPuzzleSetHtml(puzzles) {
  return `<div class="grind-puzzle-set" role="group" aria-roledescription="carousel" aria-label="Daily puzzles">
    <div class="grind-puzzle-toolbar"><strong>Daily puzzles</strong><span class="grind-progress" aria-live="polite">0 of ${puzzles.length} solved</span></div>
    <div class="grind-puzzle-tabs" role="group" aria-label="Choose a puzzle">
      ${puzzles.map((p,i)=>`<button type="button" data-puzzle-index="${i}" aria-pressed="${i===0}" aria-label="${esc(grindPuzzleLabels[p.type]?.[0]||'Puzzle')}"><span aria-hidden="true">${grindPuzzleLabels[p.type]?.[1]||'◇'}</span><small>${esc(grindPuzzleLabels[p.type]?.[0]||'Puzzle')}</small><b class="grind-tab-check" hidden>✓</b></button>`).join('')}
    </div>
    <div class="grind-puzzle-track" tabindex="0" role="group" aria-label="Swipe or use the arrow keys to change puzzles">
      ${puzzles.map((puzzle,index)=>`<div class="grind-puzzle-slide" role="group" aria-label="Puzzle ${index+1} of ${puzzles.length}"${index?' inert aria-hidden="true"':''}><div class="grind-puzzle-card"><h4>${esc(grindPuzzleLabels[puzzle.type]?.[0]||'Puzzle')}</h4>${grindPuzzleHtml(puzzle)}</div></div>`).join('')}
    </div>
    <div class="grind-puzzle-nav"><button type="button" data-puzzle-step="-1" aria-label="Previous puzzle" disabled>←</button><span class="grind-puzzle-count" aria-live="polite">1 of ${puzzles.length}</span><button type="button" data-puzzle-step="1" aria-label="Next puzzle" ${puzzles.length<2?'disabled':''}>→</button></div>
  </div>`;
}

function bindGrindPuzzleSet(panel,puzzles,date=sydneyEditionDate()) {
  const track=panel.querySelector('.grind-puzzle-track');if(!track)return;
  const slides=[...track.children],count=panel.querySelector('.grind-puzzle-count'),progress=panel.querySelector('.grind-progress'),buttons=[...panel.querySelectorAll('[data-puzzle-step]')],tabs=[...panel.querySelectorAll('[data-puzzle-index]')],completed=new Set();let active=0,scrollTarget=null;
  function height(){if(slides[active])track.style.height=Math.ceil(slides[active].getBoundingClientRect().height+2)+'px'}
  function progressUpdate(i,done){if(done)completed.add(i);else completed.delete(i);tabs[i].querySelector('.grind-tab-check').hidden=!done;tabs[i].classList.toggle('is-solved',done);progress.textContent=completed.size+' of '+slides.length+' solved';height()}
  function update(index){active=index;count.textContent=`${active+1} of ${slides.length}`;slides.forEach((slide,i)=>{slide.inert=i!==active;slide.setAttribute('aria-hidden',String(i!==active));tabs[i].setAttribute('aria-pressed',String(i===active))});buttons[0].disabled=active===0;buttons[1].disabled=active===slides.length-1;const t=tabs[active];if(t){const r=t.getBoundingClientRect(),p=t.parentElement.getBoundingClientRect();if(r.left<p.left||r.right>p.right)t.parentElement.scrollLeft+=r.left-p.left-p.width/2+r.width/2}height()}
  function show(i){const n=Math.max(0,Math.min(slides.length-1,i));scrollTarget=n===active?null:n;track.scrollLeft=n*track.clientWidth;update(n)}
  track.addEventListener('scroll',()=>{if(!track.clientWidth)return;const i=Math.max(0,Math.min(slides.length-1,Math.round(track.scrollLeft/track.clientWidth)));if(scrollTarget!==null){if(i!==scrollTarget)return;scrollTarget=null;}if(i!==active)update(i)},{passive:true});
  for(const event of ['touchstart','pointerdown','wheel'])track.addEventListener(event,()=>{scrollTarget=null},{passive:true});
  buttons.forEach(b=>b.addEventListener('click',()=>show(active+Number(b.dataset.puzzleStep))));
  tabs.forEach((b,i)=>b.addEventListener('click',()=>show(i)));
  track.addEventListener('keydown',e=>{if(e.target!==track||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();show(active+(e.key==='ArrowLeft'?-1:1))});
  slides.forEach((slide,i)=>{const p=puzzles[i],report=done=>progressUpdate(i,done);if(['sudoku','slide','groups'].includes(p.type))bindGrindMiniGame(slide,p,date,report);else bindGrindPuzzle(slide,p,date,report)});
  if(typeof ResizeObserver==='function'){const ro=new ResizeObserver(()=>{if(track.isConnected)height()});slides.forEach(s=>ro.observe(s))}
  update(0);
}

function bindGrindPuzzle(panel,puzzle,date,onSolved=()=>{}) {
  const saved=grindGameRead(date,puzzle,{done:false,fields:[]}),mark=panel.querySelector('[data-mark-solved]');
  onSolved(!!saved.done);
  if(mark){mark.textContent=saved.done?'Solved ✓':'I solved it';mark.addEventListener('click',()=>{saved.done=!saved.done;grindGameSave(date,puzzle,saved);onSolved(saved.done);mark.textContent=saved.done?'Solved ✓':'I solved it'})}
  const form=panel.querySelector('.grind-game');if(!form)return;
  const inputs=[...form.querySelectorAll('input')];
  if(Array.isArray(saved.fields))inputs.forEach((el,i)=>{const v=saved.fields[i];if(el.type==='radio')el.checked=v===true;else if(typeof v==='string')el.value=v.slice(0,el.maxLength>0?el.maxLength:30)});
  function remember(){saved.fields=inputs.map(el=>el.type==='radio'?el.checked:el.value);grindGameSave(date,puzzle,saved)}
  form.addEventListener('input',()=>{saved.done=false;remember();onSolved(false);form.querySelector('.grind-game-status').textContent=''});
  if(saved.done)form.querySelector('.grind-game-status').textContent='Correct!';

  form.addEventListener('submit', event => {
    event.preventDefault();
    const entries = new FormData(form);
    let correct = false;
    if (puzzle.type === 'ladder') {
      correct = entries.getAll('step').map(word => word.toUpperCase()).join(' ') ===
        puzzle.words.slice(1,-1).map(word => word.toUpperCase()).join(' ');
    } else if (puzzle.type === 'logic') {
      correct = entries.get('choice') === String(puzzle.correct);
    } else if (puzzle.type === 'crossword') {
      correct = entries.getAll('cell').join('').toUpperCase() === puzzle.rows.join('').replaceAll('.', '');
    }
    saved.done=correct;remember();onSolved(correct);
    form.querySelector('.grind-game-status').textContent = correct ? 'Correct!'
      : puzzle.type === 'ladder' ? 'Different from today’s solution. Other ladders may work.'
      : 'Try again, or reveal the solution below.';
  });
  if (puzzle.type === 'crossword') {
    const cells = [...form.querySelectorAll('input[name="cell"]')];
    cells.forEach((cell,index) => cell.addEventListener('input', () => {
      cell.value = cell.value.replace(/[^a-z]/ig,'').toUpperCase();
      if (cell.value) cells[index+1]?.focus();
    }));
  }
}
