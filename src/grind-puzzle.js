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
  const game = Object.hasOwn(layouts,puzzle.type) ? layouts[puzzle.type](puzzle) : '';
  return `<p class="jay-puzzle-question">${esc(puzzle.question)}</p>
    ${game ? `<form class="grind-game">${game}
      <button class="grind-bookmark" type="submit">Check answer</button>
      <p class="grind-game-status" role="status"></p>
    </form>` : ''}
    ${puzzle.answer ? `<details><summary>Reveal answer</summary><p>${esc(puzzle.answer)}</p></details>` : ''}`;
}

function bindGrindPuzzle(panel, puzzle) {
  const form = panel.querySelector('.grind-game');
  if (!form) return;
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
