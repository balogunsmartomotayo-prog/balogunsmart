// Sends an email alert when someone visits the site.
// The address comes from the NOTIFY_EMAIL environment variable set in Vercel
// (Project > Settings > Environment Variables), so it never appears in the page.
// Emails are delivered through FormSubmit (formsubmit.co).

const SITE = 'https://balogunsmart.vercel.app';

function clean(v, max) {
  return String(v == null ? '' : v).slice(0, max || 300);
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false });
    return;
  }

  const to = process.env.NOTIFY_EMAIL;
  if (!to) {
    res.status(200).json({ ok: false, reason: 'NOTIFY_EMAIL not set' });
    return;
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  const h = req.headers || {};
  const country = h['x-vercel-ip-country'] || '';
  const city = h['x-vercel-ip-city'] ? decodeURIComponent(h['x-vercel-ip-city']) : '';
  const where = [city, country].filter(Boolean).join(', ') || 'Unknown';

  const payload = {
    _subject: 'New visitor on balogunsmart.vercel.app' + (country ? ' (' + where + ')' : ''),
    _template: 'table',
    _captcha: 'false',
    Page: clean(body.page),
    'Came from': clean(body.from),
    Location: where,
    Device: clean(body.device, 40),
    Language: clean(body.language, 40),
    'Screen size': clean(body.screen, 40),
    'Visitor time': clean(body.localTime, 120),
    'Server time (UTC)': new Date().toISOString(),
  };

  try {
    const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: SITE,
        Referer: SITE + '/',
      },
      body: JSON.stringify(payload),
    });
    let info = null;
    try { info = await r.json(); } catch (e) {}
    res.status(200).json({ ok: r.ok, status: r.status, message: info && info.message ? String(info.message).slice(0, 200) : null });
  } catch (e) {
    res.status(200).json({ ok: false });
  }
};
