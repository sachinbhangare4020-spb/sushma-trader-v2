'use strict';
// One JSON object per line -> easy to search in Railway "Logs" (filter: @level:error or text like "order").
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };
const min = LEVELS[process.env.LOG_LEVEL || 'info'] || 20;
let lastAlert = 0;

function send(level, msg, extra) {
  if (LEVELS[level] < min) return;
  const line = JSON.stringify(Object.assign({ t: new Date().toISOString(), level, msg }, extra));
  (level === 'error' ? process.stderr : process.stdout).write(line + '\n');
  if (level === 'error') alert('ERROR: ' + msg + (extra && extra.err ? '\n' + extra.err : ''));
}

// Telegram alert, at most one per minute so a crash loop does not spam you.
function alert(text, force) {
  const tok = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!tok || !chat) return;
  const now = Date.now();
  if (!force && now - lastAlert < 60000) return;
  lastAlert = now;
  fetch('https://api.telegram.org/bot' + tok + '/sendMessage', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text: ('Sushma API\n' + text).slice(0, 3500) })
  }).catch(() => {});
}

module.exports = {
  debug: (m, x) => send('debug', m, x), info: (m, x) => send('info', m, x),
  warn: (m, x) => send('warn', m, x), error: (m, x) => send('error', m, x), alert
};
