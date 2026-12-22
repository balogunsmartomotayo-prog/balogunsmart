// Sends an email alert when someone visits the site.
// Settings live in Vercel (Project > Settings > Environment Variables), never in the page:
//   NOTIFY_EMAIL   - where alerts go (must be the email of the Resend account on the free plan)
//   RESEND_API_KEY - API key from resend.com (API Keys > Create API key, "Sending access")

function clean(v, max) {
  return String(v == null ? '' : v).slice(0, max || 300);
}

function esc(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false });
    return;
  }

  const to = process.env.NOTIFY_EMAIL;
  const key = process.env.RESEND_API_KEY;
  if (!to || !key) {
    res.status(200).json({ ok: false, reason: !to ? 'NOTIFY_EMAIL not set' : 'RESEND_API_KEY not set' });
    return;
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  const h = req.headers || {};
  const country = h['x-vercel-ip-country'] || '';
  let city = '';
  try { city = h['x-vercel-ip-city'] ? decodeURIComponent(h['x-vercel-ip-city']) : ''; } catch (e) {}
  const where = [city, country].filter(Boolean).join(', ') || 'Unknown';

  const isLead = body.type === 'lead';
  const action = clean(body.action, 60);
  const src = clean(body.source, 160) || 'Direct / unknown';
  const rows = [
    ...(isLead ? [['Clicked', action]] : []),
    ['Traffic source', src],
    ['Page', clean(body.page)],
    ['Came from', clean(body.from)],
    ['Location', where],
    ['Device', clean(body.device, 40)],
    ['Language', clean(body.language, 40)],
    ['Screen size', clean(body.screen, 40)],
    ['Visitor time', clean(body.localTime, 120)],
    ['Server time (UTC)', new Date().toISOString()],
  ];

  const html =
    '<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">' +
    '<h2 style="margin:0 0 12px">' + (isLead ? '\uD83D\uDD25 A visitor just tried to contact you: ' + esc(action) : 'Someone just visited your website') + '</h2>' +
    '<table cellpadding="6" style="border-collapse:collapse">' +
    rows.map(([k, v]) => '<tr><td style="color:#666;border-bottom:1px solid #eee">' + esc(k) +
      '</td><td style="border-bottom:1px solid #eee"><b>' + esc(v || '-') + '</b></td></tr>').join('') +
    '</table><p style="color:#888;font-size:12px">balogunsmart.vercel.app visitor alert</p></div>';

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Website Alerts <onboarding@resend.dev>',
        to: [to],
        subject: (isLead ? '\uD83D\uDD25 New lead: ' + action : 'New visitor on your website') + (country ? ' (' + where + ')' : '') + (/ad|cpc|paid/i.test(src) ? ' [AD]' : ''),
        html,
      }),
    });
    let info = null;
    try { info = await r.json(); } catch (e) {}
    res.status(200).json({ ok: r.ok, status: r.status, message: info && info.message ? String(info.message).slice(0, 200) : null });
  } catch (e) {
    res.status(200).json({ ok: false });
  }
};
