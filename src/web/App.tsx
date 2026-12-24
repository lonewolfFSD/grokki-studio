import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Sidebar, TabId } from './components/Sidebar';
import { ChatRightPane } from './components/ChatRightPane';
import { ArtifactCanvasPane, Artifact } from './components/ArtifactCanvasPane';
import { Header } from './components/Header';
import { UnsavedToast } from './components/UnsavedToast';
import { SkillWritingToast, SkillWritingState } from './components/SkillWritingToast';
import { MemoryTab } from './components/tabs/MemoryTab';
import { ChatTab } from './components/tabs/ChatTab';
import { VoiceModelsTab } from './components/tabs/VoiceModelsTab';
import { AiBrainTab } from './components/tabs/AiBrainTab';
import { PersonalizationTab } from './components/tabs/PersonalizationTab';
import { SkillsTab } from './components/tabs/SkillsTab';
import { ScheduledTasksTab } from './components/tabs/ScheduledTasksTab';
import { PluginsTab } from './components/tabs/PluginsTab';
import { AppearanceTab } from './components/tabs/AppearanceTab';
import { StudioSettingsTab } from './components/tabs/StudioSettingsTab';
import { AboutTab } from './components/tabs/AboutTab';
const ImageStudioTab = React.lazy(() => import('./components/tabs/ImageStudioTab'));
const OfficeStudioTab = React.lazy(() => import('./components/tabs/OfficeStudioTab'));
import { SettingsModal, SettingsSection } from './components/SettingsModal';
import { ChatLockModal, LockedChatScreen } from './components/ChatLockModal';
import { JarvisConfig, GoogleProfile, SystemInfo, Conversation, ChatLockMethod, ActiveModelPull } from './types/jarvis';
import { useConversations } from './hooks/useConversations';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { DEFAULT_HOTKEYS, getEffectiveHotkeys, matchesHotkey } from './utils/hotkeys';
import { ErrorBoundary } from './components/ErrorBoundary';
import GlowCursor from './components/GlowCursor';
import { SmoothCursor } from '@/components/ui/smooth-cursor';
import { Preloader } from './components/Preloader';
import { OnboardingModal } from './components/OnboardingModal';

const DEFAULT_CONFIG: JarvisConfig = {
  provider: 'gemini',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  groqApiKey: '',
  groqModel: 'openai/gpt-oss-120b',
  groqVisionModel: 'qwen/qwen3.8-27b',
  ollamaEndpoint: 'http://127.0.0.1:11434',
  ollamaModel: 'llama3.2',
  openrouterApiKey: '',
  openrouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
  openaiApiKey: '',
  openaiModel: 'gpt-4o',
  grokApiKey: '',
  grokModel: 'grok-2-1212',
  deepseekApiKey: '',
  deepseekModel: 'deepseek-chat',
  qwenApiKey: '',
  qwenModel: 'qwen-max',
  omnirouteApiKey: '',
  omnirouteModel: 'auto',
  omnirouteEndpoint: 'http://localhost:20128/v1',
  cachedProviderModels: {},
  omnirouterApiKey: '',
  omnirouterModel: 'omnirouter/auto',
  omnirouterEndpoint: 'https://api.omnirouter.ai/v1',
  litellmApiKey: '',
  litellmModel: 'gpt-4o',
  litellmEndpoint: 'http://localhost:4000/v1',
  bifrostApiKey: '',
  bifrostModel: 'auto',
  bifrostEndpoint: 'http://localhost:8080/v1',
  portkeyApiKey: '',
  portkeyModel: 'auto',
  portkeyEndpoint: 'https://api.portkey.ai/v1',
  heliconeApiKey: '',
  heliconeModel: 'gpt-4o',
  heliconeEndpoint: 'https://oai.helicone.ai/v1',
  routellmApiKey: '',
  routellmModel: 'router-mf',
  routellmEndpoint: 'http://localhost:6060/v1',
  newapiApiKey: '',
  newapiModel: 'auto',
  newapiEndpoint: 'http://localhost:3000/v1',
  higressApiKey: '',
  higressModel: 'auto',
  higressEndpoint: 'http://localhost:8080/v1',
  clawrouterApiKey: '',
  clawrouterModel: 'auto',
  clawrouterEndpoint: 'http://localhost:8000/v1',
  freellmapiApiKey: '',
  freellmapiModel: 'auto',
  freellmapiEndpoint: 'http://localhost:3001/v1',
  ttsVoice: 'expr-voice-2-f',
  ttsProvider: 'grokki_voice',
  grokkiVoiceId: 'expr-voice-2-f',
  grokkiVoiceName: 'Bella',
  elevenlabsApiKey: '',
  elevenlabsVoiceId: 'JBFqnCBsd6RMkjVDRZzb',
  elevenlabsVoiceName: 'George',
  elevenlabsModel: 'eleven_v3',
  ttsEnabled: true,
  wakeWordEnabled: true,
  musicProvider: 'spotify',
  hotkey: 'Alt+Q',
  hotkeys: DEFAULT_HOTKEYS,
  userName: '',
  userNickname: '',
  userTone: 'companion',
  userBio: '',
  dashboardTheme: 'light',
  launchOnStartup: false,
  autoOpenStudioOnStartup: false,
  closeAction: 'tray',
  launchMode: 'windowed',
  alwaysOnTop: false,
  showSplashScreen: true,
  showIslandOnStartup: false,
  streamingAnimation: true,
  streamingSpeed: 'fast',
  sendOnEnter: true,
  soundEffectsEnabled: true,
  autoCheckUpdates: true,
  hardwareAcceleration: true,
  chatBackgroundGradient: false,
  companionEnabled: false,
  chatBackgroundEffect: 'grokki-threads',
  chatBackgroundNoise: false,
  glowCursorEnabled: false,
  smoothCursorEnabled: false,
  smoothScroll: false,
  smoothScrollIntensity: 5,
  openwaUrl: 'http://localhost:2785',
  openwaApiKey: '',
  openwaSessionId: 'default',
  openwaEngine: 'whatsapp-web.js',
  openwaEnabled: true,
  openwaPreferGateway: true,
};

export const App: React.FC = () => {
  const [showPreloader, setShowPreloader] = useState(true);
  // Defer mounting the heavy dashboard tree until the Preloader entrance motion settles (~1.1s)
  // so 100% of the main thread stays free for a locked 60/120fps intro animation.
  const [appShellReady, setAppShellReady] = useState(false);
  const [splitMode, setSplitMode] = useState<'none' | 'right' | 'down'>('none');
  const [splitConversationId, setSplitConversationId] = useState<string | null>(null);
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [isSplitResizing, setIsSplitResizing] = useState(false);
  const [isRightPaneOpen, setIsRightPaneOpen] = useState(false);
  const [rightPaneWidth, setRightPaneWidth] = useState(360);
  const [isRightPaneResizing, setIsRightPaneResizing] = useState(false);
  const splitContainerRef = React.useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isSplitResizing) return;
    const onMove = (e: MouseEvent) => {
      const el = splitContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (splitMode === 'right' && rect.width > 0) {
        const pct = ((e.clientX - rect.left) / rect.width) * 100;
        setSplitRatio(Math.min(75, Math.max(25, pct)));
      } else if (splitMode === 'down' && rect.height > 0) {
        const pct = ((e.clientY - rect.top) / rect.height) * 100;
        setSplitRatio(Math.min(75, Math.max(25, pct)));
      }
    };
    const onUp = () => setIsSplitResizing(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isSplitResizing, splitMode]);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem('grokki_onboarding_completed') !== 'true';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<TabId>('chat');
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [settingsActiveSection, setSettingsActiveSection] = useState<SettingsSection>('settings');

  const handleOpenSettings = useCallback((section?: SettingsSection) => {
    if (section) setSettingsActiveSection(section);
    setIsSettingsModalOpen(true);
  }, []);

  const handleSelectTab = useCallback((tab: TabId) => {
    if (
      tab === 'settings' ||
      tab === 'appearance' ||
      tab === 'profile' ||
      tab === 'about' ||
      tab === 'voice' ||
      tab === 'ai'
    ) {
      handleOpenSettings(tab as SettingsSection);
    } else if (tab === 'google' || tab === 'workspace') {
      setActiveTab('plugins');
    } else {
      setActiveTab(tab);
    }
  }, [handleOpenSettings]);
  const [config, setConfig] = useState<JarvisConfig>(DEFAULT_CONFIG);
  const [originalConfig, setOriginalConfig] = useState<JarvisConfig>(DEFAULT_CONFIG);
  const [hasUnsaved, setHasUnsaved] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [saving, setSaving] = useState(false);

  const [googleConnected, setGoogleConnected] = useState(false);
  const [googleProfile, setGoogleProfile] = useState<GoogleProfile | null>(null);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  useSmoothScroll(!!config.smoothScroll, config.smoothScrollIntensity ?? 5, activeTab);

  const {
    conversations,
    activeConversation,
    activeConversationId,
    selectConversation,
    createConversation,
    deleteConversation,
    renameConversation,
    togglePinConversation,
    toggleArchiveConversation,
    setConversationLock,
    updateActiveMessages,
    updateConversationMessages,
    updateConversationMeta,
  } = useConversations();

  const [activeWorkspaceRoot, setActiveWorkspaceRoot] = useState<string>('');
  const [activeWorkspaceName, setActiveWorkspaceName] = useState<string>('');
  const [activeArtifact, setActiveArtifact] = useState<Artifact | null>(null);
  const [canvasWidth, setCanvasWidth] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('grokki_canvas_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (parsed >= 380 && parsed <= (typeof window !== 'undefined' ? window.innerWidth - 100 : 2000)) {
          return parsed;
        }
      }
    } catch (_) {}
    return typeof window !== 'undefined' ? Math.min(960, Math.max(520, Math.round(window.innerWidth * 0.48))) : 600;
  });
  const [isCanvasResizing, setIsCanvasResizing] = useState(false);

  useEffect(() => {
    if (window.jarvisAPI?.getWorkspaceRoot) {
      window.jarvisAPI.getWorkspaceRoot().then((res) => {
        if (res && res.workspaceRoot) {
          setActiveWorkspaceRoot(res.workspaceRoot);
          setActiveWorkspaceName(res.folderName || res.workspaceRoot.split('\\').pop() || 'Project');
        }
      }).catch(console.error);
    }
  }, []);

  const handleSelectWorkspaceFolder = useCallback(async () => {
    if (window.jarvisAPI?.selectWorkspaceFolder) {
      const res = await window.jarvisAPI.selectWorkspaceFolder();
      if (res && res.success && res.workspaceRoot) {
        setActiveWorkspaceRoot(res.workspaceRoot);
        const name = res.folderName || res.workspaceRoot.split('\\').pop() || 'Project';
        setActiveWorkspaceName(name);
        if (activeConversationId) {
          updateConversationMeta(activeConversationId, {
            workspaceRoot: res.workspaceRoot,
            workspaceName: name,
          });
        }
      }
    }
  }, [activeConversationId, updateConversationMeta]);

  const [appMode, setAppMode] = useState<'chat' | 'agent'>(() => {
    try {
      return (localStorage.getItem('grokki_app_mode') as 'chat' | 'agent') || 'chat';
    } catch (_) {
      return 'chat';
    }
  });

  const handleSetAppMode = useCallback((mode: 'chat' | 'agent') => {
    setAppMode(mode);
    try {
      localStorage.setItem('grokki_app_mode', mode);
    } catch (_) {}

    const current = conversations.find((c) => c.id === activeConversationId);
    const currentMode = current ? (current.mode === 'agent' ? 'agent' : 'chat') : null;

    if (currentMode !== mode) {
      const candidate = conversations
        .filter((c) => (mode === 'agent' ? c.mode === 'agent' : c.mode !== 'agent') && !c.isArchived)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];

      if (candidate) {
        selectConversation(candidate.id);
      } else {
        createConversation({
          mode,
          workspaceRoot: mode === 'agent' ? (activeWorkspaceRoot || undefined) : undefined,
          workspaceName: mode === 'agent' ? (activeWorkspaceName || undefined) : undefined,
        });
      }
    }
  }, [conversations, activeConversationId, selectConversation, createConversation, activeWorkspaceRoot, activeWorkspaceName]);

  // Ensure active conversation aligns with current appMode on load
  useEffect(() => {
    if (!conversations || conversations.length === 0) return;
    const current = conversations.find((c) => c.id === activeConversationId);
    if (current) {
      const currentMode = current.mode === 'agent' ? 'agent' : 'chat';
      if (currentMode !== appMode) {
        const candidate = conversations
          .filter((c) => (appMode === 'agent' ? c.mode === 'agent' : c.mode !== 'agent') && !c.isArchived)
          .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
        if (candidate) {
          selectConversation(candidate.id);
        } else {
          createConversation({
            mode: appMode,
            workspaceRoot: appMode === 'agent' ? (activeWorkspaceRoot || undefined) : undefined,
            workspaceName: appMode === 'agent' ? (activeWorkspaceName || undefined) : undefined,
          });
        }
      }
    }
  }, []);

  const [thinkingConvoIds, setThinkingConvoIds] = useState<Set<string>>(() => new Set());

  const handleSetConvoThinking = useCallback((convoId: string, isThinking: boolean) => {
    setThinkingConvoIds((prev) => {
      const next = new Set(prev);
      if (isThinking) {
        next.add(convoId);
      } else {
        next.delete(convoId);
      }
      return next;
    });
  }, []);

  const [unlockedConvoIds, setUnlockedConvoIds] = useState<Set<string>>(() => new Set());
  const [lockModalState, setLockModalState] = useState<{
    isOpen: boolean;
    mode: 'setup' | 'unlock' | 'remove';
    conversation: Conversation | null;
  }>({
    isOpen: false,
    mode: 'setup',
    conversation: null,
  });

  const handleOpenLockModal = useCallback((convo: Conversation, mode: 'setup' | 'unlock' | 'remove') => {
    setLockModalState({
      isOpen: true,
      mode,
      conversation: convo,
    });
  }, []);

  const handleCloseLockModal = useCallback(() => {
    setLockModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handleLockConfirmed = useCallback(
    (id: string, method: ChatLockMethod, passwordHash?: string) => {
      setConversationLock(id, { isLocked: true, lockMethod: method, lockPasswordHash: passwordHash });
      setUnlockedConvoIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [setConversationLock]
  );

  const handleUnlockConfirmed = useCallback((id: string) => {
    setUnlockedConvoIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const handleRemoveLockConfirmed = useCallback(
    (id: string) => {
      setConversationLock(id, { isLocked: false });
      setUnlockedConvoIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
    [setConversationLock]
  );

  const handleRelockConversation = useCallback((id: string) => {
    setUnlockedConvoIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  const [playingVoice, setPlayingVoice] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);



  // Initialize theme from config
  const theme = config.dashboardTheme === 'dark' ? 'dark' : 'light';

  // Seamlessly hand over from instant HTML pulse loader to app / Preloader once initial state is mounted
  useEffect(() => {
    const dismiss = () => {
      if (typeof (window as any).dismissAppLaunchLoader === 'function') {
        (window as any).dismissAppLaunchLoader();
      }
    };
    // Dismiss after React completes first paint and layout
    const raf = requestAnimationFrame(() => {
      const timer = setTimeout(dismiss, 100);
      return () => clearTimeout(timer);
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const isDark = config.dashboardTheme === 'dark';
    try {
      localStorage.setItem('grokki_theme', isDark ? 'dark' : 'light');
    } catch {}
    document.documentElement.removeAttribute('data-theme');
    document.body.removeAttribute('data-theme');
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
    document.body.classList.toggle('dark', isDark);
    document.body.classList.toggle('light', !isDark);
  }, [config.dashboardTheme]);

  // Apply live typography, contrast & Dark Theme preset/custom colors across the entire UI
  useEffect(() => {
    const fontMap: Record<string, string> = {
      system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      inter: '"Inter", system-ui, sans-serif',
      geist: '"Geist", system-ui, sans-serif',
      jakarta: '"Plus Jakarta Sans", system-ui, sans-serif',
      mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
    };
    const chosenFont = fontMap[config.uiFontFamily || 'system'] || fontMap.system;
    const baseSize = Number(config.uiFontSize) || 14;
    const rootPx = Math.round((baseSize / 14) * 16 * 100) / 100;
    document.documentElement.style.fontSize = `${rootPx}px`;
    document.body.style.fontFamily = chosenFont;

    const isDark = config.dashboardTheme === 'dark';
    const bg = (isDark ? (config.darkBgColor || '#070708') : (config.lightBgColor || '#FFFFFF')).trim();
    const fg = (isDark ? (config.darkFgColor || '#FFFFFF') : (config.lightFgColor || '#111827')).trim();
    const accent = (isDark ? (config.darkAccentColor || '#2F71E3') : (config.lightAccentColor || '#2F71E3')).trim();
    const strongContrast = config.uiContrast === 'strong';

    let styleEl = document.getElementById('grokki-appearance-overrides') as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'grokki-appearance-overrides';
      document.head.appendChild(styleEl);
    }

    const customDarkCss = isDark && bg && bg.toLowerCase() !== '#070708' && bg.toLowerCase() !== '#070709'
      ? `
        html.dark body,
        html.dark .dark\\:bg-\\[\\#070709\\],
        html.dark .dark\\:bg-\\[\\#0a0a0c\\] {
          background-color: ${bg} !important;
        }
        html.dark .dark\\:bg-\\[\\#0f0f13\\],
        html.dark .dark\\:bg-\\[\\#0c0d12\\],
        html.dark .dark\\:bg-\\[\\#111218\\] {
          background-color: color-mix(in srgb, ${bg} 86%, #ffffff 14%) !important;
        }
      `
      : '';

    const customLightCss = !isDark && bg && bg.toLowerCase() !== '#ffffff'
      ? `
        html.light body,
        html.light .bg-white,
        html.light .bg-\\[\\#f8f9fc\\] {
          background-color: ${bg} !important;
        }
        html.light .bg-gray-50,
        html.light .bg-gray-100 {
          background-color: color-mix(in srgb, ${bg} 92%, #000000 8%) !important;
        }
      `
      : '';

    const customFgCss = isDark && fg && fg.toLowerCase() !== '#ffffff'
      ? `
        html.dark body,
        html.dark .dark\\:text-gray-100,
        html.dark .dark\\:text-zinc-100,
        html.dark .dark\\:text-white {
          color: ${fg} !important;
        }
      `
      : !isDark && fg && fg.toLowerCase() !== '#111827'
      ? `
        html.light body,
        html.light .text-gray-900,
        html.light .text-gray-800 {
          color: ${fg} !important;
        }
      `
      : '';

    const customAccentCss = accent && accent.toLowerCase() !== '#2f71e3'
      ? `
        :root { --grokki-accent: ${accent}; }
        .bg-blue-600, .dark\\:bg-blue-500 { background-color: ${accent} !important; }
        .text-blue-500, .dark\\:text-blue-400 { color: ${accent} !important; }
      `
      : '';

    const contrastCss = strongContrast
      ? `
        html.dark .dark\\:border-\\[\\#1e2029\\],
        html.dark .dark\\:border-\\[\\#1f1f22\\],
        html.dark .dark\\:border-white\\/\\[0\\.06\\],
        html.dark .dark\\:border-white\\/\\[0\\.08\\] {
          border-color: rgba(255, 255, 255, 0.22) !important;
        }
        html.light .border-gray-200,
        html.light .border-\\[\\#e4e4eb\\] {
          border-color: rgba(0, 0, 0, 0.22) !important;
        }
      `
      : '';

    styleEl.textContent = `
      body, .font-sans { font-family: ${chosenFont} !important; }
      ${customDarkCss}
      ${customLightCss}
      ${customFgCss}
      ${customAccentCss}
      ${contrastCss}
    `;
  }, [
    config.uiFontFamily,
    config.uiFontSize,
    config.uiContrast,
    config.dashboardTheme,
    config.darkThemePreset,
    config.darkBgColor,
    config.darkFgColor,
    config.darkAccentColor,
    config.lightThemePreset,
    config.lightBgColor,
    config.lightFgColor,
    config.lightAccentColor,
  ]);

  // Global capture listener: open any <a> link in the user's external system browser
  useEffect(() => {
    const handleGlobalLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest?.('a') as HTMLAnchorElement | null;
      if (!anchor) return;
      const url = anchor.getAttribute('data-external-href') || anchor.getAttribute('href') || '';
      if (url && (url !== '#' || anchor.hasAttribute('data-external-href'))) {
        if (url.startsWith('#') && !anchor.hasAttribute('data-external-href')) return;
        if (url.startsWith('javascript:')) return;
        e.preventDefault();
        e.stopPropagation();
        anchor.removeAttribute('target');
        window.jarvisAPI?.openUrl(url).catch((err) => console.warn('[App] openUrl failed:', err));
      }
    };

    document.addEventListener('click', handleGlobalLinkClick, true);
    document.addEventListener('auxclick', handleGlobalLinkClick, true);
    return () => {
      document.removeEventListener('click', handleGlobalLinkClick, true);
      document.removeEventListener('auxclick', handleGlobalLinkClick, true);
    };
  }, []);

  // Load initial settings and system info from Electron preload
  useEffect(() => {
    const api = window.jarvisAPI;
    if (!api) return;

    api.getConfig().then((cfg) => {
      if (cfg) {
        const merged = { ...DEFAULT_CONFIG, ...cfg };
        setConfig(merged);
        setOriginalConfig(merged);
        if (merged.showSplashScreen === false) {
          setShowPreloader(false);
          setAppShellReady(true);
        }
        // Persist onboarding completion via userData config so updates/reinstalls never re-trigger onboarding
        if ((merged as any).onboardingCompleted === true || (merged.userName && merged.userName.trim() !== '')) {
          setShowOnboarding(false);
          try {
            localStorage.setItem('grokki_onboarding_completed', 'true');
          } catch {}
        }
        const isDark = merged.dashboardTheme === 'dark';
        try {
          localStorage.setItem('grokki_theme', isDark ? 'dark' : 'light');
        } catch {}
        document.documentElement.removeAttribute('data-theme');
        document.body.removeAttribute('data-theme');
        document.documentElement.classList.toggle('dark', isDark);
        document.documentElement.classList.toggle('light', !isDark);
        document.body.classList.toggle('dark', isDark);
        document.body.classList.toggle('light', !isDark);
      }
    });

    loadGoogleStatus();

    const handleTriggerOnboarding = () => setShowOnboarding(true);
    window.addEventListener('grokki:open-onboarding', handleTriggerOnboarding);
    (window as any).openGrokkiOnboarding = handleTriggerOnboarding;

    if (api.getSystemInfo) {
      api.getSystemInfo().then((info) => {
        if (info) setSystemInfo(info);
      });
    }

    if (api.isDashboardMaximized) {
      api.isDashboardMaximized().then((max) => {
        setIsMaximized(!!max);
      });
    }

    let unsubMax: (() => void) | undefined;
    if (api.onMaximizedChange) {
      unsubMax = api.onMaximizedChange((max) => {
        setIsMaximized(max);
      });
    }

    if (api.onConfigUpdated) {
      api.onConfigUpdated((updated) => {
        const merged = { ...DEFAULT_CONFIG, ...updated };
        setConfig(merged);
        setOriginalConfig(merged);
        setHasUnsaved(false);
      });
    }

    let unsubGoogleConn: (() => void) | undefined;
    if (api.onGoogleConnected) {
      unsubGoogleConn = api.onGoogleConnected((profile) => {
        setGoogleConnected(true);
        setGoogleProfile(profile || null);
      });
    }

    let unsubGoogleDisconn: (() => void) | undefined;
    if (api.onGoogleDisconnected) {
      unsubGoogleDisconn = api.onGoogleDisconnected(() => {
        setGoogleConnected(false);
        setGoogleProfile(null);
      });
    }

    let unsubWorkspaceRefresh: (() => void) | undefined;
    if (api.onRefreshWorkspaceStatus) {
      unsubWorkspaceRefresh = api.onRefreshWorkspaceStatus(() => {
        loadGoogleStatus();
      });
    }

    const handleWindowFocus = () => {
      loadGoogleStatus();
    };
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      if (unsubMax) unsubMax();
      if (unsubGoogleConn) unsubGoogleConn();
      if (unsubGoogleDisconn) unsubGoogleDisconn();
      if (unsubWorkspaceRefresh) unsubWorkspaceRefresh();
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('grokki:open-onboarding', handleTriggerOnboarding);
      delete (window as any).openGrokkiOnboarding;
    };
  }, []);

  const loadGoogleStatus = async () => {
    const api = window.jarvisAPI;
    if (!api?.getGoogleStatus) return;
    try {
      const res = await api.getGoogleStatus();
      if (res && res.connected) {
        setGoogleConnected(true);
        setGoogleProfile(res.profile || null);
      } else {
        setGoogleConnected(false);
        setGoogleProfile(null);
      }
    } catch (e) {
      setGoogleConnected(false);
      setGoogleProfile(null);
    }
  };

  const handleSwitchGoogle = async () => {
    try {
      if (window.jarvisAPI?.disconnectGoogle) {
        await window.jarvisAPI.disconnectGoogle();
      }
      if (window.jarvisAPI?.connectGoogle) {
        await window.jarvisAPI.connectGoogle();
        await loadGoogleStatus();
      }
    } catch (e) {
      console.error('Failed to switch Google account:', e);
    }
  };

  const handleDisconnectGoogle = async () => {
    try {
      if (window.jarvisAPI?.disconnectGoogle) {
        await window.jarvisAPI.disconnectGoogle();
        await loadGoogleStatus();
      }
    } catch (e) {
      console.error('Failed to disconnect Google:', e);
    }
  };

  // Track unsaved changes, and immediately persist voice engine / ElevenLabs settings so ChatTab & Island use them right away
  const handleConfigChange = useCallback((patch: Partial<JarvisConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      const isImmediateVoicePatch =
        'ttsProvider' in patch ||
        'elevenlabsApiKey' in patch ||
        'elevenlabsVoiceId' in patch ||
        'elevenlabsVoiceName' in patch ||
        'elevenlabsModel' in patch ||
        'ttsVoice' in patch ||
        'ttsEnabled' in patch;
      if (isImmediateVoicePatch && window.jarvisAPI?.saveConfig) {
        window.jarvisAPI.saveConfig(next);
        setOriginalConfig((orig) => ({ ...orig, ...patch }));
      } else {
        setHasUnsaved(true);
      }
      return next;
    });
  }, []);

  // Immediate save for chat model selection (syncs with AiBrainTab and persists)
  const handleChatModelChange = useCallback((patch: Partial<JarvisConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    setOriginalConfig((prev) => ({ ...prev, ...patch }));
    if (window.jarvisAPI?.saveConfig) {
      window.jarvisAPI.saveConfig(patch);
    }
  }, []);

  // Global Local Model Download State (persists across SettingsModal close/open & updates ChatTab)
  const [activeModelPull, setActiveModelPull] = useState<ActiveModelPull | null>(null);

  useEffect(() => {
    if (window.jarvisAPI?.getActiveOllamaPull) {
      window.jarvisAPI.getActiveOllamaPull().then((active) => {
        if (active && !active.completed) {
          const installed = config.cachedProviderModels?.ollama || [];
          if (active.percent === 0 && installed.some((m: string) => m === active.modelName || m.startsWith(active.modelName))) {
            window.jarvisAPI?.dismissOllamaPull?.().catch(() => {});
            return;
          }
          setActiveModelPull(active);
        }
      }).catch(() => {});
    }

    if (window.jarvisAPI?.onOllamaPullProgress) {
      const unsub = window.jarvisAPI.onOllamaPullProgress((data: any) => {
        if (!data) {
          setActiveModelPull(null);
          return;
        }
        if (data.status === 'success' || data.percent >= 100 || data.completed === true) {
          setActiveModelPull({
            modelName: data.modelName,
            status: 'success',
            percent: 100,
            completed: true,
          });
          if (window.jarvisAPI?.checkOllamaStatus) {
            window.jarvisAPI.checkOllamaStatus(config.ollamaEndpoint).then((res) => {
              if (res?.models) {
                handleConfigChange({
                  ollamaModel: data.modelName,
                  cachedProviderModels: {
                    ...(config.cachedProviderModels || {}),
                    ollama: res.models,
                  },
                });
              }
            }).catch(() => {});
          }
          setTimeout(() => {
            setActiveModelPull(null);
          }, 2500);
        } else if (data.status === 'error' || data.error) {
          setActiveModelPull({
            modelName: data.modelName,
            status: 'error',
            percent: 0,
            error: data.error || 'Failed to download model',
          });
          setTimeout(() => {
            setActiveModelPull(null);
          }, 3500);
        } else {
          setActiveModelPull({
            modelName: data.modelName,
            status: data.status,
            percent: data.percent,
            completed: false,
            total: data.total,
          });
        }
      });
      return () => unsub();
    }
  }, [config.ollamaEndpoint, config.cachedProviderModels, handleConfigChange]);

  // Listen for background HuggingFace GGUF / llama.cpp runtime download progress + check interrupted downloads on startup
  useEffect(() => {
    window.jarvisAPI?.getGrokkiLocalStatus?.().then((st) => {
      if (st?.incompleteDownload) {
        const inc = st.incompleteDownload;
        const name = inc.filePath.split('/').pop() || inc.localFileName;
        setActiveModelPull({
          modelName: `${name} (${inc.percent}% interrupted — open Local Providers to resume)`,
          status: 'error',
          percent: inc.percent || 0,
          completed: false,
          error: 'Previous download was interrupted.',
        });
      }
    }).catch(() => {});

    if (window.jarvisAPI?.onGrokkiLocalProgress) {
      const unsub = window.jarvisAPI.onGrokkiLocalProgress((prog: any) => {
        if (prog?.cancelled || prog?.status === 'cancelled') {
          setActiveModelPull(null);
          return;
        }
        const label =
          prog.type === 'runtime'
            ? 'Local Engine (llama.cpp)'
            : prog.fileName
            ? prog.fileName.split('__').pop() || prog.fileName
            : prog.repoId || 'HuggingFace GGUF';
        const isDone = prog.percent >= 100 || /ready/i.test(prog.status || '');
        if (isDone) {
          setActiveModelPull({
            modelName: label,
            status: 'success',
            percent: 100,
            completed: true,
          });
          setTimeout(() => {
            setActiveModelPull(null);
          }, 3000);
        } else {
          setActiveModelPull({
            modelName: label,
            status: prog.status || 'Downloading...',
            percent: prog.percent || 0,
            completed: false,
          });
        }
      });
      return () => unsub();
    }
  }, []);

  const handlePullModel = useCallback(async (modelTag: string) => {
    const target = modelTag.trim();
    if (!target) return;

    // Detect if an installation is already running in background
    if (window.jarvisAPI?.getActiveOllamaPull) {
      try {
        const active = await window.jarvisAPI.getActiveOllamaPull();
        if (active && !active.completed) {
          setActiveModelPull(active);
          if (active.modelName === target) {
            return;
          }
        }
      } catch (_) {}
    }

    setActiveModelPull({
      modelName: target,
      status: 'Starting pull...',
      percent: 0,
      completed: false,
    });
    try {
      if (window.jarvisAPI?.pullOllamaModel) {
        const res = await window.jarvisAPI.pullOllamaModel({
          modelName: target,
          endpoint: config.ollamaEndpoint,
        });
        if (res?.alreadyRunning && res?.runningModel) {
          setActiveModelPull({
            modelName: res.runningModel,
            status: 'Downloading...',
            percent: res.percent || 0,
            completed: false,
          });
        }
      }
    } catch (err: any) {
      console.error('Failed to pull model:', err);
      setActiveModelPull({
        modelName: target,
        status: 'error',
        percent: 0,
        error: err.message || 'Download failed',
      });
      setTimeout(() => setActiveModelPull(null), 4000);
    }
  }, [config.ollamaEndpoint]);

  // Global Qiro Skill Writing State (persists across all tabs & does not auto-hide on finish)
  const [skillWritingState, setSkillWritingState] = useState<SkillWritingState>({ status: 'idle' });
  const [pendingSkillMarkdown, setPendingSkillMarkdown] = useState<string | null>(null);

  const handleStartSkillGeneration = useCallback(async (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;

    setSkillWritingState({
      status: 'generating',
      prompt: trimmed,
    });

    try {
      let rawResult = '';
      if (window.jarvisAPI?.generateSkill) {
        const res = await window.jarvisAPI.generateSkill(trimmed);
        if (res && res.success && res.markdown) {
          rawResult = res.markdown;
        } else if (res && res.error) {
          throw new Error(res.error);
        }
      }

      if (!rawResult && window.jarvisAPI?.executeAI) {
        const res = await window.jarvisAPI.executeAI(trimmed, { isSkillGeneration: true });
        if (res && (res.reply || res.message)) {
          rawResult = (res.reply || res.message || '').trim();
        }
      }

      if (!rawResult) {
        throw new Error('No skill playbook was generated.');
      }

      let cleaned = rawResult.trim();
      if (cleaned.startsWith('```markdown')) {
        cleaned = cleaned.replace(/^```markdown\s*/i, '').replace(/\s*```$/, '');
      } else if (cleaned.startsWith('```md')) {
        cleaned = cleaned.replace(/^```md\s*/i, '').replace(/\s*```$/, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```\w*\s*/, '').replace(/\s*```$/, '');
      }

      setSkillWritingState({
        status: 'ready',
        prompt: trimmed,
        markdown: cleaned.trim(),
      });
      setPendingSkillMarkdown(cleaned.trim());
    } catch (err: any) {
      console.error('[App] Skill generation failed:', err);
      setSkillWritingState({
        status: 'error',
        prompt: trimmed,
        error: err.message || 'Failed to generate skill playbook.',
      });
    }
  }, []);

  const handleOpenSkillInEditor = useCallback(() => {
    if (skillWritingState.markdown) {
      setPendingSkillMarkdown(skillWritingState.markdown);
    }
    setSkillWritingState({ status: 'idle' });
    setActiveTab('skills');
  }, [skillWritingState.markdown]);

  const handleToggleTheme = useCallback(() => {
    setConfig((prev) => {
      const nextTheme = (prev.dashboardTheme || 'light') === 'dark' ? 'light' : 'dark';
      const isDark = nextTheme === 'dark';
      document.documentElement.removeAttribute('data-theme');
      document.body.removeAttribute('data-theme');
      document.documentElement.classList.toggle('dark', isDark);
      document.documentElement.classList.toggle('light', !isDark);
      document.body.classList.toggle('dark', isDark);
      document.body.classList.toggle('light', !isDark);
      setOriginalConfig((orig) => ({ ...orig, dashboardTheme: nextTheme }));
      if (window.jarvisAPI?.saveConfig) {
        window.jarvisAPI.saveConfig({ dashboardTheme: nextTheme });
      }
      return { ...prev, dashboardTheme: nextTheme };
    });
  }, []);

  const handleReset = useCallback(() => {
    setConfig(originalConfig);
    setHasUnsaved(false);
  }, [originalConfig]);

  const handleSave = useCallback(async () => {
    const api = window.jarvisAPI;
    if (!api?.saveConfig) return;
    setSaving(true);
    try {
      const startTime = Date.now();
      const saved = await api.saveConfig(config);
      const elapsed = Date.now() - startTime;
      if (elapsed < 1000) {
        await new Promise((resolve) => setTimeout(resolve, 1000 - elapsed));
      }
      const merged = { ...DEFAULT_CONFIG, ...saved };
      setConfig(merged);
      setOriginalConfig(merged);
      setHasUnsaved(false);
    } catch (err: any) {
      console.error('Failed to save changes:', err);
    } finally {
      setSaving(false);
    }
  }, [config]);

  // Close guard: if dirty, shake the toast; else close
  const handleClose = useCallback(() => {
    if (hasUnsaved) {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 450);
      return;
    }
    if (window.jarvisAPI?.closeDashboard) {
      window.jarvisAPI.closeDashboard();
    } else {
      window.close();
    }
  }, [hasUnsaved]);

  const handleMinimize = useCallback(() => {
    if (window.jarvisAPI?.minimizeDashboard) {
      window.jarvisAPI.minimizeDashboard();
    }
  }, []);

  const handleMaximize = useCallback(() => {
    if (window.jarvisAPI?.maximizeDashboard) {
      window.jarvisAPI.maximizeDashboard();
    }
  }, []);

  // Voice Sample Preview
  const handlePreviewVoice = useCallback(async (
    voiceId: string,
    customText?: string,
    options?: {
      provider?: 'grokki' | 'grokki_voice' | 'elevenlabs' | 'voicestudio';
      apiKey?: string;
      previewUrl?: string;
      endpoint?: string;
      language?: string;
      langCode?: string;
      gender?: 'female' | 'male';
    }
  ) => {
    if (playingVoice === voiceId) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setPlayingVoice(null);
      return;
    }

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    const textToSpeak = customText || `Hello! I am ready to assist you on Windows.`;
    setPlayingVoice(voiceId);

    try {
      const providerToUse = options?.provider || config.ttsProvider || 'grokki_voice';
      const apiKeyToUse = (options?.apiKey !== undefined ? options.apiKey : config.elevenlabsApiKey) || '';

      // Helper for direct browser ElevenLabs synthesis
      const synthesizeElevenLabsDirect = async (text: string, vId: string, key: string, prefModel: string) => {
        const clean = text.replace(/[*#`_~\[\]]/g, '').trim().slice(0, 500);
        if (!clean || !key.trim()) return null;
        const rawVoiceId = String(vId || 'JBFqnCBsd6RMkjVDRZzb').split('__')[0];
        const targetVoice =
          rawVoiceId &&
          !rawVoiceId.startsWith('af_') &&
          !rawVoiceId.startsWith('am_') &&
          !rawVoiceId.startsWith('bf_') &&
          !rawVoiceId.startsWith('bm_')
            ? rawVoiceId
            : 'JBFqnCBsd6RMkjVDRZzb';
        const modelsToTry =
          prefModel === 'eleven_v3'
            ? ['eleven_v3', 'eleven_flash_v2_5', 'eleven_multilingual_v2']
            : [prefModel, 'eleven_flash_v2_5'];

        for (const m of modelsToTry) {
          try {
            const q = m === 'eleven_v3' ? 'output_format=mp3_44100_128' : 'optimize_streaming_latency=3&output_format=mp3_44100_128';
            const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoice)}?${q}`, {
              method: 'POST',
              headers: {
                'xi-api-key': key.trim(),
                'Content-Type': 'application/json',
                Accept: 'audio/mpeg',
              },
              body: JSON.stringify({
                text: clean,
                model_id: m,
                voice_settings: { stability: 0.5, similarity_boost: 0.78, style: 0.15, use_speaker_boost: true },
              }),
            });
            if (r.ok) {
              const blob = await r.blob();
              return URL.createObjectURL(blob);
            }
            if (r.status === 401) break;
          } catch (e) {}
        }
        return null;
      };

      // If ElevenLabs is selected and we have an API key, synthesize directly with ElevenLabs v3 / Flash
      if (providerToUse === 'elevenlabs' && apiKeyToUse.trim()) {
        const blobUrl = await synthesizeElevenLabsDirect(
          textToSpeak,
          voiceId,
          apiKeyToUse,
          config.elevenlabsModel || 'eleven_v3'
        );
        if (blobUrl) {
          const audio = new Audio(blobUrl);
          audioRef.current = audio;
          audio.onended = () => {
            URL.revokeObjectURL(blobUrl);
            setPlayingVoice(null);
            audioRef.current = null;
          };
          audio.onerror = () => {
            URL.revokeObjectURL(blobUrl);
            setPlayingVoice(null);
            audioRef.current = null;
          };
          await audio.play();
          return;
        }
      }

      // If ElevenLabs is selected and API key isn't entered yet, play sample previewUrl if available
      if (providerToUse === 'elevenlabs' && options?.previewUrl && (!customText || !apiKeyToUse.trim())) {
        const audio = new Audio(options.previewUrl);
        audioRef.current = audio;
        audio.onended = () => {
          setPlayingVoice(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setPlayingVoice(null);
          audioRef.current = null;
        };
        await audio.play();
        return;
      }

      if (window.jarvisAPI?.speakText) {
        const res = await window.jarvisAPI.speakText(textToSpeak, voiceId, {
          provider: providerToUse,
          apiKey: apiKeyToUse,
          model: config.elevenlabsModel || 'eleven_v3',
          endpoint: config.voiceStudioEndpoint || 'http://localhost:3900',
          language: options?.language || 'en',
          langCode: options?.langCode || 'en-US',
          gender: options?.gender,
        });
        if (res && res.success && res.base64Audio) {
          const mime = res.mimeType || 'audio/wav';
          const audio = new Audio(`data:${mime};base64,${res.base64Audio}`);
          audioRef.current = audio;
          audio.onended = () => {
            setPlayingVoice(null);
            audioRef.current = null;
          };
          audio.onerror = () => {
            setPlayingVoice(null);
            audioRef.current = null;
          };
          await audio.play();
          return;
        }
      }

      if (options?.previewUrl) {
        // Fallback to sample previewUrl
        const audio = new Audio(options.previewUrl);
        audioRef.current = audio;
        audio.onended = () => {
          setPlayingVoice(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          setPlayingVoice(null);
          audioRef.current = null;
        };
        await audio.play();
        return;
      }

      // Never fall back to robotic Windows speechSynthesis
      setPlayingVoice(null);

      setPlayingVoice(null);
    } catch (err) {
      console.error('TTS error:', err);
      setPlayingVoice(null);
    }
  }, [playingVoice, config.ttsProvider, config.elevenlabsApiKey, config.elevenlabsModel, config.voiceStudioEndpoint]);

  const effectiveHotkeys = getEffectiveHotkeys(config);

  // Global Studio Keyboard Shortcuts Listener
  useEffect(() => {
    const handleGlobalHotkeys = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;

      if (matchesHotkey(e, effectiveHotkeys.newChat)) {
        e.preventDefault();
        createConversation();
        setActiveTab('chat');
      } else if (matchesHotkey(e, effectiveHotkeys.toggleSidebar)) {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('grokki:toggle-sidebar'));
      } else if (matchesHotkey(e, effectiveHotkeys.toggleTheme)) {
        e.preventDefault();
        handleToggleTheme();
      } else if (matchesHotkey(e, effectiveHotkeys.openSettings) || ((e.ctrlKey || e.metaKey) && e.key === ',')) {
        e.preventDefault();
        setIsSettingsModalOpen((prev) => !prev);
      } else if (activeTab !== 'chat') {
        // Allow chat-specific hotkeys from other tabs to jump into Chat and trigger the action
        let chatAction: string | null = null;
        if (matchesHotkey(e, effectiveHotkeys.attachFile)) chatAction = 'attachFile';
        else if (matchesHotkey(e, effectiveHotkeys.voiceRecord)) chatAction = 'voiceRecord';
        else if (matchesHotkey(e, effectiveHotkeys.openCamera)) chatAction = 'openCamera';
        else if (matchesHotkey(e, effectiveHotkeys.focusInput)) chatAction = 'focusInput';

        if (chatAction) {
          e.preventDefault();
          setActiveTab('chat');
          setTimeout(() => {
            window.dispatchEvent(new CustomEvent('grokki:chat-hotkey', { detail: chatAction }));
          }, 60);
        }
      }
    };

    window.addEventListener('keydown', handleGlobalHotkeys);
    return () => window.removeEventListener('keydown', handleGlobalHotkeys);
  }, [effectiveHotkeys, activeTab, theme, config, createConversation]);

  // Derive Display Name: Google Name > userNickname > userName > 'Friend'
  const displayName =
    (googleConnected && googleProfile?.name) ||
    config.userNickname ||
    config.userName ||
    'Friend';

  const tabTitles: Record<TabId, string> = {
    chat: appMode === 'agent' ? 'Qiro Agent' : 'Qiro Chat',
    schedules: 'Scheduled',
    images: 'Kinetix',
    office: 'Scribe',
    workspace: 'Plugins',
    plugins: 'Plugins',
    skills: 'Agent Skills',
    memory: 'Memory',
    voice: 'Voice Models',
    ai: 'AI Brain & Keys',
    profile: 'Personalization',
    google: 'Plugins',
    appearance: 'Appearance',
    settings: 'Studio Settings',
    about: 'About Qiro Studio',
  };

  useEffect(() => {
    if (!showPreloader) {
      setAppShellReady(true);
      return;
    }
    const fallback = window.setTimeout(() => setAppShellReady(true), 1250);
    return () => window.clearTimeout(fallback);
  }, [showPreloader]);

  // Listen for deep-link navigation requests from Qiro Island (e.g. Manage Plugins, Open Skills, Full Studio)
  useEffect(() => {
    const api = (window as any).jarvisAPI;
    if (!api || typeof api.onNavigateTab !== 'function') return;
    const unsub = api.onNavigateTab((targetTab: string) => {
      setShowPreloader(false);
      setAppShellReady(true);
      if (targetTab === 'settings') {
        handleOpenSettings('providers');
      } else if (targetTab) {
        setIsSettingsOpen(false);
        setActiveTab(targetTab);
      }
    });
    return () => unsub?.();
  }, [handleOpenSettings]);

  return (
    <>
      {showPreloader && (
        <Preloader
          theme={theme}
          onIntroSettled={() => setAppShellReady(true)}
          onComplete={() => {
            setAppShellReady(true);
            setShowPreloader(false);
          }}
        />
      )}
      {!showPreloader && !!config.smoothCursorEnabled && <SmoothCursor />}
      {appShellReady && (
      <GlowCursor
        color="#5f8bff"
        intensity={1.3}
        trailWidth={3}
        linger={1.4}
        glow={1.2}
        clickBurst
        theme={theme === 'dark' ? 'dark' : 'light'}
        enabled={!showPreloader && !!config.glowCursorEnabled}
        className="w-screen h-screen"
      >
      <div className="w-full h-full flex flex-row overflow-hidden bg-[#f3f4f8] dark:bg-[#0e0f14] text-gray-900 dark:text-gray-100 font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        appMode={appMode}
        onChangeAppMode={handleSetAppMode}
        activeWorkspaceName={activeWorkspaceName}
        onSelectWorkspaceFolder={handleSelectWorkspaceFolder}
        onOpenSettings={handleOpenSettings}
        theme={theme}
        userName={displayName}
        googleProfile={googleProfile}
        googleConnected={googleConnected}
        conversations={conversations}
        activeConversationId={activeConversationId}
        thinkingConvoIds={thinkingConvoIds}
        onSelectConversation={selectConversation}
        onCreateConversation={() => createConversation({
          mode: appMode,
          workspaceRoot: undefined,
          workspaceName: undefined,
        })}
        onDeleteConversation={(id) => deleteConversation(id, appMode)}
        onRenameConversation={renameConversation}
        onTogglePinConversation={togglePinConversation}
        onToggleArchiveConversation={toggleArchiveConversation}
        unlockedConvoIds={unlockedConvoIds}
        onOpenLockModal={handleOpenLockModal}
        onRelockConversation={handleRelockConversation}
        onSwitchGoogle={handleSwitchGoogle}
        onDisconnectGoogle={handleDisconnectGoogle}
        hotkeys={effectiveHotkeys}
        companionEnabled={config.companionEnabled ?? false}
      />

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#f3f4f8] dark:bg-[#0e0f14]">
        <Header
          title={tabTitles[activeTab]}
          isChatTab={activeTab === 'chat'}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          toggleThemeShortcut={effectiveHotkeys.toggleTheme}
          onMinimize={handleMinimize}
          onMaximize={handleMaximize}
          isMaximized={isMaximized}
          onClose={handleClose}
          onSearchClick={() => setActiveTab('chat')}
        />

        {/* Tab Panels + Right Sidebar Row (Real layout sibling, curved both sides, zero overlay) */}
        <div className="flex-1 min-h-0 flex flex-row overflow-hidden">
        <main id="grokki-main-scroll" className={`flex-1 min-w-0 min-h-0 rounded-tl-2xl ${
          isRightPaneOpen || (Boolean(activeArtifact) && activeTab === 'chat') ? 'rounded-tr-2xl border-r' : ''
        } border-t border-l border-gray-200/80 dark:border-white/[0.08] bg-white dark:bg-[#070709] ${
          activeTab === 'chat' || activeTab === 'images' || activeTab === 'office'
            ? 'h-full flex flex-col relative overflow-hidden p-0'
            : 'overflow-y-auto px-8 py-6'
        }`}>
          <div
            ref={splitContainerRef}
            className={activeTab === 'chat' ? `h-full flex w-full relative overflow-hidden ${splitMode === 'right' ? 'flex-row' : 'flex-col'} ${isSplitResizing ? 'select-none' : ''}` : 'hidden'}
          >
            <div
              style={
                splitMode !== 'none'
                  ? { flexBasis: `${splitRatio}%`, flexGrow: 0, flexShrink: 0 }
                  : undefined
              }
              className={`${splitMode === 'none' ? 'flex-1 h-full' : splitMode === 'right' ? 'h-full' : 'w-full'} min-w-0 min-h-0 flex flex-col relative overflow-hidden`}
            >
            {activeConversation?.isLocked && !unlockedConvoIds.has(activeConversation.id) ? (
              <LockedChatScreen
                conversation={activeConversation}
                onUnlockClick={() => handleOpenLockModal(activeConversation, 'unlock')}
              />
            ) : (
              <ChatTab
                config={config}
                onChangeConfig={handleChatModelChange}
                userName={displayName}
                onNavigateTab={handleSelectTab}
                activeConversation={activeConversation}
                onUpdateMessages={updateActiveMessages}
                onUpdateConvoMessages={updateConversationMessages}
                thinkingConvoIds={thinkingConvoIds}
                onSetConvoThinking={handleSetConvoThinking}
                onNewChat={() => createConversation({
                  mode: appMode,
                  workspaceRoot: undefined,
                  workspaceName: undefined,
                })}
                activeModelPull={activeModelPull}
                agentMode={appMode === 'agent'}
                conversations={conversations}
                activeWorkspaceRoot={activeWorkspaceRoot}
                activeWorkspaceName={activeWorkspaceName}
                onSelectWorkspaceFolder={handleSelectWorkspaceFolder}
                onUpdateConversationMeta={updateConversationMeta}
                splitMode={splitMode}
                onSplit={setSplitMode}
                isRightPaneOpen={isRightPaneOpen}
                onToggleRightPane={(open) => setIsRightPaneOpen((prev) => (open !== undefined ? open : !prev))}
                activeArtifact={activeArtifact}
                onOpenArtifact={setActiveArtifact}
                isActiveTab={activeTab === 'chat'}
              />
            )}
            </div>

            {splitMode !== 'none' && (() => {
              const splitConvo =
                conversations.find((c) => c.id === splitConversationId) ||
                conversations.find((c) => c.id !== activeConversationId) ||
                activeConversation;
              return (
                <>
                  {/* Drag-to-Resize Split Divider */}
                  <div
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setIsSplitResizing(true);
                    }}
                    title="Drag to resize split"
                    className={`relative z-30 flex-shrink-0 transition-colors ${
                      splitMode === 'right'
                        ? 'w-1.5 h-full cursor-col-resize border-l border-gray-200/80 dark:border-white/[0.08]'
                        : 'h-1.5 w-full cursor-row-resize border-t border-gray-200/80 dark:border-white/[0.08]'
                    } ${
                      isSplitResizing
                        ? 'bg-blue-500/40'
                        : 'bg-transparent hover:bg-blue-500/30'
                    }`}
                  />
                  <div
                    className={`flex-1 min-w-0 min-h-0 flex flex-col relative overflow-hidden ${
                      splitMode === 'right' ? 'h-full' : 'w-full'
                    }`}
                  >
                  <ChatTab
                    config={config}
                    onChangeConfig={handleChatModelChange}
                    userName={displayName}
                    onNavigateTab={handleSelectTab}
                    activeConversation={splitConvo}
                    onUpdateMessages={(updater) => updateConversationMessages(splitConvo.id, updater)}
                    onUpdateConvoMessages={updateConversationMessages}
                    thinkingConvoIds={thinkingConvoIds}
                    onSetConvoThinking={handleSetConvoThinking}
                    onNewChat={() => {
                      const nextId = createConversation({
                        mode: appMode,
                        workspaceRoot: undefined,
                        workspaceName: undefined,
                      });
                      if (typeof nextId === 'string') setSplitConversationId(nextId);
                    }}
                    activeModelPull={activeModelPull}
                    agentMode={appMode === 'agent'}
                    conversations={conversations}
                    activeWorkspaceRoot={activeWorkspaceRoot}
                    activeWorkspaceName={activeWorkspaceName}
                    onSelectWorkspaceFolder={handleSelectWorkspaceFolder}
                    onUpdateConversationMeta={updateConversationMeta}
                    isSplitPane
                    onCloseSplit={() => setSplitMode('none')}
                    onSelectSplitConversation={(id) => setSplitConversationId(id)}
                  />
                  </div>
                </>
              );
            })()}
          </div>

          <div id="grokki-tab-content" className={
            activeTab === 'chat'
              ? 'hidden'
              : activeTab === 'images' || activeTab === 'office'
                ? 'w-full h-full flex-1 min-h-0 flex flex-col'
                : 'w-full flex flex-col'
          }>
            <ErrorBoundary fallbackTabName={activeTab} onReset={() => setActiveTab('chat')}>
            {activeTab === 'images' && (
              <React.Suspense
                fallback={
                  <div className="w-full h-full bg-[#07070a] flex flex-col items-center justify-center gap-3 text-gray-400">
                    <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  </div>
                }
              >
                <ImageStudioTab
                  config={config}
                  onChangeConfig={handleConfigChange}
                />
              </React.Suspense>
            )}

            {activeTab === 'office' && (
              <React.Suspense
                fallback={
                  <div className="w-full h-full bg-[#07070a] flex flex-col items-center justify-center gap-3 text-gray-400">
                    <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin" />
                  </div>
                }
              >
                <OfficeStudioTab
                  config={config}
                  onChangeConfig={handleConfigChange}
                />
              </React.Suspense>
            )}

            {activeTab === 'memory' && (
              <MemoryTab
                onNavigateTab={handleSelectTab}
                activeConversationId={activeConversationId}
                activeConversationTitle={activeConversation?.title}
              />
            )}

            {activeTab === 'voice' && (
              <VoiceModelsTab
                config={config}
                onChangeConfig={handleConfigChange}
                playingVoice={playingVoice}
                onPreviewVoice={handlePreviewVoice}
              />
            )}

            {activeTab === 'ai' && (
              <AiBrainTab
                config={config}
                onChangeConfig={handleConfigChange}
              />
            )}

            {activeTab === 'profile' && (
              <PersonalizationTab
                config={config}
                onChangeConfig={handleConfigChange}
              />
            )}

            {activeTab === 'skills' && (
              <SkillsTab
                onNavigateTab={setActiveTab}
                activeConversationId={activeConversationId}
                activeConversationTitle={activeConversation?.title}
                skillWritingState={skillWritingState}
                onStartSkillGeneration={handleStartSkillGeneration}
                onDismissSkillWriting={() => setSkillWritingState({ status: 'idle' })}
                pendingSkillMarkdown={pendingSkillMarkdown}
                onClearPendingSkillMarkdown={() => setPendingSkillMarkdown(null)}
              />
            )}

            {activeTab === 'schedules' && (
              <ScheduledTasksTab activeWorkspaceRoot={activeWorkspaceRoot} />
            )}

            {activeTab === 'plugins' && (
              <PluginsTab
                config={config}
                onChangeConfig={handleConfigChange}
                onNavigateTab={setActiveTab}
              />
            )}

            {activeTab === 'appearance' && (
              <AppearanceTab
                config={config}
                onChangeConfig={handleConfigChange}
              />
            )}

            {activeTab === 'settings' && (
              <StudioSettingsTab
                config={config}
                onChangeConfig={handleConfigChange}
                onClearConversations={() => {
                  conversations.forEach((c) => deleteConversation(c.id));
                }}
              />
            )}

            {activeTab === 'about' && (
              <AboutTab
                systemInfo={systemInfo}
                hotkey={config.hotkey || 'Alt+Q'}
              />
            )}
          </ErrorBoundary>
          </div>
        </main>

        <AnimatePresence>
          {isRightPaneOpen && (
            <ChatRightPane
              agentRoot={activeWorkspaceRoot}
              agentRootName={activeWorkspaceName}
              onOpenPlugins={() => handleSelectTab('plugins')}
              onClose={() => setIsRightPaneOpen(false)}
              width={rightPaneWidth}
              onWidthChange={setRightPaneWidth}
              isResizing={isRightPaneResizing}
              onResizingChange={setIsRightPaneResizing}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {activeArtifact && activeTab === 'chat' && (
            <ArtifactCanvasPane
              artifact={activeArtifact}
              onClose={() => setActiveArtifact(null)}
              isDark={theme === 'dark'}
              width={canvasWidth}
              onWidthChange={setCanvasWidth}
              isResizing={isCanvasResizing}
              onResizingChange={setIsCanvasResizing}
            />
          )}
        </AnimatePresence>
        </div>
      </div>

            {/* Studio Settings Modal */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        activeSection={settingsActiveSection}
        onSelectSection={setSettingsActiveSection}
        config={config}
        onChangeConfig={handleConfigChange}
        systemInfo={systemInfo}
        effectiveHotkeys={effectiveHotkeys}
        onClearConversations={() => {
          conversations.forEach((c) => deleteConversation(c.id));
        }}
        playingVoice={playingVoice}
        onPreviewVoice={handlePreviewVoice}
        activeModelPull={activeModelPull}
        onPullModel={handlePullModel}
      />

      {/* First-Run Onboarding Experience */}
      {showOnboarding && (
        <ErrorBoundary>
          <OnboardingModal
            config={config}
            onChangeConfig={handleConfigChange}
            onComplete={() => setShowOnboarding(false)}
          />
        </ErrorBoundary>
      )}

      {/* Chat Lock Modal */}
      <ChatLockModal
        isOpen={lockModalState.isOpen}
        mode={lockModalState.mode}
        conversation={lockModalState.conversation}
        onClose={handleCloseLockModal}
        onLockConfirmed={handleLockConfirmed}
        onUnlockConfirmed={handleUnlockConfirmed}
        onRemoveLockConfirmed={handleRemoveLockConfirmed}
      />

      {/* Discord-Style Full-Width Bottom Unsaved Changes Banner */}
      <UnsavedToast
        visible={hasUnsaved}
        shaking={isShaking}
        saving={saving}
        onReset={handleReset}
        onSave={handleSave}
      />

      {/* Global Bottom-Right Toast for Qiro Skill Writing (appears on every tab & persists when done) */}
      <SkillWritingToast
        state={skillWritingState}
        onOpenInEditor={handleOpenSkillInEditor}
        onDismiss={() => setSkillWritingState({ status: 'idle' })}
        bottomOffsetClass={activeModelPull && !activeModelPull.completed ? 'bottom-28' : 'bottom-6'}
      />
      </div>
      </GlowCursor>
      )}
    </>
  );
};
