import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { marked } from 'marked';
import {
  CalendarCheck2,
  Clock,
  Search,
  Plus,
  Play,
  Trash2,
  SlidersHorizontal,
  X,
  Newspaper,
  Calendar,
  Activity,
  GraduationCap,
  Compass,
  HardDrive,
  Code2,
  CheckCircle2,
  Loader2,
  Film,
  BookOpen,
  Dumbbell,
  Wallet,
} from 'lucide-react';

export interface ScheduledTaskItem {
  id: string;
  name: string;
  prompt: string;
  mode: 'chat' | 'agent';
  workspaceRoot?: string;
  intervalMinutes?: number | null;
  dailyTime?: string | null;
  runOnceAt?: number | null;
  enabled: boolean;
  createdAt: number;
  lastRunAt?: number | null;
  lastStatus?: 'completed' | 'failed' | null;
  lastResult?: string | null;
  nextRunAt?: number | null;
  isRunning?: boolean;
}

interface StarterTemplate {
  title: string;
  desc: string;
  prompt: string;
  scheduleType: 'daily' | 'interval' | 'once';
  dailyTime?: string;
  intervalMinutes?: number;
  mode?: 'chat' | 'agent';
  icon: React.FC<{ className?: string }>;
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    title: 'Daily tech briefing',
    desc: 'Send me a concise roundup of top tech and AI news every morning.',
    prompt: "Give me a concise daily roundup of today's top tech and AI news.",
    scheduleType: 'daily',
    dailyTime: '09:00',
    mode: 'chat',
    icon: Newspaper,
  },
  {
    title: 'Morning agenda',
    desc: 'Check my Google Calendar and summarize meetings and deadlines.',
    prompt: 'What meetings, events, and deadlines do I have on Google Calendar today?',
    scheduleType: 'daily',
    dailyTime: '08:30',
    mode: 'chat',
    icon: Calendar,
  },
  {
    title: 'PC health check',
    desc: 'Inspect CPU load, GPU temperature, and memory usage periodically.',
    prompt: '/status',
    scheduleType: 'interval',
    intervalMinutes: 120,
    mode: 'chat',
    icon: Activity,
  },
  {
    title: 'Learn something new',
    desc: 'Send me a 5-minute daily lesson on a programming or CS topic.',
    prompt: 'Teach me one practical software engineering concept in under 5 minutes with a short example.',
    scheduleType: 'daily',
    dailyTime: '20:00',
    mode: 'chat',
    icon: GraduationCap,
  },
  {
    title: 'Plan my weekend',
    desc: 'Suggest relaxing or productive weekend ideas every Friday evening.',
    prompt: 'Suggest 5 fun, practical ideas for my weekend.',
    scheduleType: 'daily',
    dailyTime: '18:00',
    mode: 'chat',
    icon: Compass,
  },
  {
    title: 'Storage cleanup check',
    desc: 'Check disk space and remind me to clear temporary junk files.',
    prompt: '/clean',
    scheduleType: 'interval',
    intervalMinutes: 1440,
    mode: 'chat',
    icon: HardDrive,
  },
  {
    title: 'Workspace git summary',
    desc: 'Summarize uncommitted changes and recent git status in my project.',
    prompt: 'Check git status and summarize what has changed in the active workspace.',
    scheduleType: 'daily',
    dailyTime: '17:30',
    mode: 'agent',
    icon: Code2,
  },
  {
    title: 'Daily reflection',
    desc: 'Prompt me each evening to review wins and set priorities for tomorrow.',
    prompt: 'Give me 3 quick evening reflection questions to wrap up my day and plan tomorrow.',
    scheduleType: 'daily',
    dailyTime: '21:30',
    mode: 'chat',
    icon: CheckCircle2,
  },
  {
    title: 'What to watch',
    desc: 'Pick three movies or shows for me every Friday night.',
    prompt: 'Recommend 3 great movies or shows to watch tonight with brief spoiler-free pitches.',
    scheduleType: 'interval',
    intervalMinutes: 10080,
    mode: 'chat',
    icon: Film,
  },
  {
    title: 'Recommend a book',
    desc: 'Pick three books for me each month based on my interests.',
    prompt: 'Recommend 3 engaging books to read this month across fiction, tech, and personal growth.',
    scheduleType: 'interval',
    intervalMinutes: 43200,
    mode: 'chat',
    icon: BookOpen,
  },
  {
    title: 'Plan workouts',
    desc: 'Plan my weekly workouts around my fitness goals and schedule.',
    prompt: 'Create a balanced weekly workout plan with warm-ups, exercises, and rest days.',
    scheduleType: 'interval',
    intervalMinutes: 10080,
    mode: 'chat',
    icon: Dumbbell,
  },
  {
    title: 'Create a budget',
    desc: 'Send me a clean monthly budget template and expense checklist.',
    prompt: 'Generate a clean monthly budget template with categories for essentials, savings, and discretionary spending.',
    scheduleType: 'interval',
    intervalMinutes: 43200,
    mode: 'chat',
    icon: Wallet,
  },
];

interface ScheduledTasksTabProps {
  activeWorkspaceRoot?: string;
}

export const ScheduledTasksTab: React.FC<ScheduledTasksTabProps> = ({ activeWorkspaceRoot = '' }) => {
  const [jobs, setJobs] = useState<ScheduledTaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'active' | 'paused'>('all');
  const [runningId, setRunningId] = useState<string | null>(null);
  const [expandedResultId, setExpandedResultId] = useState<string | null>(null);

  // Add modal state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPrompt, setFormPrompt] = useState('');
  const [formScheduleType, setFormScheduleType] = useState<'daily' | 'interval' | 'once'>('daily');
  const [formDailyTime, setFormDailyTime] = useState('09:00');
  const [formIntervalMinutes, setFormIntervalMinutes] = useState('60');
  const [formDelayMinutes, setFormDelayMinutes] = useState('15');
  const [formMode, setFormMode] = useState<'chat' | 'agent'>('chat');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadJobs = useCallback(async () => {
    try {
      const api = (window as any).jarvisAPI;
      if (api?.getSchedules) {
        const res = await api.getSchedules();
        if (res?.success && Array.isArray(res.jobs)) {
          setJobs(res.jobs);
        }
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
    const api = (window as any).jarvisAPI;
    if (api?.onScheduleUpdated) {
      const unsub = api.onScheduleUpdated((updated: ScheduledTaskItem[]) => {
        if (Array.isArray(updated)) setJobs(updated);
      });
      return () => {
        if (typeof unsub === 'function') unsub();
      };
    }
  }, [loadJobs]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filterMode === 'active' && !job.enabled) return false;
      if (filterMode === 'paused' && job.enabled) return false;
      if (!q) return true;
      return (
        job.name.toLowerCase().includes(q) ||
        job.prompt.toLowerCase().includes(q)
      );
    });
  }, [jobs, searchQuery, filterMode]);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return STARTER_TEMPLATES;
    return STARTER_TEMPLATES.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.desc.toLowerCase().includes(q) ||
        t.prompt.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const openModalWithTemplate = (tpl?: StarterTemplate) => {
    setErrorMsg(null);
    if (tpl) {
      setFormName(tpl.title);
      setFormPrompt(tpl.prompt);
      setFormScheduleType(tpl.scheduleType);
      setFormDailyTime(tpl.dailyTime || '09:00');
      setFormIntervalMinutes(String(tpl.intervalMinutes || 60));
      setFormDelayMinutes('15');
      setFormMode(tpl.mode || 'chat');
    } else {
      setFormName('');
      setFormPrompt('');
      setFormScheduleType('daily');
      setFormDailyTime('09:00');
      setFormIntervalMinutes('60');
      setFormDelayMinutes('15');
      setFormMode('chat');
    }
    setIsAddOpen(true);
  };

  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPrompt.trim()) {
      setErrorMsg('Please enter an instruction for Grokki.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const api = (window as any).jarvisAPI;
      if (!api?.createSchedule) {
        setErrorMsg('Restart Grokki Studio to enable background scheduling.');
        setSaving(false);
        return;
      }
      const payload: any = {
        name: formName.trim() || formPrompt.trim().slice(0, 48),
        prompt: formPrompt.trim(),
        mode: formMode,
        workspaceRoot: formMode === 'agent' ? activeWorkspaceRoot : '',
      };
      if (formScheduleType === 'daily') {
        payload.dailyTime = formDailyTime || '09:00';
      } else if (formScheduleType === 'interval') {
        payload.intervalMinutes = Math.max(1, parseInt(formIntervalMinutes, 10) || 60);
      } else {
        payload.delayMinutes = Math.max(1, parseInt(formDelayMinutes, 10) || 15);
      }
      const res = await api.createSchedule(payload);
      if (res?.success) {
        setIsAddOpen(false);
        await loadJobs();
      } else {
        setErrorMsg(res?.error || 'Failed to create scheduled task.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to create scheduled task.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (job: ScheduledTaskItem) => {
    const api = (window as any).jarvisAPI;
    if (!api?.toggleSchedule) return;
    await api.toggleSchedule(job.id, !job.enabled);
    await loadJobs();
  };

  const handleDelete = async (id: string) => {
    const api = (window as any).jarvisAPI;
    if (!api?.deleteSchedule) return;
    await api.deleteSchedule(id);
    await loadJobs();
  };

  const handleRunNow = async (id: string) => {
    const api = (window as any).jarvisAPI;
    if (!api?.runScheduleNow) return;
    setRunningId(id);
    try {
      await api.runScheduleNow(id);
      await loadJobs();
      setExpandedResultId(id);
    } finally {
      setRunningId(null);
    }
  };

  const formatCadence = (job: ScheduledTaskItem) => {
    if (job.dailyTime) return `Daily · ${job.dailyTime}`;
    if (job.runOnceAt) return 'One-shot';
    if (job.intervalMinutes) {
      if (job.intervalMinutes >= 1440 && job.intervalMinutes % 1440 === 0) {
        const d = job.intervalMinutes / 1440;
        return `Every ${d}d`;
      }
      if (job.intervalMinutes >= 60 && job.intervalMinutes % 60 === 0) {
        const h = job.intervalMinutes / 60;
        return `Every ${h}h`;
      }
      return `Every ${job.intervalMinutes}m`;
    }
    return 'Scheduled';
  };

  const cycleFilter = () => {
    setFilterMode((prev) => (prev === 'all' ? 'active' : prev === 'active' ? 'paused' : 'all'));
  };

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full pb-16">
      {/* Top Bar (ChatGPT Scheduled style) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <h1 className="text-lg font-semibold text-gray-900 dark:text-white tracking-tight">
          Scheduled
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={cycleFilter}
            title={`Filter: ${filterMode}`}
            className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full text-[11.5px] font-medium border transition-colors cursor-pointer ${
              filterMode !== 'all'
                ? 'bg-gray-900 dark:bg-white text-white dark:text-gray-900 border-transparent'
                : 'bg-transparent text-gray-500 dark:text-gray-400 border-gray-200 dark:border-white/[0.1] hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {filterMode !== 'all' && <span className="capitalize">{filterMode}</span>}
          </button>

          <div className="relative flex items-center">
            <Search className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500 absolute left-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="h-8 w-44 sm:w-52 pl-8 pr-3 rounded-full text-xs bg-white dark:bg-[#0e0f14] border border-gray-200 dark:border-white/[0.1] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-gray-500 outline-none focus:border-gray-400 dark:focus:border-white/25 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={() => openModalWithTemplate()}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-gray-100 text-white dark:text-gray-900 border-none cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Active / Saved Scheduled Tasks */}
      {!loading && filteredJobs.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 px-1">
            Your tasks ({filteredJobs.length})
          </div>
          <div className="flex flex-col gap-2">
            {filteredJobs.map((job) => {
              const isBusy = runningId === job.id || job.isRunning;
              const isExpanded = expandedResultId === job.id;
              return (
                <div
                  key={job.id}
                  className="rounded-xl border border-gray-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0e0f14] px-4 py-3 flex flex-col gap-2 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[13px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {job.name}
                        </span>
                        <span className="text-[10.5px] font-mono px-2 py-0.5 rounded-full bg-gray-100 dark:bg-white/[0.06] text-gray-600 dark:text-gray-300">
                          {formatCadence(job)}
                        </span>
                        <span className="text-[10.5px] uppercase font-mono px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/[0.05] text-gray-500 dark:text-gray-400">
                          {job.mode}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                        {job.prompt}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5 text-[11px] text-gray-400 dark:text-gray-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {job.enabled && job.nextRunAt
                            ? `Next: ${new Date(job.nextRunAt).toLocaleString()}`
                            : 'Paused'}
                        </span>
                        {job.lastRunAt && (
                          <button
                            type="button"
                            onClick={() => setExpandedResultId(isExpanded ? null : job.id)}
                            className="text-[11px] text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white underline bg-transparent border-none p-0 cursor-pointer"
                          >
                            {isExpanded ? 'Hide last result' : `Last run (${job.lastStatus || 'done'})`}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!!isBusy}
                        onClick={() => handleRunNow(job.id)}
                        title="Run now"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/[0.08] bg-transparent border-none cursor-pointer transition-colors disabled:opacity-50"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={job.enabled}
                        onClick={() => handleToggle(job)}
                        title={job.enabled ? 'Pause task' : 'Resume task'}
                        className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full border-none p-0.5 transition-colors ${
                          job.enabled ? 'bg-gray-900 dark:bg-white' : 'bg-gray-300 dark:bg-white/15'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full transition-transform ${
                            job.enabled
                              ? 'translate-x-4 bg-white dark:bg-gray-900'
                              : 'translate-x-0 bg-white dark:bg-gray-400'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(job.id)}
                        title="Delete task"
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 bg-transparent border-none cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && job.lastResult && (() => {
                    const cleaned = String(job.lastResult)
                      .replace(/<think>[\s\S]*?<\/think>/gi, '')
                      .replace(/<think>[\s\S]*$/gi, '')
                      .trim();
                    const html = cleaned
                      ? (marked.parse(cleaned, { async: false, breaks: true }) as string)
                      : '';
                    return (
                      <div className="mt-1 pt-2.5 border-t border-gray-100 dark:border-white/[0.06] text-xs text-gray-700 dark:text-gray-300 leading-relaxed max-h-60 overflow-y-auto no-scrollbar">
                        {html ? (
                          <div
                            className="prose prose-xs dark:prose-invert max-w-none [&_p]:my-1 [&_ul]:my-1 [&_ol]:my-1 [&_li]:my-0.5 [&_strong]:text-gray-900 dark:[&_strong]:text-white"
                            dangerouslySetInnerHTML={{ __html: html }}
                          />
                        ) : (
                          <span className="italic text-gray-400 dark:text-gray-500">
                            No final response captured — run this task again.
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Hero + Starter Templates Grid (ChatGPT Scheduled style) */}
      <section className="flex flex-col items-center pt-16">
        {jobs.length === 0 && (
          <div className="flex flex-col items-center text-center mb-10">
            <CalendarCheck2 className="w-9 h-9 text-gray-700 dark:text-gray-300 mb-3 stroke-[1.7]" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white tracking-tight">
              Schedule a task
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Grokki can take care of ongoing tasks so you don&apos;t have to.
            </p>
          </div>
        )}

        {jobs.length > 0 && (
          <div className="w-full max-w-3xl text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-2.5 px-1">
            Templates
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-3xl">
          {filteredTemplates.map((tpl) => {
            const Icon = tpl.icon;
            return (
              <button
                key={tpl.title}
                type="button"
                onClick={() => openModalWithTemplate(tpl)}
                className="flex items-start gap-3.5 px-4 py-3.5 rounded-2xl border border-gray-200/80 dark:border-white/[0.08] bg-white dark:bg-[#0e0f14] hover:bg-gray-50 dark:hover:bg-white/[0.04] hover:border-gray-300 dark:hover:border-white/[0.15] text-left transition-all cursor-pointer group"
              >
                <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400 group-hover:text-gray-900 dark:group-hover:text-white mt-0.5 shrink-0 transition-colors" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-gray-900 dark:text-gray-100 leading-snug">
                    {tpl.title}
                  </div>
                  <div className="text-[12px] text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                    {tpl.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Add Scheduled Task Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 dark:bg-black/75 backdrop-blur-xs p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <form
            onSubmit={handleSaveTask}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13141a] border border-gray-200 dark:border-white/10 shadow-2xl p-5 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                New scheduled task
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-900 dark:hover:text-white bg-transparent border-none cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Name</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Daily tech briefing"
                className="h-9 px-3 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none focus:border-gray-400 dark:focus:border-white/25"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Instructions</label>
              <textarea
                rows={3}
                value={formPrompt}
                onChange={(e) => setFormPrompt(e.target.value)}
                placeholder="What should Grokki do when this runs?"
                className="p-3 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none focus:border-gray-400 dark:focus:border-white/25 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">Schedule</label>
                <select
                  value={formScheduleType}
                  onChange={(e) => setFormScheduleType(e.target.value as 'daily' | 'interval' | 'once')}
                  className="h-9 px-2.5 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none"
                >
                  <option value="daily">Daily at time</option>
                  <option value="interval">Every N minutes</option>
                  <option value="once">One-shot delay</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                  {formScheduleType === 'daily' ? 'Time (24h)' : 'Minutes'}
                </label>
                {formScheduleType === 'daily' ? (
                  <input
                    type="time"
                    value={formDailyTime}
                    onChange={(e) => setFormDailyTime(e.target.value)}
                    className="h-9 px-2.5 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none"
                  />
                ) : formScheduleType === 'interval' ? (
                  <input
                    type="number"
                    min={1}
                    value={formIntervalMinutes}
                    onChange={(e) => setFormIntervalMinutes(e.target.value)}
                    className="h-9 px-2.5 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none"
                  />
                ) : (
                  <input
                    type="number"
                    min={1}
                    value={formDelayMinutes}
                    onChange={(e) => setFormDelayMinutes(e.target.value)}
                    className="h-9 px-2.5 rounded-lg text-xs bg-gray-50 dark:bg-[#0b0c10] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white outline-none"
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Execution Mode</span>
              <div className="inline-flex rounded-lg p-0.5 bg-gray-100 dark:bg-white/[0.06] border border-gray-200 dark:border-white/[0.08]">
                {(['chat', 'agent'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setFormMode(m)}
                    className={`px-3 py-1 rounded-md text-[11px] font-medium capitalize border-none cursor-pointer transition-colors ${
                      formMode === m
                        ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white shadow-2xs'
                        : 'bg-transparent text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{errorMsg}</p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="h-8 px-3.5 rounded-lg text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white bg-transparent border-none cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-8 px-4 rounded-lg text-xs font-semibold bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-gray-100 text-white dark:text-gray-900 border-none cursor-pointer transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save task'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default ScheduledTasksTab;
