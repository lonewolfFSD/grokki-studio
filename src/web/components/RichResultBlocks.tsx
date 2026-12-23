import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Download,
  FolderOpen,
  Table as TableIcon,
  Search,
  Copy,
  Check,
  ArrowUpDown,
  Film,
  Image as ImageIcon,
} from 'lucide-react';
import { ActionStep } from '../types/jarvis';

interface RichResultBlocksProps {
  content: string;
  actionsExecuted?: ActionStep[];
  onOpenImage?: (src: string, alt?: string, originRect?: DOMRect) => void;
}

interface MediaItem {
  kind: 'audio' | 'video' | 'image';
  source: string;
  isLocal: boolean;
  fileName: string;
}

interface TableDataset {
  title: string;
  columns: string[];
  rows: Record<string, any>[];
}

interface WhatsAppChatItem {
  name: string;
  isGroup: boolean;
  unreadCount: number;
  timestamp: string;
  fromMe: boolean;
  message: string;
}

export function parseWhatsAppChatsFromContent(content: string): WhatsAppChatItem[] | null {
  if (!content || !/Recent WhatsApp Chats:/i.test(content)) return null;

  const items: WhatsAppChatItem[] = [];
  const entryRe =
    /(?:^|\n)\s*\d+\.\s+\*\*([^*]+?)\*\*(?:\s*\[(\d+)\s+unread\])?(?:\s*\*\(([^)]+)\)\*)?:?\s*\n\s*\*([^*]+?):\*\s*"([\s\S]*?)"(?=\n\s*\d+\.\s+\*\*|\s*$)/g;

  let m: RegExpExecArray | null;
  while ((m = entryRe.exec(content)) !== null) {
    const rawName = (m[1] || '').trim();
    const isGroup = /^👥\s*/.test(rawName);
    const name = rawName.replace(/^👥\s*/, '').trim();
    const unreadCount = m[2] ? parseInt(m[2], 10) || 0 : 0;
    const timestamp = (m[3] || '').trim();
    const sender = (m[4] || '').replace(/^👥\s*/, '').trim();
    const fromMe = sender.toLowerCase() === 'you';
    // Clean ugly raw numeric WhatsApp LIDs/JIDs like @145325167783943
    const message = (m[5] || '')
      .replace(/@\d{10,}/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    items.push({
      name,
      isGroup,
      unreadCount,
      timestamp,
      fromMe,
      message,
    });
  }

  return items.length > 0 ? items : null;
}

export function isFullCardReplacementContent(content: string): boolean {
  return parseWhatsAppChatsFromContent(content) !== null;
}

const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|flac|aac)(?:\?[^\s"'`)]*)?$/i;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v)(?:\?[^\s"'`)]*)?$/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|gif)(?:\?[^\s"'`)]*)?$/i;

function getFileNameFromSource(src: string): string {
  const cleaned = src.split('?')[0].split('#')[0];
  const parts = cleaned.split(/[\\/]/);
  return parts[parts.length - 1] || src;
}

function normalizeCandidatePath(raw: string): string {
  return raw
    .trim()
    .replace(/^[`"'(\[]+/, '')
    .replace(/[`"'),.;:\]]+$/, '');
}

function extractMediaFromText(text: string, seen: Set<string>, out: MediaItem[], skipRemoteImages = true) {
  if (!text || typeof text !== 'string') return;

  // Match Windows local paths (e.g. E:\Grokki Studio\data\generated_audio\file.mp3), POSIX paths (/Users/.../file.mp3), and http(s) URLs
  const patterns = [
    /(?:[A-Za-z]:\\[^\n\r`"'<>|]+?\.(?:mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v|png|jpe?g|webp|gif))/gi,
    /(?:[A-Za-z]:\/[^\n\r`"'<>|]+?\.(?:mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v|png|jpe?g|webp|gif))/gi,
    /(?:https?:\/\/[^\s"'`<>()]+?\.(?:mp3|wav|ogg|m4a|flac|aac|mp4|webm|mov|m4v)(?:\?[^\s"'`<>()]*)?)/gi,
  ];

  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const candidate = normalizeCandidatePath(m[0]);
      if (!candidate || candidate.length < 6) continue;
      const isRemote = /^https?:\/\//i.test(candidate);
      const key = candidate.toLowerCase();
      if (seen.has(key)) continue;

      let kind: MediaItem['kind'] | null = null;
      if (AUDIO_EXT_RE.test(candidate)) kind = 'audio';
      else if (VIDEO_EXT_RE.test(candidate)) kind = 'video';
      else if (IMAGE_EXT_RE.test(candidate) && !(skipRemoteImages && isRemote)) kind = 'image';

      if (!kind) continue;
      seen.add(key);
      out.push({
        kind,
        source: candidate,
        isLocal: !isRemote,
        fileName: getFileNameFromSource(candidate),
      });
    }
  }
}

function findPrimaryObjectArray(obj: any, depth = 0): { key: string; rows: Record<string, any>[] } | null {
  if (depth > 3 || !obj) return null;
  if (Array.isArray(obj)) {
    const valid = obj.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
    if (valid.length >= 2) return { key: 'Results', rows: valid };
    return null;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (Array.isArray(v)) {
        const valid = v.filter((x) => x && typeof x === 'object' && !Array.isArray(x));
        if (valid.length >= 2) return { key: k, rows: valid };
      }
    }
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const nested = findPrimaryObjectArray(v, depth + 1);
        if (nested) return nested;
      }
    }
  }
  return null;
}

function buildTableFromRows(title: string, rows: Record<string, any>[]): TableDataset | null {
  if (!Array.isArray(rows) || rows.length < 2) return null;
  const colCounts = new Map<string, number>();
  const sample = rows.slice(0, 30);

  for (const row of sample) {
    for (const [k, v] of Object.entries(row)) {
      if (/token|secret|password|hash|key_hash/i.test(k)) continue;
      if (v !== undefined && v !== null) {
        colCounts.set(k, (colCounts.get(k) || 0) + 1);
      }
    }
  }

  // Pick up to 8 most populated columns, preferring scalar-friendly fields
  const columns = Array.from(colCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .slice(0, 8);

  if (columns.length < 2) return null;
  return { title, columns, rows };
}

function extractTables(content: string, actionsExecuted?: ActionStep[]): TableDataset[] {
  const tables: TableDataset[] = [];
  // If markdown already renders a pipe table, skip auto-extracting duplicate tables from raw JSON
  const hasMarkdownTable = /\n\|[^\n]+\|\n\|[\s:|-]+\|/m.test(content || '');

  // 1. Check MCP / plugin tool step outputs for structured JSON arrays
  if (Array.isArray(actionsExecuted) && !hasMarkdownTable) {
    for (const step of actionsExecuted) {
      const rawMsg =
        typeof step?.result === 'string'
          ? step.result
          : step?.result?.message || (typeof step?.result === 'object' ? JSON.stringify(step.result) : '');
      if (!rawMsg || rawMsg.length < 20) continue;

      const trimmed = rawMsg.trim();
      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) continue;
      try {
        const parsed = JSON.parse(trimmed);
        const found = findPrimaryObjectArray(parsed);
        if (found) {
          const cleanLabel = (step.name || found.key)
            .replace(/^mcp__([^_]+)__/, '$1 · ')
            .replace(/_/g, ' ')
            .trim();
          const ds = buildTableFromRows(cleanLabel, found.rows);
          if (ds) tables.push(ds);
        }
      } catch {
        // Not pure JSON
      }
    }
  }

  // 2. Check fenced ```json blocks in assistant reply for tabular arrays
  if (tables.length === 0 && !hasMarkdownTable && content) {
    const jsonFenceRe = /```json\s*\n([\s\S]*?)```/gi;
    let m: RegExpExecArray | null;
    while ((m = jsonFenceRe.exec(content)) !== null) {
      const body = m[1].trim();
      if (!body.startsWith('[') && !body.startsWith('{')) continue;
      try {
        const parsed = JSON.parse(body);
        const found = findPrimaryObjectArray(parsed);
        if (found) {
          const ds = buildTableFromRows(found.key.replace(/_/g, ' '), found.rows);
          if (ds) tables.push(ds);
        }
      } catch {}
    }
  }

  return tables.slice(0, 2);
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function formatCellValue(val: any): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) return val.map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ');
  if (typeof val === 'object') {
    return Object.entries(val)
      .slice(0, 3)
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
  }
  return String(val);
}

function guessMimeFromPath(filePath: string, kind: MediaItem['kind']): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.m4a')) return 'audio/mp4';
  if (lower.endsWith('.aac')) return 'audio/aac';
  if (lower.endsWith('.flac')) return 'audio/flac';
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.webm')) return kind === 'audio' ? 'audio/webm' : 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  return kind === 'audio' ? 'audio/mpeg' : kind === 'video' ? 'video/mp4' : 'image/jpeg';
}

async function loadLocalMediaDataUrl(filePath: string, kind: MediaItem['kind']): Promise<string | null> {
  const api = (window as any).jarvisAPI;
  if (!api) return null;

  if (typeof api.readMediaDataUrl === 'function') {
    const res = await api.readMediaDataUrl(filePath);
    if (res?.dataUrl) return res.dataUrl;
  }

  // Fallback for running Electron sessions before restart (reuses existing readImageDataUrl IPC)
  if (typeof api.readImageDataUrl === 'function') {
    const rawDataUrl = await api.readImageDataUrl(filePath);
    if (typeof rawDataUrl === 'string' && rawDataUrl.startsWith('data:')) {
      const commaIdx = rawDataUrl.indexOf(',');
      if (commaIdx !== -1) {
        const mime = guessMimeFromPath(filePath, kind);
        return `data:${mime};base64${rawDataUrl.slice(commaIdx)}`;
      }
      return rawDataUrl;
    }
  }

  return null;
}

/* ============================================================================
   MINIMAL WAVEFORM AUDIO PLAYER (Zero Shadow, Real Decoded Waveform, Light & Dark)
   ============================================================================ */
const WAVEFORM_BAR_COUNT = 48;

const InlineAudioPlayer: React.FC<{ item: MediaItem }> = ({ item }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveRef = useRef<HTMLDivElement | null>(null);
  const [srcUrl, setSrcUrl] = useState<string | null>(item.isLocal ? null : item.source);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[]>(() => Array(WAVEFORM_BAR_COUNT).fill(0.12));

  useEffect(() => {
    let cancelled = false;
    if (!item.isLocal) {
      setSrcUrl(item.source);
      return;
    }
    const loadLocal = async () => {
      try {
        const dataUrl = await loadLocalMediaDataUrl(item.source, 'audio');
        if (!cancelled) {
          if (dataUrl) {
            setSrcUrl(dataUrl);
            setLoadError(null);
          } else {
            setLoadError('Audio file could not be loaded from disk.');
          }
        }
      } catch {
        if (!cancelled) setLoadError('Audio file could not be loaded.');
      }
    };
    loadLocal();
    return () => {
      cancelled = true;
    };
  }, [item.source, item.isLocal]);

  // Decode real audio amplitude waveform peaks using Web Audio API
  useEffect(() => {
    if (!srcUrl) return;
    let cancelled = false;
    let audioCtx: AudioContext | null = null;

    const decodePeaks = async () => {
      try {
        const response = await fetch(srcUrl);
        const arrayBuffer = await response.arrayBuffer();
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        const channelData = audioBuffer.getChannelData(0);
        const blockSize = Math.max(1, Math.floor(channelData.length / WAVEFORM_BAR_COUNT));
        const rawPeaks: number[] = [];
        let maxPeak = 0;

        for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
          const start = i * blockSize;
          const end = Math.min(channelData.length, start + blockSize);
          let peak = 0;
          for (let j = start; j < end; j++) {
            const abs = Math.abs(channelData[j]);
            if (abs > peak) peak = abs;
          }
          rawPeaks.push(peak);
          if (peak > maxPeak) maxPeak = peak;
        }

        const norm = maxPeak > 0.001 ? maxPeak : 1;
        const normalized = rawPeaks.map((p) => {
          const v = p / norm;
          // Keep quiet regions as crisp dots (~0.1), loud peaks full height (1.0)
          return v < 0.06 ? 0.1 : Math.min(1, Math.max(0.14, Math.pow(v, 0.78)));
        });

        if (!cancelled) setPeaks(normalized);
      } catch {
        // Fallback deterministic subtle waveform if remote CORS blocks decoding
        if (!cancelled) {
          setPeaks(
            Array.from({ length: WAVEFORM_BAR_COUNT }, (_, i) => {
              const dist = Math.abs(i - WAVEFORM_BAR_COUNT * 0.35) / (WAVEFORM_BAR_COUNT * 0.35);
              return dist > 0.9 ? 0.1 : Math.max(0.12, (1 - dist) * (0.65 + 0.35 * Math.sin(i * 1.7)));
            })
          );
        }
      } finally {
        try {
          await audioCtx?.close();
        } catch {}
      }
    };

    decodePeaks();
    return () => {
      cancelled = true;
      try {
        audioCtx?.close();
      } catch {}
    };
  }, [srcUrl]);

  const togglePlay = async () => {
    const el = audioRef.current;
    if (!el || !srcUrl) return;
    if (isPlaying) {
      el.pause();
    } else {
      try {
        await el.play();
      } catch {
        setLoadError('Playback failed for this audio format.');
      }
    }
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    const rect = waveRef.current?.getBoundingClientRect();
    if (!el || !rect || !duration) return;
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * duration;
    setCurrentTime(ratio * duration);
  };

  const handleDownload = () => {
    if (!srcUrl) return;
    const a = document.createElement('a');
    a.href = srcUrl;
    a.download = item.fileName;
    a.click();
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="flex flex-col gap-1.5 max-w-lg w-full">
      {srcUrl && (
        <audio
          ref={audioRef}
          src={srcUrl}
          preload="metadata"
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          onError={() => setLoadError('Unable to decode audio file.')}
        />
      )}

      <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#13141a] px-4 py-3 flex items-center gap-4">
        {/* Solid Circular Play / Pause Button */}
        <button
          type="button"
          disabled={!srcUrl || !!loadError}
          onClick={togglePlay}
          className="w-10 h-10 rounded-full bg-gray-950 dark:bg-white text-white dark:text-gray-950 flex items-center justify-center shrink-0 hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-40"
          title={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-current" />
          ) : (
            <Play className="w-4 h-4 fill-current ml-0.5" />
          )}
        </button>

        {/* Real Decoded Vertical Bar Waveform (Clickable to Seek) */}
        <div
          ref={waveRef}
          onClick={handleWaveformClick}
          role="slider"
          aria-label="Audio waveform progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          className="flex-1 h-9 flex items-center justify-between gap-[3px] cursor-pointer select-none min-w-0"
          title={`${item.fileName}${duration ? ` · ${formatTime(currentTime)} / ${formatTime(duration)}` : ''}`}
        >
          {peaks.map((amp, idx) => {
            const barPos = (idx + 0.5) / peaks.length;
            const isPlayed = progressRatio > 0 && barPos <= progressRatio;
            const heightPx = Math.max(3, Math.round(amp * 32));
            return (
              <span
                key={idx}
                className={`w-[3px] rounded-full transition-colors duration-75 ${
                  progressRatio === 0 || isPlayed
                    ? 'bg-gray-950 dark:bg-white'
                    : 'bg-gray-300 dark:bg-white/25'
                }`}
                style={{ height: `${heightPx}px` }}
              />
            );
          })}
        </div>

        {/* Hairline Divider + Download Button */}
        <div className="h-5 w-px bg-gray-200 dark:bg-white/10 shrink-0" />

        <button
          type="button"
          disabled={!srcUrl}
          onClick={handleDownload}
          className="p-1.5 rounded-lg text-gray-700 hover:text-gray-950 dark:text-zinc-300 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
          title={`Download ${item.fileName}`}
        >
          <Download className="w-4 h-4" />
        </button>
      </div>

      {loadError && (
        <span className="text-[11px] text-red-500 dark:text-red-400 px-1">{loadError}</span>
      )}
    </div>
  );
};

/* ============================================================================
   INLINE VIDEO PLAYER (Zero Shadow, Light & Dark Mode)
   ============================================================================ */
const InlineVideoPlayer: React.FC<{ item: MediaItem }> = ({ item }) => {
  const [srcUrl, setSrcUrl] = useState<string | null>(item.isLocal ? null : item.source);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!item.isLocal) {
      setSrcUrl(item.source);
      return;
    }
    (async () => {
      try {
        const dataUrl = await loadLocalMediaDataUrl(item.source, 'video');
        if (!cancelled) {
          if (dataUrl) setSrcUrl(dataUrl);
          else setLoadError('Video file could not be loaded (or exceeds 50 MB).');
        }
      } catch {
        if (!cancelled) setLoadError('Failed to load local video.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [item.source, item.isLocal]);

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50/90 dark:bg-[#13141a] overflow-hidden max-w-xl">
      <div className="px-3.5 py-2 border-b border-gray-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="w-3.5 h-3.5 text-gray-500 dark:text-zinc-400 shrink-0" />
          <span className="text-xs font-medium text-gray-800 dark:text-zinc-200 truncate">
            {item.fileName}
          </span>
        </div>
        {item.isLocal ? (
          <button
            type="button"
            onClick={() => (window as any).jarvisAPI?.revealInFolder?.(item.source)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-3 h-3" />
            <span>Folder</span>
          </button>
        ) : (
          <a
            href={item.source}
            download={item.fileName}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
          >
            <Download className="w-3 h-3" />
            <span>Download</span>
          </a>
        )}
      </div>

      {loadError ? (
        <div className="p-4 text-xs text-red-500 dark:text-red-400">{loadError}</div>
      ) : srcUrl ? (
        <video
          src={srcUrl}
          controls
          playsInline
          className="w-full max-h-[380px] bg-black block"
        />
      ) : (
        <div className="p-6 text-xs text-gray-500 dark:text-zinc-400 text-center">
          Loading video...
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   INLINE LOCAL IMAGE PREVIEW CARD
   ============================================================================ */
const InlineImageCard: React.FC<{
  item: MediaItem;
  onOpenImage?: (src: string, alt?: string, originRect?: DOMRect) => void;
}> = ({ item, onOpenImage }) => {
  const [srcUrl, setSrcUrl] = useState<string | null>(item.isLocal ? null : item.source);

  useEffect(() => {
    let cancelled = false;
    if (!item.isLocal) {
      setSrcUrl(item.source);
      return;
    }
    (async () => {
      try {
        const dataUrl = await loadLocalMediaDataUrl(item.source, 'image');
        if (!cancelled && dataUrl) setSrcUrl(dataUrl);
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [item.source, item.isLocal]);

  if (!srcUrl) return null;

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50/90 dark:bg-[#13141a] overflow-hidden max-w-md">
      <div className="px-3.5 py-2 border-b border-gray-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ImageIcon className="w-3.5 h-3.5 text-gray-500 dark:text-zinc-400 shrink-0" />
          <span className="text-xs font-medium text-gray-800 dark:text-zinc-200 truncate">
            {item.fileName}
          </span>
        </div>
        {item.isLocal && (
          <button
            type="button"
            onClick={() => (window as any).jarvisAPI?.revealInFolder?.(item.source)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FolderOpen className="w-3 h-3" />
            <span>Folder</span>
          </button>
        )}
      </div>
      <img
        src={srcUrl}
        alt={item.fileName}
        onClick={(e) => onOpenImage?.(srcUrl, item.fileName, e.currentTarget.getBoundingClientRect())}
        className="w-full max-h-[340px] object-contain bg-black/5 dark:bg-black/30 cursor-zoom-in block"
      />
    </div>
  );
};

/* ============================================================================
   INTERACTIVE DATA TABLE CARD (Database / Plugin JSON Results)
   ============================================================================ */
const InlineDataTable: React.FC<{ dataset: TableDataset }> = ({ dataset }) => {
  const [query, setQuery] = useState('');
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredRows = useMemo(() => {
    let rows = dataset.rows;
    if (query.trim()) {
      const q = query.toLowerCase();
      rows = rows.filter((row) =>
        dataset.columns.some((col) => formatCellValue(row[col]).toLowerCase().includes(q))
      );
    }
    if (sortCol) {
      rows = [...rows].sort((a, b) => {
        const av = formatCellValue(a[sortCol]);
        const bv = formatCellValue(b[sortCol]);
        const an = Number(av);
        const bn = Number(bv);
        if (!Number.isNaN(an) && !Number.isNaN(bn) && av !== '' && bv !== '') {
          return sortAsc ? an - bn : bn - an;
        }
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    return rows;
  }, [dataset.rows, dataset.columns, query, sortCol, sortAsc]);

  const visibleRows = showAll ? filteredRows : filteredRows.slice(0, 10);

  const handleSort = (col: string) => {
    if (sortCol === col) setSortAsc(!sortAsc);
    else {
      setSortCol(col);
      setSortAsc(true);
    }
  };

  const handleCopyCsv = async () => {
    const escapeCsv = (s: string) => `"${s.replace(/"/g, '""')}"`;
    const header = dataset.columns.map(escapeCsv).join(',');
    const body = filteredRows
      .map((r) => dataset.columns.map((c) => escapeCsv(formatCellValue(r[c]))).join(','))
      .join('\n');
    try {
      await navigator.clipboard.writeText(`${header}\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#111217] overflow-hidden w-full">
      {/* Header Bar */}
      <div className="px-3.5 py-2.5 border-b border-gray-200/80 dark:border-white/[0.08] bg-gray-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <TableIcon className="w-3.5 h-3.5 text-gray-500 dark:text-zinc-400 shrink-0" />
          <span className="text-xs font-semibold text-gray-900 dark:text-zinc-100 capitalize truncate">
            {dataset.title}
          </span>
          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-gray-200/70 dark:bg-white/10 text-gray-600 dark:text-zinc-300 shrink-0">
            {filteredRows.length} {filteredRows.length === 1 ? 'row' : 'rows'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {dataset.rows.length > 5 && (
            <div className="relative">
              <Search className="w-3 h-3 text-gray-400 dark:text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter..."
                className="pl-7 pr-2.5 py-1 w-36 rounded-lg bg-white dark:bg-[#181920] border border-gray-200 dark:border-white/10 text-[11px] text-gray-800 dark:text-zinc-200 placeholder:text-gray-400 dark:placeholder:text-zinc-500 outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleCopyCsv}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-gray-600 hover:text-gray-900 dark:text-zinc-400 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'CSV'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Table */}
      <div className="overflow-x-auto max-h-[340px] overflow-y-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="sticky top-0 bg-gray-50 dark:bg-[#16171e] border-b border-gray-200/80 dark:border-white/[0.08] z-10">
            <tr>
              {dataset.columns.map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="px-3.5 py-2 font-semibold text-gray-600 dark:text-zinc-300 whitespace-nowrap cursor-pointer hover:text-gray-950 dark:hover:text-white select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    <span>{col.replace(/_/g, ' ')}</span>
                    <ArrowUpDown className="w-3 h-3 opacity-40" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-white/[0.05]">
            {visibleRows.map((row, idx) => (
              <tr
                key={idx}
                className="hover:bg-gray-50/80 dark:hover:bg-white/[0.03] transition-colors"
              >
                {dataset.columns.map((col) => {
                  const text = formatCellValue(row[col]);
                  return (
                    <td
                      key={col}
                      title={text.length > 48 ? text : undefined}
                      className="px-3.5 py-2 text-gray-800 dark:text-zinc-200 max-w-[240px] truncate"
                    >
                      {text}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredRows.length > 10 && (
        <div className="px-3.5 py-2 border-t border-gray-200/80 dark:border-white/[0.07] bg-gray-50/50 dark:bg-white/[0.02] flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="text-[11px] font-medium text-gray-600 hover:text-gray-950 dark:text-zinc-400 dark:hover:text-white cursor-pointer"
          >
            {showAll ? 'Show fewer rows' : `Show all ${filteredRows.length} rows`}
          </button>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   CLEAN MINIMAL WHATSAPP LIST (Zero Slop, Zero Colored Avatars, Light & Dark)
   ============================================================================ */
const InlineWhatsAppChatsCard: React.FC<{ chats: WhatsAppChatItem[] }> = ({ chats }) => {
  const openLink = (url: string) => {
    if ((window as any).jarvisAPI?.openUrl) {
      (window as any).jarvisAPI.openUrl(url);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="w-full max-w-xl select-text">
      <div className="text-xs font-medium text-gray-500 dark:text-zinc-400 mb-2">
        Recent WhatsApp chats
      </div>

      <div className="divide-y divide-gray-200/70 dark:divide-white/[0.07] border-y border-gray-200/70 dark:border-white/[0.07]">
        {chats.map((chat, idx) => {
          const isUrl = /^https?:\/\/\S+$/i.test(chat.message);

          return (
            <div key={`${chat.name}-${idx}`} className="py-2.5 flex flex-col gap-0.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[13.5px] font-medium text-gray-900 dark:text-zinc-100 truncate">
                  {chat.name}
                  {chat.unreadCount > 0 && (
                    <span className="ml-2 text-[11px] font-normal text-gray-500 dark:text-zinc-400">
                      ({chat.unreadCount} unread)
                    </span>
                  )}
                </span>
                {chat.timestamp && (
                  <span className="text-[11.5px] text-gray-400 dark:text-zinc-500 shrink-0 tabular-nums">
                    {chat.timestamp}
                  </span>
                )}
              </div>

              <div className="text-[13px] text-gray-600 dark:text-zinc-400 leading-snug break-words">
                {chat.fromMe && (
                  <span className="text-gray-400 dark:text-zinc-500 mr-1">You:</span>
                )}
                {isUrl ? (
                  <button
                    type="button"
                    onClick={() => openLink(chat.message)}
                    className="text-gray-700 dark:text-zinc-300 underline underline-offset-2 hover:text-gray-950 dark:hover:text-white text-left break-all cursor-pointer"
                  >
                    {chat.message}
                  </button>
                ) : (
                  <span>{chat.message || 'No text preview'}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============================================================================
   MAIN COMPONENT: AUTO-RENDERS AUDIO, VIDEO, IMAGES, WHATSAPP & DATA TABLES
   ============================================================================ */
export const RichResultBlocks: React.FC<RichResultBlocksProps> = ({
  content,
  actionsExecuted,
  onOpenImage,
}) => {
  const { mediaItems, tables, whatsappChats } = useMemo(() => {
    const seen = new Set<string>();
    const items: MediaItem[] = [];

    extractMediaFromText(content || '', seen, items, true);

    if (Array.isArray(actionsExecuted)) {
      for (const step of actionsExecuted) {
        const resText =
          typeof step?.result === 'string'
            ? step.result
            : step?.result?.message || '';
        if (resText) {
          extractMediaFromText(resText, seen, items, true);
        }
      }
    }

    const extractedTables = extractTables(content || '', actionsExecuted);
    const parsedWa = parseWhatsAppChatsFromContent(content || '');
    return { mediaItems: items.slice(0, 6), tables: extractedTables, whatsappChats: parsedWa };
  }, [content, actionsExecuted]);

  if (mediaItems.length === 0 && tables.length === 0 && !whatsappChats) return null;

  return (
    <div className="mt-2.5 flex flex-col gap-3 select-none">
      {whatsappChats && <InlineWhatsAppChatsCard chats={whatsappChats} />}

      {mediaItems.map((item) => {
        if (item.kind === 'audio') {
          return <InlineAudioPlayer key={item.source} item={item} />;
        }
        if (item.kind === 'video') {
          return <InlineVideoPlayer key={item.source} item={item} />;
        }
        return <InlineImageCard key={item.source} item={item} onOpenImage={onOpenImage} />;
      })}

      {tables.map((ds, idx) => (
        <InlineDataTable key={`${ds.title}-${idx}`} dataset={ds} />
      ))}
    </div>
  );
};

export default RichResultBlocks;
