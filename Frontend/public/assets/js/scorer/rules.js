/* Rules: a mirror of Backend/engine (MATCH_FORMAT_RULES and friends).
   Used for finished sets, "break point" style calls, and demo mode.
   Change a rule in state.py? Change it here too. */
const rule = (sets, games, tb, noAd, len) => ({ sets, games, tb, noAd: !!noAd, len: len || 7 });
const RULES = {
  '1_set_standard': rule(1, 6, 6), '1_set_no_ad': rule(1, 6, 6, true),
  best_of_3: rule(2, 6, 6), best_of_3_no_ad: rule(2, 6, 6, true), best_of_5: rule(3, 6, 6),
  '8_game_pro_set': rule(1, 8, 8), '8_game_pro_set_no_ad': rule(1, 8, 8, true), '10_game_pro_set': rule(1, 10, 10),
  '9_game_superset': rule(1, 9, 8), best_of_3_short_sets: rule(2, 4, 4), fast_4: rule(2, 4, 3, true)
};
export const other = (p) => (p === 'p1' ? 'p2' : 'p1');
const fresh = (server) => ({ server, game: { p1: '0', p2: '0', tb: false }, set: { p1: 0, p2: 0 }, sets: [], over: false, winner: null });

function play(state, format, p) {
  if (state.over) return state;
  const R = RULES[format] || RULES.best_of_3, s = structuredClone(state), o = other(p), g = s.game;
  let won = false;
  if (g.tb) {
    g[p] = String(+g[p] + 1);
    won = +g[p] >= R.len && (R.len === 5 || g[p] - g[o] >= 2);
  } else if (g[p] === '40' && g[o] === '40') { if (R.noAd) won = true; else g[p] = 'Ad'; }
  else if (g[p] === 'Ad') won = true;
  else if (g[o] === 'Ad') g[o] = '40';
  else if (g[p] === '40') won = true;
  else g[p] = { 0: '15', 15: '30', 30: '40' }[g[p]];
  if (!won) return s;

  const tbLoser = g.tb ? g[o] : null;
  s.set[p]++;
  const a = s.set[p], b = s.set[o];
  s.game = { p1: '0', p2: '0', tb: a === R.tb && b === R.tb };
  s.server = other(s.server);
  if (!s.game.tb && ((a >= R.games && a - b >= 2) || a > R.tb)) {
    s.sets.push({ ...s.set, w: p, tbLoser });
    if (s.sets.filter((x) => x.w === p).length === R.sets) { s.over = true; s.winner = p; }
    else s.set = { p1: 0, p2: 0 };
  }
  return s;
}
export const replay = (format, server, points) => points.reduce((s, p) => play(s, format, p), fresh(server));

/* In a tie-break the serve changes after the first point, then every two. */
export function servingNow(s) {
  if (!s.game.tb) return s.server;
  return Math.floor((+s.game.p1 + +s.game.p2 + 1) / 2) % 2 ? other(s.server) : s.server;
}

export function callFor(s, format) {
  if (s.over) return '';
  const wins = (p) => {
    const n = play(s, format, p);
    if (n.over) return 3;
    if (n.sets.length > s.sets.length) return 2;
    return n.set[p] > s.set[p] ? 1 : 0;
  };
  const a = wins('p1'), b = wins('p2'), top = Math.max(a, b);
  if (top === 3) return a === b ? 'Match point each' : 'Match point';
  if (top === 2) return a === b ? 'Set point each' : 'Set point';
  if (s.game.tb) return 'Tie-break';
  if (a && b) return 'Deciding point';
  if (top) return (a ? 'p1' : 'p2') === s.server ? 'Game point' : 'Break point';
  return s.game.p1 === '40' && s.game.p2 === '40' ? 'Deuce' : '';
}
