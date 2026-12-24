import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Minus, X, RefreshCw, RotateCcw, Check, Square } from 'lucide-react';
import WarmTooltip, { WarmTooltipGroup } from './WarmTooltip';

interface HeaderProps {
  title: string;
  isChatTab?: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  toggleThemeShortcut?: string;
  onMinimize: () => void;
  onMaximize?: () => void;
  isMaximized?: boolean;
  onClose: () => void;
  onSearchClick?: () => void;
}

function compareSemverLocal(v1: string, v2: string) {
  const clean1 = (v1 || '').replace(/^[^\d]*/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const clean2 = (v2 || '').replace(/^[^\d]*/, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(clean1.length, clean2.length);
  for (let i = 0; i < len; i++) {
    const p1 = clean1[i] || 0;
    const p2 = clean2[i] || 0;
    if (p1 > p2) return 1;
    if (p1 < p2) return -1;
  }
  return 0;
}

export const Header = React.memo<HeaderProps>(({
  title,
  isChatTab = false,
  onMinimize,
  onMaximize,
  isMaximized = false,
  onClose,
}) => {
  const [updateState, setUpdateState] = useState<'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date'>('idle');
  const [updateInfo, setUpdateInfo] = useState<any>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [appVersion, setAppVersion] = useState<string>('1.55.1');

  const appVersionRef = useRef<string>('1.55.1');
  const updateStateRef = useRef<'idle' | 'checking' | 'downloading' | 'ready' | 'up-to-date'>('idle');
  const isUpdateBusyRef = useRef<boolean>(false);

  useEffect(() => {
    updateStateRef.current = updateState;
  }, [updateState]);

  useEffect(() => {
    if (window.jarvisAPI?.getAppVersion) {
      window.jarvisAPI.getAppVersion().then((v) => {
        if (v) {
          setAppVersion(v);
          appVersionRef.current = v;
        }
      }).catch(() => {});
    }
    if (window.jarvisAPI?.onUpdateDownloadProgress) {
      const unsub = window.jarvisAPI.onUpdateDownloadProgress((prog: any) => {
        setToastMsg(`Downloading update ${prog.percent || 0}%...`);
      });
      return () => unsub();
    }
  }, []);

  const runUpdateCheck = useCallback(async (silent = false) => {
    // Skip if already checking, downloading, or an update is already ready to install
    if (isUpdateBusyRef.current) return;
    if (updateStateRef.current === 'downloading' || updateStateRef.current === 'ready') return;

    isUpdateBusyRef.current = true;
    const currentVersion = appVersionRef.current;

    if (!silent) {
      setUpdateState('checking');
      setToastMsg('Checking qiro-studio releases...');
    }

    // Safety timeout: ensure checking never hangs longer than 5 seconds
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Update check timeout')), 5000)
    );

    try {
      let result: any = null;

      // 1. Try via Electron Main Process IPC with timeout race
      try {
        if (window.jarvisAPI?.checkForUpdates) {
          result = await Promise.race([
            window.jarvisAPI.checkForUpdates(),
            timeoutPromise,
          ]);
        }
      } catch (ipcErr: any) {
        if (!silent) console.warn('IPC check error/timeout, using direct fetch:', ipcErr);
      }

      // 2. Direct renderer fallback if IPC was not registered yet in running main process
      if (!result || result.error) {
        const repo = 'lonewolfFSD/qiro-studio';
        try {
          const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
            signal: AbortSignal.timeout(3500),
            headers: { 'Accept': 'application/vnd.github.v3+json' },
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data.tag_name) {
              const latestTag = data.tag_name;
              const isNewer = compareSemverLocal(latestTag, currentVersion) > 0;
              if (isNewer) {
                const asset = data.assets?.find((a: any) =>
                  a.name?.endsWith('.exe') || a.name?.endsWith('.msi')
                ) || data.assets?.[0];
                result = {
                  updateAvailable: true,
                  latestVersion: latestTag,
                  currentVersion,
                  releasesUrl: `https://github.com/${repo}/releases`,
                  downloadUrl: asset?.browser_download_url || data.html_url,
                  assetId: asset?.id,
                  fileName: asset?.name,
                  assetSize: asset?.size,
                };
              }
            }
          }
        } catch (netErr) {}

        if (!result) {
          result = {
            updateAvailable: false,
            message: `Up to date (v${currentVersion}). No new releases on GitHub.`,
          };
        }
      }

      if (result && result.updateAvailable) {
        if (result.alreadyDownloaded && result.downloadedPath) {
          setUpdateState('ready');
          setUpdateInfo(result);
          setToastMsg(`Update ${result.latestVersion || ''} ready to install!`);
          setTimeout(() => setToastMsg(null), 4000);
        } else if (window.jarvisAPI?.downloadUpdate) {
          setUpdateState('downloading');
          setToastMsg(`Downloading update ${result.latestVersion || ''} (0%)...`);
          try {
            const dlRes = await window.jarvisAPI.downloadUpdate({
              assetId: result.assetId,
              fileName: result.fileName,
              assetSize: result.assetSize,
              downloadUrl: result.downloadUrl,
            });
            if (dlRes?.success && dlRes?.downloadedPath) {
              setUpdateState('ready');
              setUpdateInfo({
                ...result,
                downloadedPath: dlRes.downloadedPath,
              });
              setToastMsg(`Update ${result.latestVersion || ''} ready! Click Restart & Install.`);
              setTimeout(() => setToastMsg(null), 5000);
            } else {
              setUpdateState('ready');
              setUpdateInfo(result);
              setToastMsg(`Auto-download interrupted. Click to open installer in browser.`);
            }
          } catch (dlErr: any) {
            setUpdateState('ready');
            setUpdateInfo(result);
            setToastMsg(`Download error. Click to open installer in browser.`);
          }
        } else {
          setUpdateState('ready');
          setUpdateInfo(result);
          setToastMsg(`Update ${result.latestVersion || ''} available!`);
          setTimeout(() => setToastMsg(null), 3500);
        }
      } else if (!silent) {
        setUpdateState('up-to-date');
        setToastMsg(result?.message || `You're on the latest version (v${currentVersion}).`);
        setTimeout(() => {
          setUpdateState('idle');
          setToastMsg(null);
        }, 3000);
      }
    } catch (err: any) {
      if (!silent) {
        setUpdateState('up-to-date');
        setToastMsg(`You're on the latest version (v${currentVersion}).`);
        setTimeout(() => {
          setUpdateState('idle');
          setToastMsg(null);
        }, 3000);
      }
    } finally {
      isUpdateBusyRef.current = false;
    }
  }, []);

  // Auto-detect updates on startup (after 5s), every 30 minutes, and when reconnecting online
  useEffect(() => {
    const startupTimer = setTimeout(() => {
      runUpdateCheck(true);
    }, 5000);

    const intervalId = setInterval(() => {
      runUpdateCheck(true);
    }, 30 * 60 * 1000);

    const handleOnline = () => {
      runUpdateCheck(true);
    };
    window.addEventListener('online', handleOnline);

    return () => {
      clearTimeout(startupTimer);
      clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
    };
  }, [runUpdateCheck]);

  const handleCheckOrRestart = async (e: React.MouseEvent) => {
    // If update is ready, click triggers restart to update
    if (updateState === 'ready') {
      try {
        if (window.jarvisAPI?.restartAndInstallUpdate) {
          window.jarvisAPI.restartAndInstallUpdate(updateInfo);
        } else {
          window.location.reload();
        }
      } catch (e) {
        window.location.reload();
      }
      return;
    }

    if (updateState === 'checking' || updateState === 'downloading') return;

    // Alt+Click shortcut to preview the wide "Restart to update" button
    if (e.altKey) {
      setUpdateState('ready');
      setUpdateInfo({ latestVersion: 'v2.6.0' });
      setToastMsg('Update v2.6.0 ready to apply');
      setTimeout(() => setToastMsg(null), 3500);
      return;
    }

    await runUpdateCheck(false);
  };

  return (
    <header className="h-10 px-4 flex items-center justify-between bg-[#f3f4f8] dark:bg-[#0e0f14] flex-shrink-0 select-none relative z-40">
      {/* Left: Window Drag Region & Unified Title / Chat Breadcrumb */}
      <div className="flex items-center gap-2 flex-1 h-full min-w-0 select-none" style={{ WebkitAppRegion: 'drag' } as any}>
        <div
          id="grokki-titlebar-left"
          className="flex items-center gap-1.5 min-w-0"
          style={{ WebkitAppRegion: 'no-drag' } as any}
        >
          {!isChatTab && (
            <span className="text-[12.5px] font-medium text-gray-800 dark:text-zinc-200 truncate">
              {title}
            </span>
          )}
        </div>
      </div>

      {/* Right: Chat Controls Portal + Update & Window Controls */}
      <WarmTooltipGroup delay={400} warmWindow={300} travel={320} lean={0}>
        <div className="flex items-center gap-0.5" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <div id="grokki-titlebar-right" className="flex items-center gap-0.5" />

          {/* Status Toast Banner (hidden while downloading since the progress label below shows it) */}
          {toastMsg && updateState !== 'downloading' && (
            <span className="text-[11px] font-medium text-gray-500 dark:text-zinc-400 px-2 animate-in fade-in duration-150">
              {toastMsg}
            </span>
          )}

          {/* Check for Updates / Downloading / Restart & Install Button */}
          {updateState === 'downloading' ? (
            <div className="h-7 px-2 rounded-md text-blue-600 dark:text-blue-400 flex items-center gap-1.5 select-none">
              <RefreshCw className="w-3.5 h-3.5 flex-shrink-0 animate-spin text-blue-500" />
              <span className="text-[11px] font-medium whitespace-nowrap font-mono">
                {toastMsg || 'Downloading update...'}
              </span>
            </div>
          ) : updateState === 'ready' ? (
            <WarmTooltip
              content={`Update ${updateInfo?.latestVersion || ''} ready — Click to install and restart`}
              side="bottom"
              surfaceColor="#f5f5f5"
              inkColor="#18181b"
              size="md"
              radius={8}
              gap={8}
              arrow
              popDuration={160}
              popScale={0.94}
              popBlur={4}
              showFuse={false}
            >
              <button
                type="button"
                onClick={handleCheckOrRestart}
                className="h-7 px-2 rounded-md border-none bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5 transition-colors cursor-pointer select-none group"
              >
                <RotateCcw className="w-3.5 h-3.5 flex-shrink-0 animate-pulse text-emerald-500 group-hover:rotate-180 transition-transform duration-300" />
                <span className="text-[11px] font-medium whitespace-nowrap">
                  Restart & Install
                </span>
              </button>
            </WarmTooltip>
          ) : (
            <WarmTooltip
              content={toastMsg || (updateState === 'up-to-date' ? `You're on the latest version (v${appVersion}).` : 'Check for updates')}
              side="bottom"
              surfaceColor="#f5f5f5"
              inkColor="#18181b"
              size="md"
              radius={8}
              gap={8}
              arrow
              popDuration={160}
              popScale={0.94}
              popBlur={4}
              showFuse={false}
            >
              <button
                type="button"
                onClick={handleCheckOrRestart}
                aria-label="Check for updates"
                disabled={updateState === 'checking'}
                className={`w-7 h-7 rounded-md border-none bg-transparent flex items-center justify-center transition-colors cursor-pointer ${
                  updateState === 'up-to-date'
                    ? 'text-emerald-500'
                    : 'text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {updateState === 'up-to-date' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${updateState === 'checking' ? 'animate-spin text-blue-500' : ''}`}
                  />
                )}
              </button>
            </WarmTooltip>
          )}

          <div className="w-px h-3.5 bg-gray-200 dark:bg-white/[0.08] mx-1" />

          {/* Minimize Button */}
          <WarmTooltip
            content="Minimize Window"
            side="bottom"
            surfaceColor="#f5f5f5"
            inkColor="#18181b"
            size="md"
            radius={8}
            gap={8}
            arrow
            popDuration={160}
            popScale={0.94}
            popBlur={4}
            showFuse={false}
          >
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Minimize Window"
              className="w-8 h-7 rounded-md border-none bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </WarmTooltip>

          {/* Maximize / Restore Button */}
          <WarmTooltip
            content={isMaximized ? 'Restore Down' : 'Maximize Window'}
            side="bottom"
            surfaceColor="#f5f5f5"
            inkColor="#18181b"
            size="md"
            radius={8}
            gap={8}
            arrow
            popDuration={160}
            popScale={0.94}
            popBlur={4}
            showFuse={false}
          >
            <button
              type="button"
              onClick={onMaximize}
              aria-label={isMaximized ? 'Restore Down' : 'Maximize Window'}
              className="w-8 h-7 rounded-md border-none bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors cursor-pointer"
            >
              {isMaximized ? (
                <svg
                  className="w-3 h-3 text-gray-500 dark:text-zinc-400"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <rect x="4.5" y="1.5" width="10" height="10" rx="1" />
                  <path d="M1.5 5.5v8a1 1 0 0 0 1 1h8" strokeLinecap="round" />
                </svg>
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>
          </WarmTooltip>

          {/* Close Button */}
          <WarmTooltip
            content="Close Window"
            side="bottom"
            surfaceColor="#f5f5f5"
            inkColor="#18181b"
            size="md"
            radius={8}
            gap={8}
            arrow
            popDuration={160}
            popScale={0.94}
            popBlur={4}
            showFuse={false}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Window"
              className="w-8 h-7 rounded-md border-none bg-transparent text-gray-500 dark:text-zinc-400 hover:text-white hover:bg-rose-500/80 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </WarmTooltip>
        </div>
      </WarmTooltipGroup>
    </header>
  );
});
