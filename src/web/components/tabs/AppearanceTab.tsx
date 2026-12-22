import React, { useState } from 'react';
import { Pencil, Sun, Moon, Monitor } from 'lucide-react';
import { JarvisConfig } from '../../types/jarvis';
import GlideSelect, { GlideSelectOption } from './GlideSelect';
import { GrainientCustomizerModal } from '../GrainientCustomizerModal';

const GRADIENT_EFFECT_OPTIONS: GlideSelectOption[] = [
  { value: 'grokki-threads', label: 'Grokki Threads', tag: 'Threads' },
  { value: 'grainient', label: 'Grainient', tag: 'Fluid' },
];

const FONT_OPTIONS: GlideSelectOption[] = [
  { value: 'system', label: 'System UI' },
  { value: 'inter', label: 'Inter' },
  { value: 'geist', label: 'Geist' },
  { value: 'jakarta', label: 'Plus Jakarta Sans' },
  { value: 'mono', label: 'JetBrains Mono' },
];

const FONT_SIZE_OPTIONS: GlideSelectOption[] = [
  { value: '12', label: '12px' },
  { value: '13', label: '13px' },
  { value: '14', label: '14px' },
  { value: '15', label: '15px' },
  { value: '16', label: '16px' },
  { value: '18', label: '18px' },
];

const DARK_THEME_PRESETS: Record<string, { label: string; bg: string; fg: string; accent: string }> = {
  'default-dark': { label: 'Default Dark', bg: '#070708', fg: '#FFFFFF', accent: '#2F71E3' },
  'legacy-dark': { label: 'Legacy Dark', bg: '#111114', fg: '#F4F4F5', accent: '#3B82F6' },
  catppuccin: { label: 'Catppuccin', bg: '#1E1E2E', fg: '#CDD6F4', accent: '#89B4FA' },
  dracula: { label: 'Dracula', bg: '#282A36', fg: '#F8F8F2', accent: '#BD93F9' },
  everforest: { label: 'Everforest', bg: '#2D353B', fg: '#D3C6AA', accent: '#A7C080' },
  gruvbox: { label: 'Gruvbox Material', bg: '#282828', fg: '#EBDBB2', accent: '#FE8019' },
  monokai: { label: 'Monokai', bg: '#272822', fg: '#F8F8F2', accent: '#A6E22E' },
  nord: { label: 'Nord', bg: '#2E3440', fg: '#ECEFF4', accent: '#88C0D0' },
  'one-dark-pro': { label: 'One Dark Pro', bg: '#21252B', fg: '#ABB2BF', accent: '#61AFEF' },
  'tokyo-night': { label: 'Tokyo Night', bg: '#1A1B26', fg: '#C0CAF5', accent: '#7AA2F7' },
  'solarized-dark': { label: 'Solarized Dark', bg: '#002B36', fg: '#FDF6E3', accent: '#268BD2' },
  vesper: { label: 'Vesper', bg: '#101010', fg: '#FFFFFF', accent: '#FFC799' },
};

const DARK_THEME_OPTIONS: GlideSelectOption[] = Object.entries(DARK_THEME_PRESETS).map(([value, p]) => ({
  value,
  label: p.label,
}));

const LIGHT_THEME_PRESETS: Record<string, { label: string; bg: string; fg: string; accent: string }> = {
  'default-light': { label: 'Default Light', bg: '#FFFFFF', fg: '#111827', accent: '#2F71E3' },
  'catppuccin-latte': { label: 'Catppuccin Latte', bg: '#EFF1F5', fg: '#4C4F69', accent: '#1E66F5' },
  everforest: { label: 'Everforest', bg: '#F8F0DC', fg: '#5C6A72', accent: '#4E7525' },
  'github-light': { label: 'GitHub Light', bg: '#FFFFFF', fg: '#24292F', accent: '#0969DA' },
  'gruvbox-light': { label: 'Gruvbox Light', bg: '#FBF1C7', fg: '#3C3836', accent: '#AF3A03' },
  'nord-light': { label: 'Nord Light', bg: '#ECEFF4', fg: '#2E3440', accent: '#5E81AC' },
  'one-light': { label: 'One Light', bg: '#FAFAFA', fg: '#383A42', accent: '#4078F2' },
  'rose-pine-dawn': { label: 'Rosé Pine Dawn', bg: '#FAF4ED', fg: '#575279', accent: '#907AA9' },
  'solarized-light': { label: 'Solarized Light', bg: '#FDF6E3', fg: '#657B83', accent: '#268BD2' },
  'tokyo-day': { label: 'Tokyo Night Day', bg: '#E1E2E7', fg: '#3760BF', accent: '#2E7DE9' },
};

const LIGHT_THEME_OPTIONS: GlideSelectOption[] = Object.entries(LIGHT_THEME_PRESETS).map(([value, p]) => ({
  value,
  label: p.label,
}));

interface AppearanceTabProps {
  config: JarvisConfig;
  onChangeConfig: (patch: Partial<JarvisConfig>) => void;
}

const SwitchToggle: React.FC<{ checked: boolean; onToggle: () => void }> = ({ checked, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full border-none p-0.5 transition-colors duration-200 ${
      checked ? 'bg-blue-600 dark:bg-blue-500' : 'bg-gray-300 dark:bg-[#2a2d3a]'
    }`}
  >
    <span
      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
        checked ? 'translate-x-4' : 'translate-x-0'
      }`}
    />
  </button>
);

export const AppearanceTab = React.memo<AppearanceTabProps>(({ config, onChangeConfig }) => {
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const isDark = config.dashboardTheme === 'dark';

  const selectThemeColors = {
    surfaceColor: isDark ? '#1a1c24' : '#f5f5f7',
    highlightColor: isDark ? '#272a38' : '#e5e7eb',
    textColor: isDark ? '#f3f4f6' : '#111827',
    accentColor: isDark ? '#ffffff' : '#000000',
  };

  const convSteps = config.conversationSteps || 'default';
  const uiContrast = config.uiContrast || 'default';
  const convWidth = config.conversationWidth || 'default';

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-16">

      {/* Chat */}
      <section className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Chat</span>
        <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Conversation steps
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Choose how much detail is shown during a conversation.
              </span>
            </div>
            <div className="flex items-center p-0.5 rounded-lg bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632] shrink-0">
              {(['default', 'verbose'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeConfig({ conversationSteps: mode })}
                  className={`px-3 py-1 rounded-md text-xs font-medium border-none cursor-pointer capitalize transition-colors ${
                    convSteps === mode
                      ? 'bg-white dark:bg-[#262936] text-gray-900 dark:text-white shadow-2xs'
                      : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Conversation width
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Configure the maximum width of the conversation panel.
              </span>
            </div>
            <div className="flex items-center p-0.5 rounded-lg bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632] shrink-0">
              {(['narrow', 'default', 'wide', 'fill'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onChangeConfig({ conversationWidth: w })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border-none cursor-pointer capitalize transition-colors ${
                    convWidth === w
                      ? 'bg-white dark:bg-[#262936] text-gray-900 dark:text-white shadow-2xs'
                      : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Context and quota indicator
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Show context window usage next to the chat controls.
              </span>
            </div>
            <SwitchToggle
              checked={config.contextQuotaIndicator !== false}
              onToggle={() => onChangeConfig({ contextQuotaIndicator: config.contextQuotaIndicator === false })}
            />
          </div>
        </div>
      </section>

      {/* Appearance */}
      <section className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Appearance</span>
        <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Theme</strong>
            <div className="flex items-center p-0.5 rounded-lg bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632]">
              <button
                type="button"
                title="System"
                onClick={() => {
                  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
                  onChangeConfig({ dashboardTheme: prefersDark ? 'dark' : 'light' });
                }}
                className="p-1.5 rounded-md border-none bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white cursor-pointer flex items-center justify-center"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Light"
                onClick={() => onChangeConfig({ dashboardTheme: 'light' })}
                className={`p-1.5 rounded-md border-none cursor-pointer flex items-center justify-center transition-colors ${
                  !isDark
                    ? 'bg-white dark:bg-[#262936] text-gray-900 dark:text-white shadow-2xs'
                    : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Dark"
                onClick={() => onChangeConfig({ dashboardTheme: 'dark' })}
                className={`p-1.5 rounded-md border-none cursor-pointer flex items-center justify-center transition-colors ${
                  isDark
                    ? 'bg-white dark:bg-[#262936] text-gray-900 dark:text-white shadow-2xs'
                    : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Contrast</strong>
            <div className="flex items-center p-0.5 rounded-lg bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632]">
              {(['default', 'strong'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeConfig({ uiContrast: c })}
                  className={`px-3 py-1 rounded-md text-xs font-medium border-none cursor-pointer capitalize transition-colors ${
                    uiContrast === c
                      ? 'bg-white dark:bg-[#262936] text-gray-900 dark:text-white shadow-2xs'
                      : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Font</strong>
            <GlideSelect
              options={FONT_OPTIONS}
              value={config.uiFontFamily || 'system'}
              onChange={(val) => onChangeConfig({ uiFontFamily: val as any })}
              size="sm"
              radius={8}
              menuWidth={170}
              align="right"
              placement="bottom"
              {...selectThemeColors}
              className="[&>button]:border [&>button]:border-gray-200 [&>button]:dark:border-[#1e2029] text-xs"
            />
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Font size</strong>
            <GlideSelect
              options={FONT_SIZE_OPTIONS}
              value={String(config.uiFontSize || 14)}
              onChange={(val) => onChangeConfig({ uiFontSize: Number(val) })}
              size="sm"
              radius={8}
              menuWidth={110}
              align="right"
              placement="bottom"
              {...selectThemeColors}
              className="[&>button]:border [&>button]:border-gray-200 [&>button]:dark:border-[#1e2029] text-xs font-mono"
            />
          </div>
        </div>
      </section>

      {/* Theme Presets (Dark Theme in dark mode, Light Theme in light mode) */}
      {isDark ? (
        <section className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Dark Theme</span>
          <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Preset</strong>
              <GlideSelect
                options={DARK_THEME_OPTIONS}
                value={config.darkThemePreset || 'default-dark'}
                onChange={(val) => {
                  const preset = DARK_THEME_PRESETS[val];
                  if (preset) {
                    onChangeConfig({
                      dashboardTheme: 'dark',
                      darkThemePreset: val,
                      darkBgColor: preset.bg,
                      darkFgColor: preset.fg,
                      darkAccentColor: preset.accent,
                    });
                  }
                }}
                size="sm"
                radius={8}
                menuWidth={180}
                align="right"
                placement="bottom"
                {...selectThemeColors}
                className="[&>button]:border [&>button]:border-gray-200 [&>button]:dark:border-[#1e2029] text-xs"
              />
            </div>

            {(
              [
                { label: 'Background', field: 'darkBgColor', fallback: '#070708' },
                { label: 'Foreground', field: 'darkFgColor', fallback: '#FFFFFF' },
                { label: 'Accent', field: 'darkAccentColor', fallback: '#2F71E3' },
              ] as const
            ).map((row) => {
              const val = ((config as any)[row.field] || row.fallback) as string;
              return (
                <div key={row.field} className="px-5 py-3 flex items-center justify-between gap-4">
                  <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">{row.label}</strong>
                  <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632] cursor-pointer">
                    <input
                      type="color"
                      value={val}
                      onChange={(e) => onChangeConfig({ [row.field]: e.target.value.toUpperCase(), dashboardTheme: 'dark' } as any)}
                      className="w-4 h-4 rounded-sm border-none bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-gray-700 dark:text-zinc-200">
                      {val.toUpperCase()}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Light Theme</span>
          <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
            <div className="px-5 py-3.5 flex items-center justify-between gap-4">
              <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">Preset</strong>
              <GlideSelect
                options={LIGHT_THEME_OPTIONS}
                value={config.lightThemePreset || 'default-light'}
                onChange={(val) => {
                  const preset = LIGHT_THEME_PRESETS[val];
                  if (preset) {
                    onChangeConfig({
                      dashboardTheme: 'light',
                      lightThemePreset: val,
                      lightBgColor: preset.bg,
                      lightFgColor: preset.fg,
                      lightAccentColor: preset.accent,
                    });
                  }
                }}
                size="sm"
                radius={8}
                menuWidth={180}
                align="right"
                placement="bottom"
                {...selectThemeColors}
                className="[&>button]:border [&>button]:border-gray-200 [&>button]:dark:border-[#1e2029] text-xs"
              />
            </div>

            {(
              [
                { label: 'Background', field: 'lightBgColor', fallback: '#FFFFFF' },
                { label: 'Foreground', field: 'lightFgColor', fallback: '#111827' },
                { label: 'Accent', field: 'lightAccentColor', fallback: '#2F71E3' },
              ] as const
            ).map((row) => {
              const val = ((config as any)[row.field] || row.fallback) as string;
              return (
                <div key={row.field} className="px-5 py-3 flex items-center justify-between gap-4">
                  <strong className="text-xs font-semibold text-gray-900 dark:text-gray-100">{row.label}</strong>
                  <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-gray-100 dark:bg-[#171920] border border-gray-200 dark:border-[#232632] cursor-pointer">
                    <input
                      type="color"
                      value={val}
                      onChange={(e) => onChangeConfig({ [row.field]: e.target.value.toUpperCase(), dashboardTheme: 'light' } as any)}
                      className="w-4 h-4 rounded-sm border-none bg-transparent p-0 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-gray-700 dark:text-zinc-200">
                      {val.toUpperCase()}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Canvas & Motion Effects */}
      <section className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Canvas & Effects</span>
        <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
          <div className="px-5 py-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                  Chat Background Gradient
                </strong>
                <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                  Ambient WebGL wave gradient animation in the Chat canvas.
                </span>
              </div>
              <SwitchToggle
                checked={!!config.chatBackgroundGradient}
                onToggle={() => onChangeConfig({ chatBackgroundGradient: !config.chatBackgroundGradient })}
              />
            </div>

            {!!config.chatBackgroundGradient && (
              <div className="pt-3 border-t border-gray-100 dark:border-[#1e2029] flex items-center justify-between gap-4">
                <div>
                  <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                    Gradient Style Effect
                  </strong>
                  <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                    Choose Grokki Threads wave or Grainient fluid mesh.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <GlideSelect
                    options={GRADIENT_EFFECT_OPTIONS}
                    value={config.chatBackgroundEffect === 'grainient' ? 'grainient' : 'grokki-threads'}
                    onChange={(val) => onChangeConfig({ chatBackgroundEffect: val })}
                    showTags
                    size="sm"
                    radius={8}
                    menuWidth={180}
                    align="right"
                    placement="bottom"
                    {...selectThemeColors}
                    className="[&>button]:border [&>button]:border-gray-200 [&>button]:dark:border-[#1e2029] font-mono text-xs"
                  />
                  {config.chatBackgroundEffect === 'grainient' && (
                    <button
                      type="button"
                      onClick={() => setIsCustomizerOpen(true)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-100 hover:bg-gray-200 dark:bg-[#1a1d28] dark:hover:bg-[#252836] border border-gray-200 dark:border-[#252836] text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition-all cursor-pointer shrink-0"
                      title="Customize Grainient Effect"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Chat Background Noise & Scanlines
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Analog film grain and subtle CRT scanlines overlay above the chat background.
              </span>
            </div>
            <SwitchToggle
              checked={!!config.chatBackgroundNoise}
              onToggle={() => onChangeConfig({ chatBackgroundNoise: !config.chatBackgroundNoise })}
            />
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Smooth Animated Cursor
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Physics-based custom cursor with directional rotation and spring inertia.
              </span>
            </div>
            <SwitchToggle
              checked={!!config.smoothCursorEnabled}
              onToggle={() => onChangeConfig({ smoothCursorEnabled: !config.smoothCursorEnabled })}
            />
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Fluid Glow Cursor Trail
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Interactive WebGL fluid neon cursor trail with click bursts.
              </span>
            </div>
            <SwitchToggle
              checked={!!config.glowCursorEnabled}
              onToggle={() => onChangeConfig({ glowCursorEnabled: !config.glowCursorEnabled })}
            />
          </div>

          <div className="px-5 py-3.5 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                  Smooth Scrolling
                </strong>
                <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                  Fluid inertia scrolling across all panels and chat.
                </span>
              </div>
              <SwitchToggle
                checked={!!config.smoothScroll}
                onToggle={() => onChangeConfig({ smoothScroll: !config.smoothScroll })}
              />
            </div>

            {!!config.smoothScroll && (
              <div className="pt-2.5 border-t border-gray-100 dark:border-[#1e2029] flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-gray-700 dark:text-gray-300">Smoothness Intensity</span>
                  <span className="font-mono text-gray-500 dark:text-gray-400 font-semibold">
                    {config.smoothScrollIntensity ?? 5} / 10
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="10"
                  step="1"
                  value={config.smoothScrollIntensity ?? 5}
                  onChange={(e) => onChangeConfig({ smoothScrollIntensity: Number(e.target.value) })}
                  className="w-full h-1.5 bg-gray-200 dark:bg-[#252836] rounded-lg appearance-none cursor-pointer accent-gray-900 dark:accent-white"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Accessibility & Hotkey */}
      <section className="flex flex-col gap-2">
        <span className="text-xs font-semibold text-gray-800 dark:text-zinc-200 px-1">Accessibility & Hotkey</span>
        <div className="bg-white dark:bg-[#0f0f13] border border-[#e4e4eb] dark:border-[#1f1f22] rounded-xl divide-y divide-gray-100 dark:divide-[#1e2029] shadow-xs">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Screen reader mode
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Optimize the interface and terminal output for screen readers.
              </span>
            </div>
            <SwitchToggle
              checked={!!config.screenReaderMode}
              onToggle={() => onChangeConfig({ screenReaderMode: !config.screenReaderMode })}
            />
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div>
              <strong className="block text-xs font-semibold text-gray-900 dark:text-gray-100">
                Global Summon Hotkey
              </strong>
              <span className="text-[11.5px] text-gray-500 dark:text-gray-400">
                Toggles Grokki Studio from anywhere in Windows.
              </span>
            </div>
            <input
              type="text"
              value={config.hotkey || 'Alt+Q'}
              onChange={(e) => onChangeConfig({ hotkey: e.target.value })}
              className="w-28 text-center font-mono font-semibold h-8 px-3 rounded-lg text-xs bg-gray-50 dark:bg-[#090a0d] border border-gray-200 dark:border-[#1e2029] text-gray-900 dark:text-gray-100 focus:border-gray-900 dark:focus:border-white focus:outline-none transition-all"
            />
          </div>
        </div>
      </section>

      {/* Grainient Customizer Modal */}
      <GrainientCustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        currentSettings={config.grainientSettings}
        onSave={(settings) => onChangeConfig({ grainientSettings: settings })}
        isDark={isDark}
      />
    </div>
  );
});
