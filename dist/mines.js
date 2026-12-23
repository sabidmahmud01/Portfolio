// A fixed example of the mine mechanic. Each number is a node on a 7 x 7 board.
// The real game runs the rules on a server. This exhibit runs in one browser.
const side = 7;
const colors = ['RED', 'GREEN', 'BLUE'];
const playerName = { RED: 'Orange', GREEN: 'White', BLUE: 'Blue' };
const column = i => i % side;
const row = i => Math.floor(i / side);
const positions = Array.from({length: side * side}, (_, i) => i);
const distance = (a, b) => Math.abs(column(a) - column(b)) + Math.abs(row(a) - row(b));

function startingBoard() {
  const paint = new Map();
  const trails = {
    RED: [7, 8, 15, 22, 23],
    GREEN: [5, 6, 13, 20, 27, 34, 33],
    BLUE: [2, 3, 10, 17, 35, 36, 43, 44, 45, 46, 47]
  };
  for (const color of colors) {
    for (const node of trails[color]) paint.set(node, color);
  }
  return {
    paint,
    players: { RED: 23, GREEN: 33, BLUE: 17 },
    mines: [
      { at: 24, color: 'RED', shape: 'square', triggered: false },
      { at: 38, color: 'BLUE', shape: 'horizontal', triggered: false },
      { at: 40, color: 'GREEN', shape: 'vertical', triggered: false }
    ]
  };
}

// Player view. A hidden mine stays on the board and can still be triggered.
function canSee(mine, viewer) {
  return mine.triggered || mine.color !== viewer;
}

// Rules. The footprint determines both erased paint and potential chain targets.
function blastArea(mine) {
  return positions.filter(i => {
    const dx = Math.abs(column(i) - column(mine.at));
    const dy = Math.abs(row(i) - row(mine.at));
    if (mine.shape === 'horizontal') return dy === 0;
    if (mine.shape === 'vertical') return dx === 0;
    return dx <= 1 && dy <= 1;
  });
}

function detonate(state, mine, blasts) {
  mine.triggered = true;
  const area = blastArea(mine);
  for (const i of area) state.paint.delete(i);
  blasts.push(area);

  // Only the first explosion is allowed to start a second one.
  if (blasts.length === 1) {
    const candidates = state.mines.filter(other => !other.triggered && area.includes(other.at));
    if (candidates.length) {
      const next = candidates[Math.floor(Math.random() * candidates.length)];
      detonate(state, next, blasts);
    }
  }
}

function movePlayer(state, color, target) {
  const blasts = [];
  if (!positions.includes(target) || distance(state.players[color], target) !== 1) {
    return { blocked: 'Choose a dot directly above, below or beside your player.' };
  }
  if (Object.values(state.players).includes(target)) {
    return { blocked: 'A teammate is there. Move them away before reclaiming that spot.' };
  }
  state.players[color] = target;
  state.paint.set(target, color);
  const mine = state.mines.find(item => item.at === target);
  if (mine?.triggered && mine.color !== color) {
    mine.triggered = false;
    return { blasts, message: playerName[color] + ' reclaimed the ' + playerName[mine.color].toLowerCase() + ' mine. Five points refunded. The cleared trail stays broken.' };
  }
  if (mine && !mine.triggered && mine.color === color) {
    detonate(state, mine, blasts);
    const message = blasts.length === 2
      ? 'Chain reaction! Two blasts cleared paint and cost ten points. Reclaim each mine with another color.'
      : playerName[color] + ' triggered a mine. Five points lost. Move off it so another color can reclaim it.';
    return { blasts, message };
  }
  return { blasts, message: mine ? 'Safe crossing. Only ' + playerName[mine.color] + ' can trigger that mine.' : playerName[color] + ' painted a dot. Switch colors to check for hidden hazards.' };
}

// Drawing. Keep the nodes mounted so focus survives moves and player switches.
function makeBoard(container, onMove) {
  return positions.map(i => {
    const node = document.createElement(onMove ? 'button' : 'span');
    node.className = 'node';
    if (onMove) {
      node.tabIndex = -1; // The whole board is one keyboard stop.
      node.onclick = () => onMove(i);
    }
    node.innerHTML = '<i class="dot"></i><i class="charge"></i><b></b>';
    container.append(node);
    return node;
  });
}

function paintBoard(nodes, state, viewer) {
  nodes.forEach((node, i) => {
    const color = state.paint.get(i);
    node.dataset.color = color || '';
    node.classList.toggle('across', Boolean(color && column(i) < side - 1 && state.paint.get(i + 1) === color));
    node.classList.toggle('down', Boolean(color && state.paint.get(i + side) === color));
    const mine = state.mines.find(m => m.at === i && canSee(m, viewer));
    const charge = node.querySelector('.charge');
    charge.dataset.color = mine?.color || '';
    charge.className = 'charge' + (mine ? ' ' + mine.shape : '');
    charge.classList.toggle('spent', Boolean(mine?.triggered));
    const player = colors.find(c => state.players[c] === i);
    const token = node.querySelector('b');
    token.dataset.color = player || '';
    token.textContent = player ? playerName[player][0] : '';
    token.classList.toggle('active', player === viewer);
    const label = ['Row ' + (row(i) + 1), 'column ' + (column(i) + 1)];
    if (player) label.push(playerName[player] + ' player');
    if (mine) label.push(playerName[mine.color] + ' ' + mine.shape + ' mine' + (mine.triggered ? ', triggered' : ''));
    if (color) label.push(playerName[color] + ' trail');
    node.setAttribute('aria-label', label.join(', '));
  });
}

function drawMineCover(container) {
  paintBoard(makeBoard(container), startingBoard(), 'GREEN');
}

// The step buttons and free play both use movePlayer. This makes the example
// reproducible without giving the scripted moves their own set of rules.
function mines(root) {
  const board = root.querySelector('.game');
  const views = [...root.querySelectorAll('.views button')];
  const message = root.querySelector('.feedback');
  const penalty = root.querySelector('output');
  const next = root.querySelector('.next-move');
  const nodes = makeBoard(board, target => move(target));
  board.tabIndex = 0;
  let state, active, step;

  const guide = [
    { label: 'Look through Blue’s eyes', color: 'BLUE' },
    { label: 'Move Orange onto the mine', color: 'RED', target: 24 },
    { label: 'Move Orange back', color: 'RED', target: 23 },
    { label: 'Recover with Blue', color: 'BLUE', target: 24 },
    { label: 'Move Blue down', color: 'BLUE', target: 31 },
    { label: 'Trigger a chain reaction', color: 'BLUE', target: 38 }
  ];

  function render(text, blasts = []) {
    paintBoard(nodes, state, active);
    views.forEach((button, i) => button.setAttribute('aria-pressed', String(colors[i] === active)));
    const debt = state.mines.filter(mine => mine.triggered).length * 5;
    penalty.textContent = debt ? '−' + debt + ' pts' : '0 pts';
    penalty.classList.toggle('loss', debt > 0);
    message.textContent = text;
    next.textContent = guide[step]?.label || 'Restart example';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      blasts.forEach((area, k) => area.forEach(i => {
        nodes[i].animate([{backgroundColor:'#ffda99bb'}, {backgroundColor:'transparent'}],
          {duration:650, delay:k*200, easing:'ease-out'});
      }));
    }
  }

  function reset() {
    state = startingBoard();
    active = 'RED';
    step = 0;
    render('The dot just right of Orange looks clear. Check it from Blue’s view.');
  }

  function move(target, guided = false) {
    const result = movePlayer(state, active, target);
    if (result.blocked) {
      message.textContent = result.blocked;
      return;
    }
    step = guided ? step + 1 : guide.length;
    render(result.message, result.blasts);
  }

  function switchPlayer(index) {
    active = colors[index];
    if (step === 0 && active !== 'RED') step = 1;
    render(playerName[active] + ' sees the other two colors’ armed mines. ' + (step === 1 && active !== 'RED'
      ? 'The orange square is right beside Orange.' : 'The outlined disc is yours.'));
  }
  views.forEach((button, i) => {
    button.dataset.color = colors[i];
    button.onclick = () => switchPlayer(i);
  });
  next.onclick = () => {
    const action = guide[step];
    if (!action) return reset();
    active = action.color;
    if (action.target === undefined) switchPlayer(colors.indexOf(active));
    else move(action.target, true);
  };
  board.handleMove = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const steps = { arrowup:-side, w:-side, arrowdown:side, s:side, arrowleft:-1, a:-1, arrowright:1, d:1 };
    if (['1','2','3'].includes(key)) return switchPlayer(Number(key) - 1);
    if (!Object.hasOwn(steps, key)) return;
    event.preventDefault();
    move(state.players[active] + steps[key]);
  };
  reset();
}
