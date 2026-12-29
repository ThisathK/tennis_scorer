/* Setup screen: names, first serve, format, and picking up a saved match. */
import { $ } from '../dom.js';
import { backend } from '../api/backend.js';
import { demo } from '../api/demo.js';
import { FORMATS, formatName } from '../formats.js';
import { session } from '../session.js';
import { store } from '../store.js';

// Set by initSetup, so this screen doesn't need to know about the scoring one.
let openMatch;

FORMATS.forEach((f, i) => {
  const l = document.createElement('label'); l.className = 'pick';
  l.innerHTML = `<input type="radio" name="format" value="${i}" ${i ? '' : 'checked'}><span><b>${f.name}</b><small>${f.note}</small></span>`;
  $('formats').append(l);
});
const radio = (name) => document.querySelector(`input[name=${name}]:checked`).value;
function syncDeuce() {
  const f = FORMATS[radio('format')];
  document.querySelectorAll('input[name=ad]').forEach((r) => { r.disabled = !f[r.value]; if (!f[radio('ad')] && f[r.value]) r.checked = true; });
}
$('formats').addEventListener('change', syncDeuce);

export async function connect() {
  $('retry').hidden = true; $('connText').textContent = 'Looking for the scoring server'; $('go').disabled = true;
  try { await backend.connect(); session.api = backend; $('connText').textContent = 'Connected'; }
  catch { session.api = demo; $('connText').textContent = 'Demo mode. Matches stay in this browser'; $('retry').hidden = false; }
  $('conn').classList.toggle('on', session.api.live);
  $('go').disabled = false; showRecent();
}
$('retry').onclick = connect;

function showRecent() {
  const mine = store.read('matches', []).filter((m) => !!m.live === session.api.live && !m.over).slice(0, 4);
  $('recent').hidden = !mine.length;
  $('recentList').replaceChildren(...mine.map((m) => {
    const b = document.createElement('button'), a = document.createElement('span'), c = document.createElement('span');
    b.type = 'button'; a.textContent = `${m.p1} v ${m.p2}`; c.textContent = formatName(m.format);
    b.append(a, c); b.onclick = () => openMatch(m); return b;
  }));
}

export const setupError = (t) => { $('setupErr').textContent = t; $('setupErr').hidden = !t; };

$('form').onsubmit = async (e) => {
  e.preventDefault(); if ($('go').disabled) return;
  setupError(''); $('go').disabled = true;
  const f = FORMATS[radio('format')], format = f[radio('ad')];
  try {
    const id = await session.api.create(format, radio('server'));
    await openMatch({ id, format, live: session.api.live, swapped: false, p1: $('n1').value.trim() || 'Player One', p2: $('n2').value.trim() || 'Player Two' });
  } catch { setupError("The match couldn't be started. Check that the scoring server is running, then try again."); }
  $('go').disabled = false;
};

export function showSetup() { $('setup').hidden = false; showRecent(); scrollTo(0, 0); }

// Desktop labels each name box, so its empty text can say what to do.
const wide = matchMedia('(min-width:821px) and (min-height:481px)');
const nameHints = () => { $('n1').placeholder = wide.matches ? 'Enter name' : 'Player One'; $('n2').placeholder = wide.matches ? 'Enter name' : 'Player Two'; };
wide.addEventListener('change', nameHints); nameHints();

export function initSetup(onOpen) { openMatch = onOpen; syncDeuce(); }
