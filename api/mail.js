// Opens an email to the site owner without putting the address in the page.
// /api/mail?app=gmail&s=Subject&b=Body  -> Gmail compose window
// /api/mail?s=Subject&b=Body            -> the visitor's default email app (mailto)
// The address comes from the NOTIFY_EMAIL environment variable in Vercel.

module.exports = function handler(req, res) {
  const to = process.env.NOTIFY_EMAIL || '';
  const q = req.query || {};
  const s = String(q.s || 'New project').slice(0, 200);
  const b = String(q.b || '').slice(0, 1500);
  if (!to) {
    res.statusCode = 302;
    res.setHeader('Location', '/#contact');
    res.end();
    return;
  }
  let url;
  if (q.app === 'gmail') {
    url = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(to) +
      '&su=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(b);
  } else {
    url = 'mailto:' + to + '?subject=' + encodeURIComponent(s) + '&body=' + encodeURIComponent(b);
  }
  res.statusCode = 302;
  res.setHeader('Location', url);
  res.setHeader('Cache-Control', 'no-store');
  res.end();
};
