// oauthCallbackPage.js
/**
 * Qiro Studio - Native OAuth Callback Page
 * Flat, minimal dark page. The button launches the desktop app via the
 * grokki:// custom protocol (browsers can't run an .exe directly).
 */

const fs = require('fs');
const path = require('path');

const APP_PROTOCOL_URL = 'qiro://oauth-complete';

function getGrokkiStudioLogoBase64() {
  const candidatePaths = [
    path.resolve(__dirname, '../../assets/grokki_logo.png'),
    path.resolve(__dirname, '../../../assets/grokki_logo.png'),
    path.resolve(__dirname, '../web/assets/grokki_logo.png'),
    process.resourcesPath ? path.join(process.resourcesPath, 'assets/grokki_logo.png') : null,
    process.resourcesPath ? path.join(process.resourcesPath, 'app.asar/assets/grokki_logo.png') : null,
  ].filter(Boolean);

  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      try {
        return `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
      } catch (e) {}
    }
  }
  return null;
}

const GROKKI_STUDIO_LOGO_B64 = getGrokkiStudioLogoBase64();

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getServiceLogoHtml(serviceType) {
  const type = (serviceType || '').toLowerCase();
  if (type.includes('google')) {
    return `<svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>`;
  }
  if (type.includes('github')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
      <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
    </svg>`;
  }
  if (type.includes('notion')) {
    return `<svg width="16" height="16" viewBox="0 0 100 100" aria-hidden="true">
      <rect width="100" height="100" rx="20" fill="#ffffff"/>
      <path d="M28 28H42L62 64V28H72V72H58L38 36V72H28V28Z" fill="#000000"/>
    </svg>`;
  }
  if (type.includes('vercel')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="#ffffff" aria-hidden="true">
      <path d="M12 2L22 20H2L12 2z"/>
    </svg>`;
  }
  if (type.includes('linear')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" fill="#5E6AD2" aria-hidden="true">
      <path d="M3.12 13.79a9.5 9.5 0 0 0 7.09 7.09l-7.09-7.09zm-.48-2.66l10.23 10.23a9.55 9.55 0 0 0 2.09-.48L3.12 9.04a9.55 9.55 0 0 0-.48 2.09zm1.27-3.81l12.77 12.77a9.52 9.52 0 0 0 1.48-1.14L5.05 5.84a9.52 9.52 0 0 0-1.14 1.48zm2.47-2.46l12.76 12.76A9.5 9.5 0 0 0 6.38 4.86z"/>
    </svg>`;
  }
  if (type.includes('figma')) {
    return `<svg width="16" height="16" viewBox="0 0 38 57" aria-hidden="true">
      <path fill="#1abcfe" d="M19 28.5A9.5 9.5 0 1 1 28.5 19 9.5 9.5 0 0 1 19 28.5z"/>
      <path fill="#0acf83" d="M9.5 47.5A9.5 9.5 0 0 1 19 38v9.5a9.5 9.5 0 0 1-9.5 0z"/>
      <path fill="#ff7262" d="M19 0v19h9.5a9.5 9.5 0 1 0 0-19H19z"/>
      <path fill="#f24e1e" d="M0 9.5A9.5 9.5 0 0 0 9.5 19H19V0H9.5A9.5 9.5 0 0 0 0 9.5z"/>
      <path fill="#a259ff" d="M0 28.5A9.5 9.5 0 0 0 9.5 38H19V19H9.5A9.5 9.5 0 0 0 0 28.5z"/>
    </svg>`;
  }
  if (type.includes('slack')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#E01E5A" d="M6 15a2 2 0 1 1-2-2h2v2zm1 0a2 2 0 1 1 4 0v5a2 2 0 1 1-4 0v-5z"/>
      <path fill="#36C5F0" d="M9 6a2 2 0 1 1 2-2v2H9zm0 1a2 2 0 1 1 0 4H4a2 2 0 1 1 0-4h5z"/>
      <path fill="#2EB67D" d="M18 9a2 2 0 1 1 2 2h-2V9zm-1 0a2 2 0 1 1-4 0V4a2 2 0 1 1 4 0v5z"/>
      <path fill="#ECB22E" d="M15 18a2 2 0 1 1-2 2v-2h2zm0-1a2 2 0 1 1 0-4h5a2 2 0 1 1 0 4h-5z"/>
    </svg>`;
  }
  if (type.includes('supabase')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#3ECF8E" d="M13.5 21.8c-.5.6-1.5.3-1.5-.5V14h8.2c.9 0 1.4 1 .8 1.7l-7.5 6.1z"/>
      <path fill="#3ECF8E" opacity=".7" d="M10.5 2.2c.5-.6 1.5-.3 1.5.5V10H3.8c-.9 0-1.4-1-.8-1.7l7.5-6.1z"/>
    </svg>`;
  }
  if (type.includes('stripe')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="5" fill="#635BFF"/>
      <path fill="#ffffff" d="M11.4 9.7c0-.7.6-1 1.5-1 1.3 0 3 .4 4.3 1.1V6.1C15.8 5.5 14.3 5.2 12.9 5.2c-3.5 0-5.8 1.8-5.8 4.8 0 4.7 6.4 3.9 6.4 5.9 0 .8-.7 1.1-1.7 1.1-1.5 0-3.4-.6-4.9-1.4v3.8c1.7.7 3.3 1 4.9 1 3.6 0 6-1.8 6-4.8 0-5-6.4-4.1-6.4-5.9z"/>
    </svg>`;
  }
  if (type.includes('cloudflare')) {
    return `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#F38020" d="M16.5 17.5H6.2a3.7 3.7 0 0 1-.4-7.38 5.2 5.2 0 0 1 9.9-1.22 3.8 3.8 0 0 1 .8 8.6z"/>
      <path fill="#FAAE40" d="M18.4 17.5h-2.1a3.2 3.2 0 0 0 .3-6.38 3.2 3.2 0 0 1 1.8 6.38z"/>
    </svg>`;
  }
  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a3a3a3" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
}

function getGrokkiStudioLogoHtml() {
  const logoSrc = GROKKI_STUDIO_LOGO_B64 || getGrokkiStudioLogoBase64();
  if (logoSrc) {
    return `<img src="${logoSrc}" alt="Qiro Studio" width="44" height="44" />`;
  }
  return `<div class="logo-fallback">Q</div>`;
}

function renderOAuthCallbackHtml({
  serviceName = 'Google Workspace',
  serviceType = 'google',
  status = 'success',
  title = '',
  description = '',
  userIdentifier = '',
  errorMessage = '',
  protocolUrl = APP_PROTOCOL_URL,
}) {
  const isSuccess = status === 'success';

  const safeService = escapeHtml(serviceName);
  const heading = escapeHtml(
    title || (isSuccess ? `${serviceName} connected` : `${serviceName} connection failed`)
  );
  const desc = escapeHtml(
    description ||
      (isSuccess
        ? 'Qiro Studio can now use this account. Head back to the app to continue.'
        : 'The authorization was cancelled or something went wrong. Go back to the app and try again.')
  );
  const safeUser = escapeHtml(userIdentifier);
  const safeError = escapeHtml(errorMessage);
  const safeProtocol = escapeHtml(protocolUrl);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${isSuccess ? 'Connected' : 'Connection failed'} · Qiro Studio</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0a0a0b;
      --surface: #111113;
      --border: rgba(255, 255, 255, 0.08);
      --text: #fafafa;
      --muted: #8a8a93;
      --ok: #4ade80;
      --err: #f87171;
    }

    html, body { height: 100%; }

    body {
      font-family: 'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      -webkit-font-smoothing: antialiased;
    }

    main {
      width: 100%;
      max-width: 400px;
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
    }

    .logo img, .logo-fallback {
      width: 44px;
      height: 44px;
      object-fit: contain;
      display: block;
    }
    .logo-fallback {
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 12px;
      background: var(--surface);
      border: 1px solid var(--border);
      font-weight: 700;
    }

    .service {
      margin-top: 28px;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--muted);
    }
    .service .dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: ${isSuccess ? 'var(--ok)' : 'var(--err)'};
    }

    h1 {
      margin-top: 14px;
      font-size: 26px;
      font-weight: 600;
      letter-spacing: -0.02em;
      line-height: 1.2;
    }

    .desc {
      margin-top: 12px;
      font-size: 14px;
      line-height: 1.6;
      color: var(--muted);
      text-wrap: balance;
    }

    .account {
      margin-top: 20px;
      font-size: 13px;
      color: var(--text);
      padding: 8px 14px;
      border: 1px solid var(--border);
      border-radius: 8px;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .error {
      margin-top: 20px;
      width: 100%;
      text-align: left;
      font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
      font-size: 12px;
      line-height: 1.5;
      color: var(--err);
      padding: 10px 12px;
      border: 1px solid rgba(248, 113, 113, 0.25);
      border-radius: 8px;
      word-break: break-word;
    }

    .btn {
      margin-top: 32px;
      width: 100%;
      height: 44px;
      border: 0;
      border-radius: 10px;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      background: #ffffff;
      color: #0a0a0b;
      transition: background 0.15s ease, transform 0.1s ease;
    }
    .btn:hover { background: #e5e5e5; }
    .btn:active { transform: scale(0.99); }
    .btn:focus-visible { outline: 2px solid #ffffff; outline-offset: 3px; }

    .hint {
      margin-top: 14px;
      min-height: 18px;
      font-size: 12px;
      color: var(--muted);
      transition: opacity 0.2s ease;
    }
  </style>
</head>
<body>
  <main>
    <div class="logo">${getGrokkiStudioLogoHtml()}</div>

    <div class="service">
      ${getServiceLogoHtml(serviceType)}
      <span>${safeService}</span>
      <span class="dot"></span>
    </div>

    <h1>${heading}</h1>
    <p class="desc">${desc}</p>

    ${safeUser ? `<div class="account" title="${safeUser}">${safeUser}</div>` : ''}
    ${!isSuccess && safeError ? `<div class="error">${safeError}</div>` : ''}

    <button type="button" class="btn" id="open-app">Open Qiro Studio</button>
    <p class="hint" id="hint">You can close this tab afterwards.</p>
  </main>

  <script>
    (function () {
      var PROTOCOL_URL = "${safeProtocol}";
      var btn = document.getElementById('open-app');
      var hint = document.getElementById('hint');
      var launched = false;

      function openApp() {
        launched = true;
        hint.textContent = 'Opening Qiro Studio…';
        window.location.href = PROTOCOL_URL;

        setTimeout(function () {
          if (document.visibilityState === 'visible') {
            hint.textContent = 'Nothing happened? Open Qiro Studio from your taskbar or Start menu.';
          }
        }, 2000);
      }

      btn.addEventListener('click', openApp);

      document.addEventListener('visibilitychange', function () {
        if (launched && document.visibilityState === 'hidden') {
          hint.textContent = 'You can close this tab.';
        }
      });

      ${isSuccess ? 'setTimeout(openApp, 400);' : ''}
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  renderOAuthCallbackHtml,
  APP_PROTOCOL_URL,
};