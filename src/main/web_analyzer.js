/**
 * Live Website Analyzer for Qiro Studio
 * Uses a hidden, sandboxed Electron BrowserWindow to render JS/SPA websites for real,
 * capture a PNG screenshot snapshot, and extract genuine DOM, tech stack, headings,
 * links, images, load time, and visible text (with HTTP fetch fallback outside Electron).
 */

const fs = require('fs');
const path = require('path');
const { getDataDir } = require('./data_dir');

function extractPrimaryUrl(prompt = '') {
  if (!prompt || typeof prompt !== 'string') return null;
  // Ignore skill install requests or localhost dev/file URLs unless explicitly asked
  if (/install\s+skill|SKILL\.md|npx\s+skills\s+add/i.test(prompt)) return null;
  const match = prompt.match(/https?:\/\/[^\s"'<>()]+/i);
  if (!match) return null;
  const cleaned = match[0].replace(/[.,;:!?)\]]+$/, '');
  try {
    const u = new URL(cleaned);
    if (!['http:', 'https:'].includes(u.protocol)) return null;
    // Skip direct media/file links (handled elsewhere)
    if (/\.(mp3|wav|mp4|webm|png|jpe?g|gif|webp|pdf|zip|exe|gguf)$/i.test(u.pathname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function getSnapshotsDir() {
  const dir = path.join(getDataDir(), 'web_snapshots');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

function safeSlug(host = 'site') {
  return String(host)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32) || 'site';
}

async function fetchFallbackInspect(targetUrl) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch(targetUrl, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
      },
    });
    const loadMs = Date.now() - startedAt;
    const html = await res.text();
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
    const ogImgMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);

    const tech = [];
    if (/__NEXT_DATA__|_next\/static/i.test(html)) tech.push('Next.js');
    if (/react|data-reactroot|id=["']root["']/i.test(html)) tech.push('React');
    if (/vite|\/assets\/index-[a-z0-9]+\.js/i.test(html)) tech.push('Vite');
    if (/tailwind/i.test(html)) tech.push('Tailwind CSS');
    if (/wp-content|wordpress/i.test(html)) tech.push('WordPress');
    if (/bootstrap/i.test(html)) tech.push('Bootstrap');

    const visibleText = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 4000);

    return {
      success: true,
      url: targetUrl,
      finalUrl: res.url || targetUrl,
      statusCode: res.status,
      loadMs,
      title: titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : '',
      description: descMatch ? descMatch[1].trim() : '',
      ogImage: ogImgMatch ? ogImgMatch[1].trim() : '',
      techStack: tech,
      headings: [],
      navLinks: [],
      images: [],
      imageCount: (html.match(/<img\b/gi) || []).length,
      missingAltCount: 0,
      hasViewportMeta: /name=["']viewport["']/i.test(html),
      lang: (html.match(/<html[^>]+lang=["']([^"']+)["']/i) || [])[1] || '',
      visibleText,
      snapshotPath: null,
      renderedWithBrowser: false,
    };
  } finally {
    clearTimeout(timer);
  }
}

async function inspectUrlWithElectron(targetUrl) {
  let BrowserWindow = null;
  try {
    const electron = require('electron');
    BrowserWindow = electron && electron.BrowserWindow;
  } catch (_) {}

  if (!BrowserWindow) {
    return await fetchFallbackInspect(targetUrl);
  }

  let win = null;
  const startedAt = Date.now();
  let statusCode = null;

  try {
    win = new BrowserWindow({
      width: 1280,
      height: 800,
      show: false,
      backgroundColor: '#0b0c10',
      webPreferences: {
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        offscreen: false,
        autoplayPolicy: 'user-gesture-required',
      },
    });

    // Mute audio from inspected sites
    try {
      win.webContents.setAudioMuted(true);
    } catch (_) {}

    win.webContents.on('did-navigate', (_e, _url, httpResponseCode) => {
      if (httpResponseCode) statusCode = httpResponseCode;
    });

    await Promise.race([
      win.loadURL(targetUrl, {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Page load timed out after 15s')), 15000)),
    ]);

    const loadMs = Date.now() - startedAt;

    // Allow client-side JS / React / Vite SPAs to hydrate and paint
    await new Promise((r) => setTimeout(r, 1400));

    const finalUrl = win.webContents.getURL() || targetUrl;

    // Extract real DOM, tech stack, headings, links, images, and visible text
    const extracted = await win.webContents.executeJavaScript(`(() => {
      const getMeta = (sel) => {
        const el = document.querySelector(sel);
        return el ? (el.getAttribute('content') || '').trim() : '';
      };

      const tech = [];
      const htmlStr = document.documentElement ? document.documentElement.outerHTML.slice(0, 60000) : '';
      if (document.getElementById('__NEXT_DATA__') || /_next\\/static/.test(htmlStr)) tech.push('Next.js');
      if (document.getElementById('root') || document.querySelector('[data-reactroot]') || Object.keys(window).some(k => k.startsWith('__REACT'))) tech.push('React');
      if (document.querySelector('script[type="module"][src*="/assets/"]') || /vite/i.test(htmlStr)) tech.push('Vite');
      if (window.__VUE__ || document.querySelector('[data-v-]')) tech.push('Vue');
      if (document.querySelector('[class*="bg-"], [class*="flex "], [class*="grid-cols-"], [class*="rounded-"]') && !/bootstrap/i.test(htmlStr)) tech.push('Tailwind CSS');
      if (/bootstrap/i.test(htmlStr)) tech.push('Bootstrap');
      if (/wp-content|wordpress/i.test(htmlStr)) tech.push('WordPress');
      if (/framer/i.test(htmlStr)) tech.push('Framer');
      if (/webflow/i.test(htmlStr)) tech.push('Webflow');
      if (document.querySelector('canvas')) tech.push('HTML5 Canvas / WebGL');

      const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
        .map((el) => ({
          tag: el.tagName.toLowerCase(),
          text: (el.innerText || '').replace(/\\s+/g, ' ').trim(),
        }))
        .filter((h) => h.text.length > 0)
        .slice(0, 20);

      const navLinks = Array.from(document.querySelectorAll('header a, nav a, a[href]'))
        .map((a) => ({
          text: (a.innerText || '').replace(/\\s+/g, ' ').trim(),
          href: a.href || '',
        }))
        .filter((l) => l.text.length > 0 && l.text.length < 50 && /^https?:|^#/.test(l.href))
        .slice(0, 18);

      const allImgs = Array.from(document.querySelectorAll('img'));
      const missingAltCount = allImgs.filter((img) => !img.getAttribute('alt') || !img.getAttribute('alt').trim()).length;
      const images = allImgs
        .map((img) => ({
          src: img.currentSrc || img.src || '',
          alt: (img.alt || '').trim(),
          width: img.naturalWidth || img.width || 0,
          height: img.naturalHeight || img.height || 0,
        }))
        .filter((i) => i.src && /^https?:/.test(i.src) && i.width >= 60)
        .slice(0, 8);

      const buttons = Array.from(document.querySelectorAll('button, a[role="button"]'))
        .map((b) => (b.innerText || '').replace(/\\s+/g, ' ').trim())
        .filter((t) => t.length > 0 && t.length < 40)
        .slice(0, 12);

      const bodyBg = window.getComputedStyle(document.body).backgroundColor || '';
      const bodyColor = window.getComputedStyle(document.body).color || '';
      const bodyFont = window.getComputedStyle(document.body).fontFamily || '';

      const visibleText = (document.body?.innerText || '')
        .replace(/\\n{3,}/g, '\\n\\n')
        .replace(/[ \\t]{2,}/g, ' ')
        .trim()
        .slice(0, 4500);

      return {
        title: (document.title || '').trim(),
        description: getMeta('meta[name="description"]') || getMeta('meta[property="og:description"]'),
        ogImage: getMeta('meta[property="og:image"]'),
        lang: document.documentElement?.getAttribute('lang') || '',
        hasViewportMeta: Boolean(document.querySelector('meta[name="viewport"]')),
        techStack: [...new Set(tech)],
        headings,
        navLinks,
        buttons: [...new Set(buttons)],
        images,
        imageCount: allImgs.length,
        missingAltCount,
        bodyBg,
        bodyColor,
        bodyFont,
        wordCount: visibleText ? visibleText.split(/\\s+/).length : 0,
        visibleText,
      };
    })()`, true);

    // Capture a real visual PNG snapshot of the rendered page
    let snapshotPath = null;
    try {
      const nativeImage = await win.webContents.capturePage();
      if (nativeImage && !nativeImage.isEmpty()) {
        const pngBuf = nativeImage.toPNG();
        const host = safeSlug(new URL(finalUrl).hostname);
        const fileName = `site-${host}-${Date.now()}.png`;
        snapshotPath = path.join(getSnapshotsDir(), fileName);
        fs.writeFileSync(snapshotPath, pngBuf);
      }
    } catch (capErr) {
      console.warn('[WebAnalyzer] Snapshot capture failed:', capErr.message);
    }

    return {
      success: true,
      url: targetUrl,
      finalUrl,
      statusCode: statusCode || 200,
      loadMs,
      ...extracted,
      snapshotPath,
      renderedWithBrowser: true,
    };
  } catch (err) {
    console.warn('[WebAnalyzer] Electron inspect failed, trying HTTP fetch fallback:', err.message);
    try {
      return await fetchFallbackInspect(targetUrl);
    } catch (fetchErr) {
      return {
        success: false,
        url: targetUrl,
        error: fetchErr.message || err.message || 'Failed to reach website.',
      };
    }
  } finally {
    if (win && !win.isDestroyed()) {
      try {
        win.destroy();
      } catch (_) {}
    }
  }
}

function formatSiteAnalysisContext(info) {
  if (!info || !info.success) {
    return `[LIVE WEBSITE FETCH FAILED for ${info?.url || 'URL'}: ${info?.error || 'Unreachable'}. Do NOT fabricate or guess details about this website; clearly inform the user that the site could not be reached.]`;
  }

  const lines = [
    `[LIVE WEBSITE SNAPSHOT & REAL EXTRACTED DATA FOR ${info.finalUrl || info.url}]`,
    `- Status: HTTP ${info.statusCode || 200} (Loaded in ${info.loadMs} ms via ${info.renderedWithBrowser ? 'Live Chromium Browser' : 'HTTP Fetch'})`,
    `- Page Title: ${info.title || '(none)'}`,
    info.description ? `- Meta Description: ${info.description}` : null,
    info.techStack?.length ? `- Detected Tech Stack: ${info.techStack.join(', ')}` : null,
    info.bodyFont ? `- Typography / Colors: Font=${info.bodyFont.slice(0, 80)}, Background=${info.bodyBg}, Text=${info.bodyColor}` : null,
    `- Structure & Accessibility: lang="${info.lang || 'missing'}", viewport_meta=${info.hasViewportMeta ? 'yes' : 'no'}, images=${info.imageCount} (missing alt: ${info.missingAltCount}), words≈${info.wordCount || 0}`,
    info.headings?.length
      ? `- Real Headings:\n${info.headings.slice(0, 14).map((h) => `  - <${h.tag}> ${h.text}`).join('\n')}`
      : null,
    info.buttons?.length ? `- Visible CTA / Buttons: ${info.buttons.slice(0, 10).join(', ')}` : null,
    info.navLinks?.length
      ? `- Navigation / Key Links: ${info.navLinks.slice(0, 10).map((l) => `${l.text} (${l.href})`).join(', ')}`
      : null,
    info.snapshotPath ? `- Captured Live Screenshot Path: ${info.snapshotPath}` : null,
    info.visibleText ? `\n--- REAL VISIBLE PAGE CONTENT ---\n${info.visibleText}\n--- END PAGE CONTENT ---` : null,
    `\nSTRICT INSTRUCTION: Base your ENTIRE analysis strictly on the real extracted data above. NEVER invent fake Lighthouse scores, fake Bootstrap/WordPress stacks, fake dates, or sections not present in the extracted content above. Give a sharp, structured, accurate analysis (e.g. Overview, What's Actually On The Page, Tech & UX Observations, Concrete Improvements).`,
  ].filter(Boolean);

  return lines.join('\n');
}

module.exports = {
  extractPrimaryUrl,
  inspectUrl: inspectUrlWithElectron,
  formatSiteAnalysisContext,
};
