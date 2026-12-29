/* Starts the scorer, and reopens the match named in the address, if any. */
import { session } from './session.js';
import { store } from './store.js';
import { openMatch } from './screens/play.js';
import { connect, initSetup } from './screens/setup.js';

initSetup(openMatch);
connect().then(() => {
  const id = location.hash.slice(1); if (!id) return;
  const known = store.read('matches', []).find((m) => m.id === id);
  if (known ? !!known.live === session.api.live : session.api.live && /^[\w-]{8,64}$/.test(id)) openMatch(known || { id, live: true, p1: 'Player One', p2: 'Player Two' });
});
