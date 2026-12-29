import { replay } from '../rules.js';
import { store } from '../store.js';

/* Demo mode: same functions, kept in this browser, for when no server runs. */
export const demo = {
  live: false, canUndo: true,
  get: (id) => store.read('demo:' + id, null),
  async create(format, server) {
    const id = 'demo-' + Date.now();
    this.memory[id] = { format, server, points: [] }; store.write('demo:' + id, this.memory[id]); return id;
  },
  memory: {},
  row(id) { const r = this.memory[id] || this.get(id); if (!r) throw new Error('Match not found'); return (this.memory[id] = r); },
  async point(id, p) { const r = this.row(id); r.points.push(p); store.write('demo:' + id, r); },
  async undo(id) { const r = this.row(id); r.points.pop(); store.write('demo:' + id, r); },
  async load(id) { const r = this.row(id); return { format: r.format, points: r.points.slice(), state: replay(r.format, r.server, r.points) }; }
};
