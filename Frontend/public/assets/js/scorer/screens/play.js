/* Scoring screen: the court, the scoreboard, undo, and the result. */
import { $ } from '../dom.js';
import { formatName } from '../formats.js';
import { callFor, other, servingNow } from '../rules.js';
import { session } from '../session.js';
import { store } from '../store.js';
import { setupError, showSetup } from './setup.js';

let match = null, busy = false;

function remember(change) {
  Object.assign(match.info, change);
  const list = store.read('matches', []).filter((m) => m.id !== match.info.id);
  store.write('matches', [match.info, ...list].slice(0, 30));
}

export async function openMatch(info) {
  try {
    const data = await session.api.load(info.id);
    match = { info: { ...info, format: data.format }, ...data };
    remember({ over: data.state.over });
    history.replaceState(null, '', '#' + info.id);
    $('setup').hidden = true; $('play').hidden = false; setupError(''); say(''); draw();
  } catch { setupError("That match couldn't be opened. Check that the scoring server is running, then try again."); }
}
function toSetup() {
  $('over').close(); $('leave').close(); match = null;
  history.replaceState(null, '', location.pathname + location.search);
  $('play').hidden = true; showSetup();
}

function say(text, bad, label, action) {
  const m = $('msg'); m.className = 'msg' + (bad ? ' bad' : ''); m.textContent = text;
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = action; m.append(b); }
}

function draw(hit) {
  const { info, state: s } = match, serving = servingNow(s);
  for (const el of document.querySelectorAll('.half')) {
    const p = el.dataset.p, name = document.createElement('span'); name.textContent = info[p];
    const box = el.querySelector('.name'); box.replaceChildren();
    if (!s.over && serving === p) { const b = document.createElement('i'); b.className = 'ball'; box.append(b); }
    box.append(name);
    const pts = el.querySelector('.pts');
    pts.textContent = s.over ? s.sets.filter((x) => x.w === p).length : s.game[p];
    el.querySelector('.hint').textContent = s.over ? (s.winner === p ? 'Winner' : '\u00a0') : 'Tap to give the point';
    if (hit === p) { pts.classList.remove('hit'); void pts.offsetWidth; pts.classList.add('hit'); }
    el.setAttribute('aria-label', s.over ? `${info[p]}, ${pts.textContent} sets` : `Point to ${info[p]}. Now on ${pts.textContent}${serving === p ? ', serving' : ''}`);
    el.style.order = (p === 'p1') !== !!info.swapped ? 0 : 2;
  }
  document.querySelector('.net').style.order = 1;
  $('serving').textContent = s.over ? '' : `${info[serving]} to serve`;
  $('call').textContent = callFor(s, info.format);
  $('fmtName').textContent = formatName(info.format) + (session.api.live ? '' : ' (demo)');
  $('sets').replaceChildren(...['p1', 'p2'].map((p) => {
    const tr = document.createElement('tr'), th = document.createElement('th'); th.scope = 'row'; th.textContent = info[p]; tr.append(th);
    s.sets.forEach((x) => {
      const td = document.createElement('td'); td.textContent = x[p]; if (x.w === p) td.className = 'won';
      else if (x.tbLoser != null) { const u = document.createElement('sup'); u.textContent = x.tbLoser; td.append(u); }
      tr.append(td);
    });
    if (!s.over) { const td = document.createElement('td'); td.className = 'now'; td.textContent = s.set[p]; tr.append(td); }
    return tr;
  }));
  $('undo').setAttribute('aria-disabled', !session.api.canUndo || !match.points.length);
  $('overUndo').hidden = !session.api.canUndo;
  if (s.over && !$('over').open) {
    $('winner').textContent = info[s.winner] || '';
    $('final').textContent = s.sets.map((x) => `${x[s.winner]}\u2013${x[other(s.winner)]}`).join(', ');
    if (hit !== 'quiet') $('over').showModal();
  } else if (!s.over) $('over').close();
}

function endsMessage(before, after) {
  const played = (s) => s.sets.reduce((n, x) => n + x.p1 + x.p2, 0) + (s.over ? 0 : s.set.p1 + s.set.p2);
  if (after.over) return false;
  if (played(after) > played(before)) {
    const last = after.sets.length > before.sets.length ? after.sets.at(-1) : after.set;
    return (last.p1 + last.p2) % 2 === 1;
  }
  const n = +after.game.p1 + +after.game.p2;
  return after.game.tb && n > 0 && n % 6 === 0;
}

async function change(kind, p) {
  if (busy || !match) return; busy = true;
  const { info } = match, before = match.state, count = match.points.length, want = count + (kind === 'point' ? 1 : -1);
  const m = match; let sent = null;
  try { await (kind === 'point' ? session.api.point(info.id, p) : session.api.undo(info.id)); } catch (e) { sent = e; }
  // Always re-read the match, so the screen shows what the server recorded.
  try {
    const data = await session.api.load(info.id);
    if (match !== m) return;
    Object.assign(match, data); remember({ over: data.state.over });
    if (sent && data.points.length !== want) say("That tap wasn't saved. The score shown is what the server has.", true);
    else if (kind === 'point' && endsMessage(before, data.state)) say('Players change ends', false, 'Swap sides', swap);
    else say('');
    draw(data.points.length === want && kind === 'point' ? p : undefined);
  } catch {
    if (match === m) say("Can't reach the scoring server. Check the score before you go on.", true, 'Refresh score', refresh);
  } finally { busy = false; }
}
async function refresh() {
  if (busy) return; busy = true;
  try { Object.assign(match, await session.api.load(match.info.id)); say(''); draw(); }
  catch { say('Still no answer from the scoring server.', true, 'Refresh score', refresh); }
  finally { busy = false; }
}
function swap() { remember({ swapped: !match.info.swapped }); say(''); draw('quiet'); }
function undo() {
  if (!session.api.canUndo) return say("Undo isn't available on this server yet.");
  if (match.points.length) change('undo');
}
document.querySelectorAll('.half').forEach((b) => { b.onclick = () => match.state.over || change('point', b.dataset.p); });
$('swap').onclick = swap; $('undo').onclick = undo;
$('overUndo').onclick = undo; $('view').onclick = () => $('over').close(); $('again').onclick = toSetup;
$('exit').onclick = () => (match.state.over ? toSetup() : $('leave').showModal());
$('stay').onclick = () => $('leave').close(); $('goLeave').onclick = toSetup;
