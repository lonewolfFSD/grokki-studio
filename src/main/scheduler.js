const fs = require('fs');
const path = require('path');
const { getDataDir } = require('./data_dir');

class TaskScheduler {
  constructor() {
    this.storePath = path.join(getDataDir(), 'schedules.json');
    this.jobs = [];
    this.timer = null;
    this.executor = null;
    this.onNotify = null;
    this.runningIds = new Set();
    this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.storePath)) {
        const raw = fs.readFileSync(this.storePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.jobs = parsed;
        }
      }
    } catch (err) {
      console.warn('[Scheduler] Failed to load schedules:', err.message);
      this.jobs = [];
    }
  }

  _save() {
    try {
      const dir = path.dirname(this.storePath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.storePath, JSON.stringify(this.jobs, null, 2), 'utf8');
    } catch (err) {
      console.warn('[Scheduler] Failed to save schedules:', err.message);
    }
  }

  _computeNextRun(job, fromTs = Date.now()) {
    if (!job.enabled) return null;

    if (job.runOnceAt) {
      return job.lastRunAt ? null : job.runOnceAt;
    }

    if (job.dailyTime && /^\d{1,2}:\d{2}$/.test(job.dailyTime)) {
      const [h, m] = job.dailyTime.split(':').map((n) => parseInt(n, 10));
      if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        const next = new Date(fromTs);
        next.setHours(h, m, 0, 0);
        if (next.getTime() <= fromTs) {
          next.setDate(next.getDate() + 1);
        }
        return next.getTime();
      }
    }

    const mins = Math.max(1, Number(job.intervalMinutes) || 60);
    return fromTs + mins * 60 * 1000;
  }

  start(executor, onNotify = null) {
    this.executor = executor;
    this.onNotify = onNotify;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      this._tick().catch(() => {});
    }, 30000);
    if (this.timer.unref) this.timer.unref();
    console.log(`[Scheduler] Started with ${this.jobs.length} saved task(s).`);
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  listJobs() {
    return this.jobs.map((j) => ({
      ...j,
      isRunning: this.runningIds.has(j.id),
    }));
  }

  createJob({
    name,
    prompt,
    mode = 'chat',
    intervalMinutes = null,
    dailyTime = null,
    delayMinutes = null,
    workspaceRoot = '',
  } = {}) {
    const cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      return { success: false, error: 'A prompt is required to schedule a task.' };
    }

    const now = Date.now();
    const id = `sched_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const job = {
      id,
      name: String(name || cleanPrompt.slice(0, 48)).trim(),
      prompt: cleanPrompt,
      mode: mode === 'agent' ? 'agent' : 'chat',
      workspaceRoot: workspaceRoot || '',
      intervalMinutes: intervalMinutes ? Math.max(1, Number(intervalMinutes)) : null,
      dailyTime: dailyTime && /^\d{1,2}:\d{2}$/.test(String(dailyTime).trim()) ? String(dailyTime).trim() : null,
      runOnceAt: delayMinutes ? now + Math.max(1, Number(delayMinutes)) * 60 * 1000 : null,
      enabled: true,
      createdAt: now,
      lastRunAt: null,
      lastStatus: null,
      lastResult: null,
      nextRunAt: null,
    };

    if (!job.intervalMinutes && !job.dailyTime && !job.runOnceAt) {
      job.intervalMinutes = 60;
    }
    job.nextRunAt = this._computeNextRun(job, now);

    this.jobs.unshift(job);
    this._save();
    return { success: true, job };
  }

  toggleJob(id, enabled) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return { success: false, error: 'Scheduled task not found.' };
    job.enabled = typeof enabled === 'boolean' ? enabled : !job.enabled;
    job.nextRunAt = this._computeNextRun(job, Date.now());
    this._save();
    return { success: true, job };
  }

  deleteJob(id) {
    const before = this.jobs.length;
    this.jobs = this.jobs.filter((j) => j.id !== id);
    if (this.jobs.length === before) {
      return { success: false, error: 'Scheduled task not found.' };
    }
    this._save();
    return { success: true };
  }

  async runJobNow(id) {
    const job = this.jobs.find((j) => j.id === id);
    if (!job) return { success: false, error: 'Scheduled task not found.' };
    return await this._executeJob(job);
  }

  async _tick() {
    if (!this.executor || this.jobs.length === 0) return;
    const now = Date.now();
    for (const job of this.jobs) {
      if (!job.enabled || this.runningIds.has(job.id)) continue;
      if (!job.nextRunAt) {
        job.nextRunAt = this._computeNextRun(job, now);
        this._save();
        continue;
      }
      if (now >= job.nextRunAt) {
        this._executeJob(job).catch(() => {});
      }
    }
  }

  async _executeJob(job) {
    if (!this.executor) return { success: false, error: 'Scheduler executor not initialized.' };
    if (this.runningIds.has(job.id)) return { success: false, error: 'Task is already running.' };

    this.runningIds.add(job.id);
    const startedAt = Date.now();
    try {
      const result = await this.executor(job);
      const rawReply = String(result?.reply || result?.message || 'Completed.').trim();
      // Strip <think>...</think> reasoning blocks (and any unclosed trailing <think>) before saving/notifying
      const strippedReply = rawReply
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/<think>[\s\S]*$/gi, '')
        .trim();
      const reply = strippedReply || 'Completed (no final output was returned).';
      job.lastRunAt = startedAt;
      job.lastStatus = result?.success === false ? 'failed' : 'completed';
      job.lastResult = reply.slice(0, 4000);
      if (job.runOnceAt) {
        job.enabled = false;
        job.nextRunAt = null;
      } else {
        job.nextRunAt = this._computeNextRun(job, Date.now());
      }
      this._save();
      if (typeof this.onNotify === 'function') {
        try {
          this.onNotify(job, { success: job.lastStatus === 'completed', reply });
        } catch (_) {}
      }
      return { success: true, job, reply };
    } catch (err) {
      job.lastRunAt = startedAt;
      job.lastStatus = 'failed';
      job.lastResult = String(err?.message || err || 'Unknown error').slice(0, 800);
      job.nextRunAt = job.runOnceAt ? null : this._computeNextRun(job, Date.now());
      if (job.runOnceAt) job.enabled = false;
      this._save();
      return { success: false, error: job.lastResult, job };
    } finally {
      this.runningIds.delete(job.id);
    }
  }
}

module.exports = new TaskScheduler();
