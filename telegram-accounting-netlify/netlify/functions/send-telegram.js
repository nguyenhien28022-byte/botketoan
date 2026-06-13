exports.handler = async function(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Missing TELEGRAM_BOT_TOKEN in Netlify environment variables' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON' }) };
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  let sent = 0;
  let skipped = 0;
  const results = [];

  for (const msg of messages) {
    if (!msg.chatId) {
      skipped += 1;
      results.push({ botCode: msg.botCode, ok: false, skipped: true, reason: 'Missing chatId' });
      continue;
    }

    const isQr = body.kind === 'qr' && msg.qrImageUrl;
    const url = isQr
      ? `https://api.telegram.org/bot${token}/sendPhoto`
      : `https://api.telegram.org/bot${token}/sendMessage`;
    const payload = isQr
      ? { chat_id: msg.chatId, photo: msg.qrImageUrl, caption: msg.text }
      : { chat_id: msg.chatId, text: msg.text };

    try {
      const tgRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await tgRes.json().catch(() => ({}));
      if (tgRes.ok && data.ok !== false) {
        sent += 1;
        results.push({ botCode: msg.botCode, ok: true });
      } else {
        results.push({ botCode: msg.botCode, ok: false, reason: data.description || 'Telegram error' });
      }
    } catch (err) {
      results.push({ botCode: msg.botCode, ok: false, reason: err.message });
    }
  }

  return {
    statusCode: 200,
    body: JSON.stringify({ sent, skipped, total: messages.length, results })
  };
};
