const { app } = require('electron');
const path = require('path');
const fs = require('fs');

let hasSynced = false;

function getDataDir() {
  let dir;
  try {
    if (app && app.isPackaged) {
      dir = app.getPath('userData');
    } else {
      dir = path.resolve(__dirname, '../../data');
    }
  } catch (e) {
    dir = path.resolve(__dirname, '../../data');
  }
  
  if (!fs.existsSync(dir)) {
    try {
      fs.mkdirSync(dir, { recursive: true });
    } catch (err) {
      console.warn('[DataDir] Failed to ensure directory:', err.message);
    }
  }

  if (app && app.isPackaged && !hasSynced) {
    hasSynced = true;
    syncPackagedUserData(dir);
  }

  return dir;
}

function syncPackagedUserData(targetDir) {
  const markerPath = path.join(targetDir, '.migrated_from_grokki');
  const appDataDir = (() => {
    try { return app.getPath('appData'); } catch (_) { return null; }
  })();

  // 1. Auto-migrate legacy Qiro Studio userData folders into Qiro Studio userData (one-time, non-destructive)
  if (appDataDir && !fs.existsSync(markerPath)) {
    const legacyUserDataDirs = [
      path.join(appDataDir, 'Grokki Studio'),
      path.join(appDataDir, 'grokki-studio'),
    ].filter((p) => path.resolve(p) !== path.resolve(targetDir));

    let migratedAny = false;
    for (const legacyDir of legacyUserDataDirs) {
      if (!fs.existsSync(legacyDir)) continue;
      try {
        const entries = fs.readdirSync(legacyDir);
        for (const entry of entries) {
          // Skip Electron Chromium cache/lock dirs that belong to the runtime
          if (/^(Cache|Code Cache|GPUCache|DawnCache|DawnGraphiteCache|DawnWebGPUCache|Crashpad|Session Storage|blob_storage|Dictionaries|SingletonLock|SingletonCookie|SingletonSocket|lockfile)$/i.test(entry)) {
            continue;
          }
          const srcItem = path.join(legacyDir, entry);
          const tgtItem = path.join(targetDir, entry);
          if (fs.existsSync(tgtItem)) continue;
          try {
            fs.cpSync(srcItem, tgtItem, { recursive: true, force: false, errorOnExist: false });
            migratedAny = true;
          } catch (_) {}
        }
      } catch (_) {}
    }

    try {
      fs.writeFileSync(markerPath, JSON.stringify({ migratedAt: new Date().toISOString(), migratedAny }), 'utf8');
    } catch (_) {}
  }

  // 2. Seed bundled/workspace defaults if missing
  const sourceCandidates = [
    'E:\\Qiro Studio\\data',
    'E:\\Grokki Studio\\data',
    path.resolve(__dirname, '../../data'),
    process.resourcesPath ? path.join(process.resourcesPath, 'data') : null,
  ].filter(Boolean);

  for (const src of sourceCandidates) {
    if (fs.existsSync(src)) {
      try {
        const items = fs.readdirSync(src);
        for (const item of items) {
          const srcItem = path.join(src, item);
          const tgtItem = path.join(targetDir, item);
          try {
            const stat = fs.statSync(srcItem);
            if (stat.isFile() && item.endsWith('.json')) {
              if (!fs.existsSync(tgtItem)) {
                fs.copyFileSync(srcItem, tgtItem);
              }
            } else if (stat.isDirectory() && item === 'whatsapp_auth') {
              if (!fs.existsSync(tgtItem)) {
                fs.mkdirSync(tgtItem, { recursive: true });
              }
              if (fs.readdirSync(tgtItem).length === 0) {
                fs.cpSync(srcItem, tgtItem, { recursive: true, force: false });
              }
            }
          } catch (_) {}
        }
      } catch (_) {}
    }
  }
}

module.exports = { getDataDir };
