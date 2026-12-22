import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Pin,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  X,
  Check,
  Tag,
  Layers,
  BookOpen,
  User,
  FolderCode,
  ArrowLeft,
  Save,
  Edit3,
  Code2,
  MessageSquare,
  Compass,
  Sparkles,
} from 'lucide-react';
import { MemoryCategory, MemoryItem } from '../../types/jarvis';
import GlideSelect from '../GlideSelect';

interface MemoryTabProps {
  onNavigateTab?: (tab: string) => void;
  activeConversationId?: string;
  activeConversationTitle?: string;
}

const CATEGORY_TABS: Array<{ id: 'all' | MemoryCategory | 'pinned'; label: string; icon: React.ReactNode }> = [
  { id: 'all', label: 'All', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'profile', label: 'Profile', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'project', label: 'Projects', icon: <FolderCode className="w-3.5 h-3.5" /> },
  { id: 'knowledge', label: 'Knowledge', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'pinned', label: 'Pinned', icon: <Pin className="w-3.5 h-3.5" /> },
];

const CATEGORY_OPTIONS = [
  { value: 'profile', label: 'Profile & Preferences', tag: 'Profile' },
  { value: 'project', label: 'Project & Tech', tag: 'Project' },
  { value: 'knowledge', label: 'Knowledge', tag: 'Knowledge' },
  { value: 'episodic', label: 'Discussion Note', tag: 'Discussion' },
];

const CATEGORY_META: Record<string, { label: string; dot: string; pill: string }> = {
  profile: {
    label: 'Profile',
    dot: 'bg-sky-500',
    pill: 'text-sky-700 dark:text-sky-300 bg-sky-500/10 border-sky-500/20',
  },
  project: {
    label: 'Project',
    dot: 'bg-violet-500',
    pill: 'text-violet-700 dark:text-violet-300 bg-violet-500/10 border-violet-500/20',
  },
  knowledge: {
    label: 'Knowledge',
    dot: 'bg-emerald-500',
    pill: 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
  },
  episodic: {
    label: 'Note',
    dot: 'bg-amber-500',
    pill: 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/20',
  },
};

const STARTER_MEMORIES: Array<{
  title: string;
  desc: string;
  category: MemoryCategory;
  content: string;
  tags: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    title: 'Coding stack & style',
    desc: 'Preferred languages, frameworks, and clean code rules.',
    category: 'project',
    content: 'Prefer TypeScript, React, and Tailwind CSS. Keep code concise, modular, and avoid unnecessary boilerplate.',
    tags: 'coding, typescript, style',
    icon: Code2,
  },
  {
    title: 'Communication tone',
    desc: 'How Grokki should talk and format answers.',
    category: 'profile',
    content: 'Be direct, concise, and practical. Skip filler intros and get straight to the solution.',
    tags: 'tone, preferences',
    icon: MessageSquare,
  },
  {
    title: 'Active project context',
    desc: 'Architecture notes or goals for what you are building.',
    category: 'project',
    content: 'Currently building Grokki Studio—an Electron + React + Vite desktop AI assistant for Windows.',
    tags: 'project, architecture',
    icon: Compass,
  },
  {
    title: 'Personal preferences',
    desc: 'Timezone, hardware specs, or recurring habits.',
    category: 'knowledge',
    content: 'Running on Windows with a local GPU. Prefer fast, offline-friendly tools whenever possible.',
    tags: 'system, preferences',
    icon: Sparkles,
  },
];

export const MemoryTab: React.FC<MemoryTabProps> = ({ activeConversationId }) => {
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | MemoryCategory | 'pinned'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  // Quick-capture inline input
  const [quickInput, setQuickInput] = useState('');
  const [quickCategory, setQuickCategory] = useState<MemoryCategory>('profile');
  const [isQuickSaving, setIsQuickSaving] = useState(false);

  // Editor state
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftCategory, setDraftCategory] = useState<MemoryCategory>('profile');
  const [draftTags, setDraftTags] = useState('');
  const [draftPinned, setDraftPinned] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 2400);
  };

  const loadMemories = useCallback(async () => {
    setIsLoading(true);
    try {
      if (window.jarvisAPI?.getAllMemories) {
        const list = await window.jarvisAPI.getAllMemories();
        setMemories(list || []);
      }
    } catch (err) {
      console.warn('[MemoryTab] Failed to load memories:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMemories();
  }, [loadMemories]);

  const filteredMemories = useMemo(() => {
    let result = [...memories];

    if (activeFilter === 'pinned') {
      result = result.filter((m) => m.pinned);
    } else if (activeFilter !== 'all') {
      result = result.filter((m) => m.category === activeFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (m) =>
          (m.title && m.title.toLowerCase().includes(q)) ||
          (m.content && m.content.toLowerCase().includes(q)) ||
          (Array.isArray(m.tags) && m.tags.some((t) => t.toLowerCase().includes(q)))
      );
    }

    // Pinned memories always float to top
    result.sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });

    return result;
  }, [memories, activeFilter, searchQuery]);

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = quickInput.trim();
    if (!text || isQuickSaving) return;
    setIsQuickSaving(true);
    try {
      if (window.jarvisAPI?.addMemory) {
        const title = text.length > 52 ? `${text.slice(0, 52).trim()}...` : text;
        const created = await window.jarvisAPI.addMemory({
          title,
          content: text,
          category: quickCategory,
          tags: [],
          pinned: false,
          confidence: 1.0,
          userConfirmed: true,
          sourceConversationId: activeConversationId || undefined,
        });
        if (created) {
          setMemories((prev) => [created, ...prev]);
          setQuickInput('');
          showNotice('Saved to memory');
        }
      }
    } catch (err) {
      console.error('[MemoryTab] Quick add error:', err);
    } finally {
      setIsQuickSaving(false);
    }
  };

  const handleOpenMemory = (mem: MemoryItem) => {
    setSelectedId(mem.id);
    setIsCreatingNew(false);
    setDraftTitle(mem.title || '');
    setDraftContent(mem.content || '');
    setDraftCategory(mem.category || 'profile');
    setDraftTags(Array.isArray(mem.tags) ? mem.tags.join(', ') : '');
    setDraftPinned(Boolean(mem.pinned));
    setIsDirty(false);
    setIsEditorOpen(true);
  };

  const handleStartNew = (starter?: (typeof STARTER_MEMORIES)[number]) => {
    setSelectedId(null);
    setIsCreatingNew(true);
    setDraftTitle(starter?.title || '');
    setDraftContent(starter?.content || '');
    setDraftCategory(
      starter?.category ||
        (activeFilter !== 'all' && activeFilter !== 'pinned' ? activeFilter : 'profile')
    );
    setDraftTags(starter?.tags || '');
    setDraftPinned(false);
    setIsDirty(Boolean(starter));
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    setIsEditorOpen(false);
    setSelectedId(null);
    setIsCreatingNew(false);
    setIsDirty(false);
  };

  const handleTogglePin = async (e: React.MouseEvent, id: string, currentState: boolean) => {
    e.stopPropagation();
    const nextState = !currentState;
    try {
      if (window.jarvisAPI?.pinMemory) {
        await window.jarvisAPI.pinMemory(id, nextState);
        setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, pinned: nextState } : m)));
        if (selectedId === id) setDraftPinned(nextState);
        showNotice(nextState ? 'Pinned' : 'Unpinned');
      }
    } catch (err) {
      console.error('[MemoryTab] Pin error:', err);
    }
  };

  const handleDelete = async (e?: React.MouseEvent, targetId?: string) => {
    if (e) e.stopPropagation();
    const idToDelete = targetId || selectedId;
    if (!idToDelete) return;

    const item = memories.find((m) => m.id === idToDelete);
    const title = item?.title || 'this memory';
    if (!window.confirm(`Delete "${title}"?`)) return;

    try {
      if (window.jarvisAPI?.deleteMemory) {
        await window.jarvisAPI.deleteMemory(idToDelete);
        setMemories((prev) => prev.filter((m) => m.id !== idToDelete));
        if (selectedId === idToDelete) handleCloseEditor();
        showNotice('Memory deleted');
      }
    } catch (err) {
      console.error('[MemoryTab] Delete error:', err);
    }
  };

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!draftTitle.trim() || !draftContent.trim()) return;

    const tagsArr = draftTags
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    try {
      if (isCreatingNew) {
        if (window.jarvisAPI?.addMemory) {
          const created = await window.jarvisAPI.addMemory({
            title: draftTitle.trim(),
            content: draftContent.trim(),
            category: draftCategory,
            tags: tagsArr,
            pinned: draftPinned,
            confidence: 1.0,
            userConfirmed: true,
            sourceConversationId: activeConversationId || undefined,
          });
          if (created) {
            setMemories((prev) => [created, ...prev]);
            showNotice('Memory created');
            handleCloseEditor();
          }
        }
      } else if (selectedId) {
        if (window.jarvisAPI?.updateMemory) {
          const updated = await window.jarvisAPI.updateMemory(selectedId, {
            title: draftTitle.trim(),
            content: draftContent.trim(),
            category: draftCategory,
            tags: tagsArr,
            pinned: draftPinned,
            reason: 'User edited memory in tab',
          });
          if (updated) {
            setMemories((prev) => prev.map((m) => (m.id === selectedId ? updated : m)));
            showNotice('Changes saved');
            handleCloseEditor();
          }
        }
      }
    } catch (err) {
      console.error('[MemoryTab] Save error:', err);
    }
  };

  const getCount = (filterId: 'all' | MemoryCategory | 'pinned') => {
    if (filterId === 'all') return memories.length;
    if (filterId === 'pinned') return memories.filter((m) => m.pinned).length;
    return memories.filter((m) => m.category === filterId).length;
  };

  const formatDate = (ts?: number) => {
    if (!ts) return '';
    return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto w-full pb-12 select-none">
      {/* Toast Notice */}
      {statusNotice && (
        <div className="fixed top-5 right-5 z-[9999] flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 text-xs font-medium shadow-lg">
          <Check className="w-3.5 h-3.5" />
          <span>{statusNotice}</span>
        </div>
      )}

      {!isEditorOpen ? (
        <>
          {/* Unified Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Filter Tabs */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100/80 dark:bg-[#11131a] border border-gray-200/80 dark:border-white/[0.06] overflow-x-auto no-scrollbar">
              {CATEGORY_TABS.map((tab) => {
                const count = getCount(tab.id);
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFilter(tab.id)}
                    className={`h-7 px-2.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1.5 shrink-0 cursor-pointer border-none ${
                      active
                        ? 'bg-white dark:bg-[#1d202b] text-gray-900 dark:text-white shadow-2xs font-semibold'
                        : 'bg-transparent text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {count > 0 && (
                      <span className="text-[10px] font-mono tabular-nums opacity-65">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Right: Search + Sync + New */}
            <div className="flex items-center gap-2">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-gray-400 dark:text-zinc-500 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search memories..."
                  className="h-8 w-44 sm:w-52 pl-8 pr-7 rounded-full text-xs bg-white dark:bg-[#0f1016] border border-gray-200 dark:border-white/[0.08] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none focus:border-gray-400 dark:focus:border-white/25 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-zinc-200 bg-transparent border-none p-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={loadMemories}
                disabled={isLoading}
                title="Sync memories"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white dark:bg-[#0f1016] border border-gray-200 dark:border-white/[0.08] text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => handleStartNew()}
                className="h-8 px-3.5 rounded-full text-xs font-semibold bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 border-none transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>New</span>
              </button>
            </div>
          </div>

          {/* Inline Quick-Capture Bar */}
          <form
            onSubmit={handleQuickAdd}
            className="flex items-center gap-2 p-1.5 pl-3.5 rounded-2xl bg-white dark:bg-[#0f1016] border border-gray-200/90 dark:border-white/[0.08] focus-within:border-gray-400 dark:focus-within:border-white/25 transition-colors"
          >
            <input
              type="text"
              value={quickInput}
              onChange={(e) => setQuickInput(e.target.value)}
              placeholder="Tell Grokki something to remember..."
              className="flex-1 min-w-0 h-8 bg-transparent border-none outline-none text-[13px] text-gray-900 dark:text-zinc-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
            />
            <select
              value={quickCategory}
              onChange={(e) => setQuickCategory(e.target.value as MemoryCategory)}
              aria-label="Category"
              className="h-7 px-2 rounded-lg text-[11px] font-medium bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-zinc-300 border-none outline-none cursor-pointer"
            >
              <option value="profile">Profile</option>
              <option value="project">Project</option>
              <option value="knowledge">Knowledge</option>
              <option value="episodic">Note</option>
            </select>
            <button
              type="submit"
              disabled={!quickInput.trim() || isQuickSaving}
              className="h-7 px-3 rounded-xl text-[11.5px] font-semibold bg-gray-900 dark:bg-white text-white dark:text-zinc-900 border-none cursor-pointer transition-opacity disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {isQuickSaving ? 'Saving...' : 'Remember'}
            </button>
          </form>

          {/* Memory Grid or Starter Templates Empty State */}
          {filteredMemories.length === 0 ? (
            <div className="flex flex-col items-center pt-4">
              {searchQuery ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-gray-700 dark:text-zinc-300">
                    No memories match &ldquo;{searchQuery}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mt-2 text-xs text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white underline bg-transparent border-none cursor-pointer"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <>
                  <div className="text-center mb-6">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {activeFilter === 'all' ? 'Start your memory vault' : `No ${activeFilter} memories yet`}
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-zinc-400 mt-1">
                      Save preferences, coding rules, or project context—Grokki recalls them automatically.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full">
                    {STARTER_MEMORIES.map((tpl) => {
                      const Icon = tpl.icon;
                      return (
                        <button
                          key={tpl.title}
                          type="button"
                          onClick={() => handleStartNew(tpl)}
                          className="flex items-start gap-3.5 p-4 rounded-2xl border border-gray-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0f1016] hover:bg-gray-50 dark:hover:bg-white/[0.04] hover:border-gray-300 dark:hover:border-white/[0.15] text-left transition-all cursor-pointer group"
                        >
                          <Icon className="w-4 h-4 text-gray-400 dark:text-zinc-500 group-hover:text-gray-900 dark:group-hover:text-white mt-0.5 shrink-0 transition-colors" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-gray-900 dark:text-zinc-100">
                              {tpl.title}
                            </div>
                            <div className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                              {tpl.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredMemories.map((mem) => {
                const meta = CATEGORY_META[mem.category] || CATEGORY_META.profile;
                return (
                  <div
                    key={mem.id}
                    onClick={() => handleOpenMemory(mem)}
                    className={`group relative rounded-2xl border p-4 flex flex-col gap-2.5 cursor-pointer transition-all text-left ${
                      mem.pinned
                        ? 'bg-amber-50/40 dark:bg-amber-500/[0.04] border-amber-200/80 dark:border-amber-500/20 hover:border-amber-300 dark:hover:border-amber-500/35'
                        : 'bg-white dark:bg-[#0f1016] border-gray-200/80 dark:border-white/[0.08] hover:border-gray-300 dark:hover:border-white/[0.16]'
                    }`}
                  >
                    {/* Top Row: Category Dot + Actions */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-gray-500 dark:text-zinc-400">
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                        <span>{meta.label}</span>
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(e, mem.id, Boolean(mem.pinned))}
                          title={mem.pinned ? 'Unpin' : 'Pin to top'}
                          className={`p-1 rounded-md bg-transparent border-none cursor-pointer transition-all ${
                            mem.pinned
                              ? 'text-amber-500 opacity-100'
                              : 'text-gray-400 hover:text-gray-900 dark:hover:text-white opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <Pin className={`w-3.5 h-3.5 ${mem.pinned ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenMemory(mem);
                          }}
                          title="Edit"
                          className="p-1 rounded-md text-gray-400 hover:text-gray-900 dark:hover:text-white bg-transparent border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, mem.id)}
                          title="Delete"
                          className="p-1 rounded-md text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 bg-transparent border-none cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Title & Content */}
                    <div className="flex flex-col gap-1">
                      <h4 className="text-[13.5px] font-semibold text-gray-900 dark:text-zinc-100 leading-snug line-clamp-1">
                        {mem.title}
                      </h4>
                      <p className="text-xs text-gray-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {mem.content}
                      </p>
                    </div>

                    {/* Footer: Tags + Date */}
                    <div className="flex items-center justify-between gap-2 pt-1 mt-auto text-[11px] text-gray-400 dark:text-zinc-500">
                      <div className="flex items-center gap-1.5 min-w-0 overflow-hidden">
                        {Array.isArray(mem.tags) &&
                          mem.tags.slice(0, 3).map((tag, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/[0.05] text-gray-500 dark:text-zinc-400 font-mono text-[10px] truncate"
                            >
                              #{tag}
                            </span>
                          ))}
                      </div>
                      <span className="font-mono text-[10.5px] shrink-0">
                        {formatDate(mem.updatedAt || mem.createdAt)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        /* Focused Distraction-Free Note Editor */
        <div className="rounded-2xl bg-white dark:bg-[#0f1016] border border-gray-200 dark:border-white/[0.08] overflow-hidden">
          <form onSubmit={handleSave} className="flex flex-col">
            {/* Editor Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-gray-100 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={handleCloseEditor}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white bg-transparent border-none p-0 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              <div className="flex items-center gap-2">
                <GlideSelect
                  options={CATEGORY_OPTIONS}
                  value={draftCategory}
                  onChange={(val) => {
                    setDraftCategory(val as MemoryCategory);
                    setIsDirty(true);
                  }}
                  size="sm"
                  radius={8}
                  menuWidth={200}
                />

                <button
                  type="button"
                  onClick={() => {
                    setDraftPinned(!draftPinned);
                    setIsDirty(true);
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-medium transition-colors inline-flex items-center gap-1.5 cursor-pointer border ${
                    draftPinned
                      ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-500/30'
                      : 'bg-transparent border-gray-200 dark:border-white/[0.08] text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Pin className={`w-3.5 h-3.5 ${draftPinned ? 'fill-current' : ''}`} />
                  <span>{draftPinned ? 'Pinned' : 'Pin'}</span>
                </button>

                {!isCreatingNew && (
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e)}
                    title="Delete memory"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 bg-transparent border-none cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Clean Note Surface */}
            <div className="p-5 flex flex-col gap-3">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => {
                  setDraftTitle(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Memory title..."
                autoFocus
                className="w-full text-base font-semibold bg-transparent border-none outline-none text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-zinc-600"
              />

              <textarea
                rows={8}
                value={draftContent}
                onChange={(e) => {
                  setDraftContent(e.target.value);
                  setIsDirty(true);
                }}
                placeholder="Write what Grokki should remember..."
                className="w-full bg-transparent border-none outline-none text-[13px] text-gray-700 dark:text-zinc-300 placeholder:text-gray-400 dark:placeholder:text-zinc-600 resize-none leading-relaxed"
              />

              <div className="flex items-center gap-2 pt-3 border-t border-gray-100 dark:border-white/[0.06]">
                <Tag className="w-3.5 h-3.5 text-gray-400 dark:text-zinc-500 shrink-0" />
                <input
                  type="text"
                  value={draftTags}
                  onChange={(e) => {
                    setDraftTags(e.target.value);
                    setIsDirty(true);
                  }}
                  placeholder="Add tags separated by commas (e.g. coding, preferences)"
                  className="flex-1 bg-transparent border-none outline-none text-xs text-gray-600 dark:text-zinc-300 placeholder:text-gray-400 dark:placeholder:text-zinc-600"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3 border-t border-gray-100 dark:border-white/[0.06] bg-gray-50/60 dark:bg-[#0b0c10] flex items-center justify-between">
              <span className="text-[11px] text-gray-400 dark:text-zinc-500">
                {isCreatingNew ? 'New memory' : isDirty ? 'Unsaved changes' : 'Saved'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCloseEditor}
                  className="h-8 px-3 rounded-lg text-xs font-medium text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white bg-transparent border-none cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!draftTitle.trim() || !draftContent.trim()}
                  className="h-8 px-4 rounded-full text-xs font-semibold bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-zinc-200 text-white dark:text-zinc-900 border-none disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isCreatingNew ? 'Save memory' : 'Save changes'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default MemoryTab;
