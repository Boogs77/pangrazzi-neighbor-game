/* Online leaderboard on Cloud Firestore through its REST API (no libraries).
   One list per game id ('arcade' or a minigame id), stored in <collection>/<game>/scores. */
(function (root) {
'use strict';
const cfg = () => root.LEADERBOARD_CONFIG || {};
const online = () => !!(cfg().projectId && cfg().apiKey);
const base = () => 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(cfg().projectId) + '/databases/(default)/documents';
const key = () => '?key=' + encodeURIComponent(cfg().apiKey);
const parent = game => base() + '/' + (cfg().collection || 'pangrazzi') + '/' + encodeURIComponent(game);

async function post(url, body) {
  const res = await root.fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error('leaderboard ' + res.status);
  return res.json();
}
/* only the chosen name, the score and the administrator (0..4) are sent */
const add = (game, name, score, admin) => post(parent(game) + '/scores' + key(), { fields: {
  name: { stringValue: name }, score: { integerValue: String(score) }, admin: { integerValue: String(admin) } } });
async function top(game, count = 10) {
  const rows = await post(parent(game) + ':runQuery' + key(), { structuredQuery: {
    from: [{ collectionId: 'scores' }], orderBy: [{ field: { fieldPath: 'score' }, direction: 'DESCENDING' }], limit: count } });
  return rows.filter(r => r.document).map(r => {
    const f = r.document.fields;
    return { name: String((f.name && f.name.stringValue) || '').slice(0, 10), score: Number(f.score && f.score.integerValue) || 0,
      admin: Number(f.admin && f.admin.integerValue) || 0 };
  });
}

root.Leaderboard = { online, add, top };
})(typeof window != 'undefined' ? window : globalThis);
