// Notifies Bing, Yandex, Seznam, Naver and other IndexNow search engines
// about every page in sitemap.xml. Visit /api/indexnow to run it after updates.
const KEY = 'ffd619ea1e619034da112bb2c69282d1';
const HOST = 'balogunsmart.vercel.app';

module.exports = async function handler(req, res) {
  try {
    const sm = await fetch('https://' + HOST + '/sitemap.xml').then((r) => r.text());
    const urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    const r = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: 'https://' + HOST + '/' + KEY + '.txt', urlList: urls }),
    });
    res.status(200).json({ ok: r.status === 200 || r.status === 202, status: r.status, submitted: urls });
  } catch (e) {
    res.status(200).json({ ok: false, error: String(e).slice(0, 200) });
  }
};
