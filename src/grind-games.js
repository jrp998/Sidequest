// Original date-seeded games: no external game service, no word-search.
export function grindSeed(seed){
 let a=2166136261;for(const ch of seed){a^=ch.charCodeAt(0);a=Math.imul(a,16777619)}
 return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export function grindShuffle(items,rng){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function grindSudokuCount(input){
 if(!Array.isArray(input)||input.length!==36||input.some(x=>!Number.isInteger(x)||x<0||x>6))return 0;
 const a=[...input],row=Array(6).fill(0),col=Array(6).fill(0),box=Array(6).fill(0),b=k=>Math.floor(Math.floor(k/6)/2)*2+Math.floor(k%6/3);
 for(let k=0;k<36;k++)if(a[k]){const bit=1<<a[k],r=Math.floor(k/6),c=k%6,z=b(k);if((row[r]|col[c]|box[z])&bit)return 0;row[r]|=bit;col[c]|=bit;box[z]|=bit}
 let count=0;
 function solve(){
  let best=-1,mask=0,n=7;
  for(let k=0;k<36;k++)if(!a[k]){const m=126&~(row[Math.floor(k/6)]|col[k%6]|box[b(k)]);let bits=0;for(let q=m;q;q&=q-1)bits++;if(!bits)return;if(bits<n){best=k;mask=m;n=bits;if(n===1)break}}
  if(best<0){count++;return}const r=Math.floor(best/6),c=best%6,z=b(best);
  for(let x=1;x<=6&&count<2;x++){const bit=1<<x;if(!(mask&bit))continue;a[best]=x;row[r]|=bit;col[c]|=bit;box[z]|=bit;solve();a[best]=0;row[r]^=bit;col[c]^=bit;box[z]^=bit}
 }
 solve();return count;
}
export function grindSlideMove(board,index){
 const z=board.indexOf(0);if(index<0||index>=9||Math.abs(Math.floor(index/3)-Math.floor(z/3))+Math.abs(index%3-z%3)!==1)return false;
 [board[z],board[index]]=[board[index],board[z]];return true;
}
const grindCategories=[
 ['Coffee drinks',['ESPRESSO','MOCHA','LATTE','FLAT WHITE']],['Brain regions',['THALAMUS','CEREBELLUM','HIPPOCAMPUS','AMYGDALA']],
 ['Elements',['HELIUM','GOLD','CARBON','NEON']],['Body joints',['HIP','KNEE','ELBOW','ANKLE']],
 ['Musical instruments',['VIOLIN','TRUMPET','FLUTE','HARP']],['Ocean features',['REEF','TRENCH','TIDE','CURRENT']],
 ['Card suits',['HEARTS','CLUBS','SPADES','DIAMONDS']],['Computer storage',['SSD','HARD DRIVE','USB STICK','SD CARD']],
 ['Galaxy shapes',['SPIRAL','ELLIPTICAL','LENTICULAR','IRREGULAR']],['Film genres',['HORROR','THRILLER','COMEDY','WESTERN']],
 ['Things with lenses',['CAMERA','TELESCOPE','MICROSCOPE','BINOCULARS']],['Basketball terms',['DRIBBLE','REBOUND','LAYUP','DUNK']],
 ['Weather events',['HAIL','FOG','BLIZZARD','SLEET']],['Cooking methods',['SAUTÉ','POACH','ROAST','BRAISE']],
 ['Australian cities',['PERTH','DARWIN','HOBART','ADELAIDE']],['Board game pieces',['PAWN','TOKEN','DIE','MEEPLE']],
 ['Trees',['WATTLE','CASUARINA','BANKSIA','GUM TREE']],['Things in a gym',['BARBELL','DUMBBELL','TREADMILL','KETTLEBELL']],
 ['Geometric solids',['CUBE','SPHERE','CONE','CYLINDER']],['Transport hubs',['AIRPORT','STATION','MARINA','BUS DEPOT']],
 ['Chess pieces',['ROOK','BISHOP','KNIGHT','QUEEN']],['Fruit',['MANGO','PEACH','PLUM','NECTARINE']],
 ['Writing formats',['ESSAY','NOVEL','MEMOIR','SONNET']],['Baking ingredients',['YEAST','FLOUR','BUTTER','SUGAR']],
 ['Kitchen utensils',['WHISK','LADLE','TONGS','SPATULA']],['Planets',['MERCURY','VENUS','SATURN','NEPTUNE']],
 ['Birds',['MAGPIE','COCKATOO','PELICAN','LYREBIRD']],['Ocean creatures',['OCTOPUS','SQUID','CRAB','LOBSTER']],
 ['Lab equipment',['PIPETTE','CENTRIFUGE','INCUBATOR','BEAKER']],['Metric prefixes',['MICRO','NANO','KILO','MEGA']],
 ['Types of clouds',['CIRRUS','CUMULUS','STRATUS','NIMBUS']],['Book parts',['PREFACE','INDEX','APPENDIX','GLOSSARY']]
];
export function makeGrindGames(date){
 const rng=grindSeed(date+'-grind-1');
 const digits=grindShuffle([1,2,3,4,5,6],rng),rows=grindShuffle([0,1,2],rng).flatMap(b=>grindShuffle([b*2,b*2+1],rng)),cols=grindShuffle([0,1],rng).flatMap(b=>grindShuffle([b*3,b*3+1,b*3+2],rng));
 const solution=rows.flatMap(r=>cols.map(c=>digits[(r*3+Math.floor(r/2)+c)%6])),clues=[...solution];
 for(const k of grindShuffle([...Array(36).keys()],rng)){if(clues.filter(Boolean).length<=17)break;const old=clues[k];clues[k]=0;if(grindSudokuCount(clues)!==1)clues[k]=old}
 const slide=[1,2,3,4,5,6,7,8,0];let prev=-1;
 for(let step=0;step<50;step++){const z=slide.indexOf(0),legal=slide.map((_,k)=>k).filter(k=>k!==prev&&Math.abs(Math.floor(k/3)-Math.floor(z/3))+Math.abs(k%3-z%3)===1);grindSlideMove(slide,legal[Math.floor(rng()*legal.length)]);prev=z}
 if(slide.join()=== '1,2,3,4,5,6,7,8,0')grindSlideMove(slide,7);
 const categories=[];const used=new Set();for(const [title,words] of grindShuffle(grindCategories,rng)){if(words.some(w=>used.has(w)))continue;categories.push({title,words});words.forEach(w=>used.add(w));if(categories.length===4)break}
 return [
 {type:'sudoku',question:'Fill each row, column and 2 × 3 box with 1–6, without repeating a number.',clues,solution},
 {type:'slide',question:'Slide adjacent tiles into the empty space. Arrange numbers 1–8 in order.',board:slide},
 {type:'groups',question:'Find four groups of four related words. Select four, then check the group.',categories,tiles:grindShuffle(categories.flatMap(c=>c.words),rng)}
 ];
}
function grindGameStorageKey(date,puzzle){
 // Puzzle progress is local to this account, date and puzzle version.
 const signature=JSON.stringify(puzzle);let n=2166136261;for(const ch of signature){n=Math.imul(n^ch.charCodeAt(0),16777619)}
 return 'sidequest-puzzle:v1:'+encodeURIComponent(typeof owner!=='undefined'&&owner?owner:'guest')+':'+date+':'+(n>>>0).toString(16);
}
function grindGameRead(date,puzzle,fallback){try{return JSON.parse(localStorage.getItem(grindGameStorageKey(date,puzzle)))??fallback}catch{return fallback}}
function grindGameSave(date,puzzle,state){try{localStorage.setItem(grindGameStorageKey(date,puzzle),JSON.stringify(state))}catch{}}
function grindMiniGameHtml(puzzle){return '<div class="grind-mini-game" data-puzzle-kind="'+esc(puzzle.type)+'"></div>'}
function grindMiniInitial(p){if(p.type==='sudoku')return {board:[...p.clues],done:false,moves:0};if(p.type==='slide')return {board:[...p.board],done:false,moves:0};return {groups:[],done:false,moves:0}}
function bindGrindMiniGame(panel,puzzle,date,onSolved){
 const root=panel.querySelector('.grind-mini-game');if(!root)return;
 let state=grindGameRead(date,puzzle,grindMiniInitial(puzzle)),selected=-1,groupSelected=[],notice='';
 if(puzzle.type==='sudoku'&&(!Array.isArray(state.board)||state.board.length!==36||state.board.some((x,i)=>!Number.isInteger(x)||x<0||x>6||puzzle.clues[i]&&x!==puzzle.clues[i])))state=grindMiniInitial(puzzle);
 if(puzzle.type==='slide'&&(!Array.isArray(state.board)||state.board.length!==9||[...state.board].sort().join()!=='0,1,2,3,4,5,6,7,8'))state=grindMiniInitial(puzzle);
 if(puzzle.type==='groups'&&(!Array.isArray(state.groups)||state.groups.some(x=>!Number.isInteger(x)||x<0||x>3)||new Set(state.groups).size!==state.groups.length))state=grindMiniInitial(puzzle);
 const solved=()=>puzzle.type==='sudoku'?state.board.join()===puzzle.solution.join():puzzle.type==='slide'?state.board.join()==='1,2,3,4,5,6,7,8,0':state.groups.length===4;
 function update(){state.done=solved();grindGameSave(date,puzzle,state);onSolved(state.done);paint()}
 function paint(){
  const done=solved();let board='';
  if(puzzle.type==='sudoku'){
   board='<div class="grind-sudoku" role="group" aria-label="Sudoku grid">'+state.board.map((v,i)=>`<button type="button" data-action="cell" data-index="${i}" class="${puzzle.clues[i]?'given ':''}${selected===i?'selected':''}" aria-pressed="${selected===i}" aria-label="Row ${Math.floor(i/6)+1}, column ${i%6+1}, ${v||'empty'}${puzzle.clues[i]?', clue':''}" ${puzzle.clues[i]?'disabled':''}>${v||'&nbsp;'}</button>`).join('')+'</div><div class="grind-number-pad">'+[1,2,3,4,5,6,0].map(v=>`<button type="button" data-action="digit" data-index="${v}" aria-label="${v?'Enter '+v:'Clear cell'}" ${selected<0||done?'disabled':''}>${v||'Clear'}</button>`).join('')+'</div>';
  }else if(puzzle.type==='slide'){
   board='<div class="grind-slideboard" role="group" aria-label="Sliding tiles">'+state.board.map((v,i)=>`<button type="button" class="${v?'':'empty'}" data-action="slide" data-index="${i}" aria-label="${v?'Tile '+v:'Empty space'}" ${v&&!done?'':'disabled'}>${v||''}</button>`).join('')+'</div><p class="jay-note">'+(state.moves||0)+' moves</p>';
  }else{
   const found=state.groups.flatMap(i=>puzzle.categories[i].words);
   board=state.groups.map(i=>`<div class="grind-group-solved" data-color="${i}"><strong>${esc(puzzle.categories[i].title)}</strong><small>${puzzle.categories[i].words.map(esc).join(' · ')}</small></div>`).join('')+'<div class="grind-group-grid">'+puzzle.tiles.filter(w=>!found.includes(w)).map(w=>`<button type="button" class="${groupSelected.includes(w)?'selected':''}" aria-pressed="${groupSelected.includes(w)}" data-action="group" data-word="${esc(w)}">${esc(w)}</button>`).join('')+'</div>'+(done?'':`<div class="grind-board-actions"><button type="button" data-action="check" ${groupSelected.length===4?'':'disabled'}>Check group</button><button type="button" data-action="clear">Clear</button></div>`);
  }
  root.innerHTML=board+`<p class="grind-game-status" role="status">${done?'Puzzle solved!':esc(notice)}</p><button type="button" class="grind-mini-reset" data-action="reset">Reset this game</button>`;
 }
 root.addEventListener('click',e=>{
  const btn=e.target.closest('[data-action]');if(!btn||!root.contains(btn))return;const action=btn.dataset.action,i=Number(btn.dataset.index);notice='';
  if(action==='reset'){if(!confirm('Reset this game?'))return;state=grindMiniInitial(puzzle);selected=-1;groupSelected=[];update();return}
  if(solved())return;
  if(action==='cell'){selected=i;paint();if(e.detail===0)root.querySelector('[data-action=cell][data-index=+i+]')?.focus({preventScroll:true});return}
  if(action==='digit'&&selected>=0&&!puzzle.clues[selected]){state.board[selected]=i;if(state.board.every(Boolean)&&!solved())notice='Not quite – check your rows, columns and boxes.';update();return}
  if(action==='slide'&&grindSlideMove(state.board,i)){state.moves=(state.moves||0)+1;update();return}
  if(action==='group'){const word=btn.dataset.word;if(groupSelected.includes(word))groupSelected=groupSelected.filter(w=>w!==word);else if(groupSelected.length<4)groupSelected.push(word);paint();return}
  if(action==='clear'){groupSelected=[];paint();return}
  if(action==='check'&&groupSelected.length===4){const k=puzzle.categories.findIndex(c=>c.words.every(w=>groupSelected.includes(w)));state.moves=(state.moves||0)+1;if(k>=0&&!state.groups.includes(k)){state.groups.push(k);groupSelected=[];notice='A group found!'}else notice='Not a group this time. Try another combination.';update()}
 });
 state.done=solved();onSolved(state.done);paint();
}
