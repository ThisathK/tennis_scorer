/* The formats on the setup screen, and the backend keys they map to. */
export const FORMATS = [
  { ad: 'best_of_3', noad: 'best_of_3_no_ad', name: 'Best of Three', note: 'First to two sets' },
  { ad: 'best_of_5', name: 'Best of Five', note: 'First to three sets' },
  { noad: 'fast_4', name: 'Fast4', note: 'To four, tie-break at 3‑all' },
  { ad: 'best_of_3_short_sets', name: 'Short Sets', note: 'To four, tie-break at 4‑all' },
  { ad: '1_set_standard', noad: '1_set_no_ad', name: 'One Set', note: 'First to six games' },
  { ad: '8_game_pro_set', noad: '8_game_pro_set_no_ad', name: 'Pro Set 8', note: 'First to eight games' },
  { ad: '10_game_pro_set', name: 'Pro Set 10', note: 'First to ten games' },
  { ad: '9_game_superset', name: 'Superset', note: 'To nine, tie-break at 8‑all' }
];
export const formatName = (key) => {
  const f = FORMATS.find((x) => x.ad === key || x.noad === key);
  return f ? f.name + (f.ad && f.noad === key ? ', no-ad' : '') : key;
};
