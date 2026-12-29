/* Backend connection: the only file that talks to the FastAPI app.

   API_BASE is '/api' when the page is opened through serve.py, which
   passes /api/... on to FastAPI. To call FastAPI directly, open the page
   with ?api=http://127.0.0.1:8000 (that needs CORS enabled in api.py). */
import { replay } from '../rules.js';

const API_BASE = (new URLSearchParams(location.search).get('api') || '/api').replace(/\/$/, '');

async function call(method, path, body) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 6000);
  try {
    const r = await fetch(API_BASE + path, {
      method, signal: stop.signal, cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined
    });
    if (!r.ok) throw new Error('Server answered ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

export const backend = {
  live: true,
  canUndo: false,
  async connect() {
    const r = await call('GET', '/');
    if (r.status !== 'online') throw new Error('Not the scoring server');
    // Undo switches itself on once api.py has DELETE /match/{match_id}/event/last
    try {
      const spec = await call('GET', '/openapi.json');
      this.canUndo = !!(spec.paths['/match/{match_id}/event/last'] || {}).delete;
    } catch { this.canUndo = false; }
  },
  async create(format, server) {
    return (await call('POST', '/match', { format, initial_server: server })).match_id;
  },
  point: (id, player) => call('POST', `/match/${id}/event`, { event_type: 'point_won', player }),
  undo: (id) => call('DELETE', `/match/${id}/event/last`),
  async load(id) {
    const [m, e, s] = await Promise.all([
      call('GET', `/match/${id}`), call('GET', `/match/${id}/events`), call('GET', `/match/${id}/score`)]);
    const points = e.events.filter((x) => x.event_type === 'point_won').map((x) => x.player);
    return { format: m.format, points, state: fromApi(s, replay(m.format, m.initial_server, points)) };
  }
};

/* /score is the truth for points, games, server and status. It doesn't
   include finished sets or the winner, so those come from the event list.
   If you add completed_sets or winner to /score later, they're used. */
function fromApi(s, replayed) {
  const pick = (src, key) => {
    if (src && typeof src === 'object') return String(src[key]);
    const m = new RegExp(key + "='?(\\w+)'?").exec(src || '');
    if (!m) throw new Error('Could not read ' + key + ' from /score');
    return m[1];
  };
  const low = (x) => (x == null ? null : String(x).toLowerCase());
  return {
    server: low(s.current_server),
    game: { p1: pick(s.current_game, 'p1_points'), p2: pick(s.current_game, 'p2_points'), tb: low(pick(s.current_game, 'is_tiebreak')) === 'true' },
    set: { p1: +pick(s.current_set, 'p1_games'), p2: +pick(s.current_set, 'p2_games') },
    sets: Array.isArray(s.completed_sets)
      ? s.completed_sets.map((x) => ({ p1: x.p1_games, p2: x.p2_games, w: low(x.winner) })) : replayed.sets,
    over: s.match_status !== 'IN_PROGRESS',
    winner: s.winner !== undefined ? low(s.winner) : replayed.winner
  };
}
