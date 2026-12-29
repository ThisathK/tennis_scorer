/* Saved matches and settings, kept in this browser. */
export const store = {
  read(k, d) { try { return JSON.parse(localStorage.getItem('tennisco:' + k)) ?? d; } catch { return d; } },
  write(k, v) { try { localStorage.setItem('tennisco:' + k, JSON.stringify(v)); } catch { /* storage is off: carry on */ } }
};
