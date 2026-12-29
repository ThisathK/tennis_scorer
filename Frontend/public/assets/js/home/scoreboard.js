/* The try-it scoreboard on the home page. It runs entirely in the browser:
   best of three, advantage scoring, nothing saved. The real scorer is /scorer/. */
const NAMES = ['Player One', 'Player Two'];

/* sets: games per set, p: points in this game, s: who serves, won: winner or null */
const newMatch = () => ({ sets: [[0, 0]], p: [0, 0], s: 0, won: null });

function addPoint(match, i) {
  if (match.won !== null) return match;
  const n = structuredClone(match);
  const o = 1 - i, set = n.sets.at(-1);
  const tb = set[0] === 6 && set[1] === 6;
  n.p[i]++;
  if (n.p[i] >= (tb ? 7 : 4) && n.p[i] - n.p[o] >= 2) {
    set[i]++;
    n.p = [0, 0];
    n.s = 1 - n.s;
    if (set[i] === 7 || (set[i] === 6 && set[o] <= 4)) {
      const wins = n.sets.filter((x) => x[i] > x[o]).length;
      if (wins === 2) n.won = i; else n.sets.push([0, 0]);
    }
  }
  return n;
}

/* Turns a match into the text shown on the board. */
function describe(m) {
  const set = m.sets.at(-1), over = m.won !== null;
  const tb = !over && set[0] === 6 && set[1] === 6;
  const deuce = !tb && m.p[0] >= 3 && m.p[1] >= 3;
  // In a tie-break the serve changes after the first point, then every two.
  const server = tb && Math.floor((m.p[0] + m.p[1] + 1) / 2) % 2 ? 1 - m.s : m.s;
  const points = (i) => {
    if (over) return '';
    if (tb) return String(m.p[i]);
    if (deuce) return m.p[i] > m.p[1 - i] ? 'Ad' : '40';
    return ['0', '15', '30', '40'][m.p[i]];
  };
  const note = tb ? ', tie-break' : deuce && m.p[0] === m.p[1] ? ', deuce' : '';
  return {
    status: over ? `Game, set, match: ${NAMES[m.won]}` : `Set ${m.sets.length}${note}`,
    rows: NAMES.map((name, i) => ({ name, games: m.sets.map((x) => x[i]), points: points(i), serving: !over && server === i }))
  };
}

function span(className, text = '') {
  const el = document.createElement('span');
  el.className = className; el.textContent = text;
  return el;
}

function rowElement({ name, games, points, serving }) {
  const row = document.createElement('div'); row.className = 'board-row';
  const ball = span('board-ball' + (serving ? ' serving' : '')); ball.setAttribute('aria-hidden', 'true');
  row.append(ball, span('board-name', name), ...games.map((g) => span('board-games', g)), span('board-score', points));
  return row;
}

const board = document.getElementById('scoreboard');
const find = (selector) => board.querySelector(selector);

// Opens part-way through a match, so the board has something to show.
let match = { sets: [[6, 4], [3, 5]], p: [3, 2], s: 0, won: null };
const past = [];

function draw() {
  const { status, rows } = describe(match);
  // Only on a change, so screen readers don't hear the same status again.
  if (find('[data-status]').textContent !== status) find('[data-status]').textContent = status;
  find('[data-rows]').replaceChildren(...rows.map(rowElement));
}
function show(next) {
  if (next === match) return;
  past.push(match); match = next; draw();
}

board.querySelectorAll('[data-point]').forEach((b) => { b.onclick = () => show(addPoint(match, Number(b.dataset.point))); });
find('[data-undo]').onclick = () => { if (past.length) { match = past.pop(); draw(); } };
find('[data-reset]').onclick = () => show(newMatch());

draw();
