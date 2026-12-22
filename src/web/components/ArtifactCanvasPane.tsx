import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Code2,
  Eye,
  Copy,
  Check,
  Download,
  RotateCw,
  Maximize2,
  Minimize2,
  Monitor,
  Tablet,
  Smartphone,
  ZoomIn,
  ZoomOut,
  Globe,
  FileCode,
  Shapes,
  FileText,
  Terminal,
  Lock,
  Sun,
  Moon,
  FileDiff,
  ChevronDown,
  ChevronUp,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { marked } from 'marked';
import { highlightCode } from '../utils/syntaxHighlight';

export interface ChangedFileEntry {
  path: string;
  relativePath: string;
  name: string;
  dirPath: string;
  language: string;
  addedLines: number;
  removedLines: number;
  status: 'created' | 'edited' | 'deleted';
  diff: string;
  content?: string;
}

export interface Artifact {
  id: string;
  title: string;
  language: string;
  content: string;
  type?: 'code' | 'html' | 'svg' | 'markdown' | 'react' | 'diff';
  diff?: string;
  filePath?: string;
  dirPath?: string;
  addedLines?: number;
  removedLines?: number;
  status?: 'created' | 'edited' | 'deleted';
  changedFiles?: ChangedFileEntry[];
}

interface ParsedDiffRow {
  kind: 'hunk' | 'add' | 'del' | 'ctx';
  oldLine?: number;
  newLine?: number;
  text: string;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Computes clean unified diff hunks (3-line context) from oldLines and newLines using LCS.
 */
const buildLcsDiffRows = (oldLines: string[], newLines: string[], contextLines = 3): ParsedDiffRow[] => {
  let prefix = 0;
  const minLen = Math.min(oldLines.length, newLines.length);
  while (prefix < minLen && oldLines[prefix] === newLines[prefix]) prefix++;

  let suffix = 0;
  while (
    suffix < minLen - prefix &&
    oldLines[oldLines.length - 1 - suffix] === newLines[newLines.length - 1 - suffix]
  ) {
    suffix++;
  }

  const midOld = oldLines.slice(prefix, oldLines.length - suffix);
  const midNew = newLines.slice(prefix, newLines.length - suffix);

  type Op = { type: 'ctx' | 'add' | 'del'; oldLine?: number; newLine?: number; text: string };
  const ops: Op[] = [];
  for (let k = 0; k < prefix; k++) {
    ops.push({ type: 'ctx', oldLine: k + 1, newLine: k + 1, text: oldLines[k] });
  }

  const m = midOld.length;
  const n = midNew.length;
  if (m * n <= 350000) {
    const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] =
          midOld[i] === midNew[j]
            ? dp[i + 1][j + 1] + 1
            : dp[i + 1][j] >= dp[i][j + 1]
            ? dp[i + 1][j]
            : dp[i][j + 1];
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (midOld[i] === midNew[j]) {
        ops.push({ type: 'ctx', oldLine: prefix + i + 1, newLine: prefix + j + 1, text: midOld[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', oldLine: prefix + i + 1, text: midOld[i] });
        i++;
      } else {
        ops.push({ type: 'add', newLine: prefix + j + 1, text: midNew[j] });
        j++;
      }
    }
    while (i < m) {
      ops.push({ type: 'del', oldLine: prefix + i + 1, text: midOld[i] });
      i++;
    }
    while (j < n) {
      ops.push({ type: 'add', newLine: prefix + j + 1, text: midNew[j] });
      j++;
    }
  } else {
    for (let i = 0; i < m; i++) ops.push({ type: 'del', oldLine: prefix + i + 1, text: midOld[i] });
    for (let j = 0; j < n; j++) ops.push({ type: 'add', newLine: prefix + j + 1, text: midNew[j] });
  }

  for (let k = 0; k < suffix; k++) {
    ops.push({
      type: 'ctx',
      oldLine: oldLines.length - suffix + k + 1,
      newLine: newLines.length - suffix + k + 1,
      text: oldLines[oldLines.length - suffix + k],
    });
  }

  const changeIndices: number[] = [];
  for (let idx = 0; idx < ops.length; idx++) {
    if (ops[idx].type !== 'ctx') changeIndices.push(idx);
  }
  if (changeIndices.length === 0) return [];

  const hunks: [number, number][] = [];
  let hStart = Math.max(0, changeIndices[0] - contextLines);
  let hEnd = Math.min(ops.length - 1, changeIndices[0] + contextLines);
  for (let c = 1; c < changeIndices.length; c++) {
    const nextStart = Math.max(0, changeIndices[c] - contextLines);
    const nextEnd = Math.min(ops.length - 1, changeIndices[c] + contextLines);
    if (nextStart <= hEnd + 1) {
      hEnd = Math.max(hEnd, nextEnd);
    } else {
      hunks.push([hStart, hEnd]);
      hStart = nextStart;
      hEnd = nextEnd;
    }
  }
  hunks.push([hStart, hEnd]);

  const rows: ParsedDiffRow[] = [];
  for (const [start, end] of hunks) {
    const slice = ops.slice(start, end + 1);
    const firstOld = slice.find((o) => o.oldLine !== undefined)?.oldLine ?? 1;
    const firstNew = slice.find((o) => o.newLine !== undefined)?.newLine ?? 1;
    const oldCount = slice.filter((o) => o.type !== 'add').length;
    const newCount = slice.filter((o) => o.type !== 'del').length;
    rows.push({ kind: 'hunk', text: `@@ -${firstOld},${oldCount} +${firstNew},${newCount} @@` });
    for (const op of slice) {
      rows.push({ kind: op.type, oldLine: op.oldLine, newLine: op.newLine, text: op.text });
    }
  }
  return rows;
};

/**
 * Highlights only the changed word/token spans inside a paired del/add line.
 */
const highlightWordChanges = (
  lineText: string,
  otherText: string,
  mode: 'add' | 'del',
  language: string
): string => {
  const tokenize = (s: string) => s.match(/\s+|[A-Za-z0-9_]+|[^\sA-Za-z0-9_]+/g) || [];
  const a = tokenize(lineText);
  const b = tokenize(otherText);
  if (a.length === 0 || a.length * b.length > 25000) {
    return highlightCode(lineText, language);
  }

  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const changed = new Array<boolean>(m).fill(true);
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      changed[i] = false;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }

  // If almost the entire line changed, keep clean syntax highlighting without noisy word boxes
  const changedCount = changed.filter(Boolean).length;
  if (changedCount === 0 || changedCount / m > 0.78) {
    return highlightCode(lineText, language);
  }

  const markClass =
    mode === 'add'
      ? 'rounded-[3px] bg-emerald-500/30 dark:bg-emerald-400/28 px-[1px]'
      : 'rounded-[3px] bg-rose-500/30 dark:bg-rose-400/30 px-[1px]';

  let html = '';
  let idx = 0;
  while (idx < m) {
    const isChanged = changed[idx];
    let chunk = '';
    while (idx < m && changed[idx] === isChanged) {
      chunk += a[idx];
      idx++;
    }
    const rendered = highlightCode(chunk, language) || escapeHtml(chunk);
    html += isChanged && chunk.trim() ? `<mark class="${markClass} text-inherit">${rendered}</mark>` : rendered;
  }
  return html;
};

const parseUnifiedDiff = (rawDiff: string, fallbackContent?: string, status?: 'created' | 'edited' | 'deleted'): ParsedDiffRow[] => {
  const source = (rawDiff || '').trim();
  if (!source) {
    if (fallbackContent) {
      const lines = fallbackContent.split(/\r?\n/);
      const kind: 'add' | 'del' | 'ctx' = status === 'created' ? 'add' : status === 'deleted' ? 'del' : 'ctx';
      return lines.map((line, i) => ({
        kind,
        oldLine: kind === 'add' ? undefined : i + 1,
        newLine: kind === 'del' ? undefined : i + 1,
        text: line,
      }));
    }
    return [];
  }

  const lines = source.split(/\r?\n/);
  const hasHunkHeaders = lines.some((l) => l.startsWith('@@'));

  // Retroactively re-diff legacy naive diffs (no @@ hunk headers) using real LCS so only actual edited lines show!
  if (!hasHunkHeaders) {
    const oldLines: string[] = [];
    const newLines: string[] = [];
    for (const line of lines) {
      if (line.startsWith('--- ') || line.startsWith('+++ ') || line.startsWith('diff --git') || line.startsWith('index ')) {
        continue;
      }
      if (line.startsWith('- ')) oldLines.push(line.slice(2));
      else if (line.startsWith('-')) oldLines.push(line.slice(1));
      else if (line.startsWith('+ ')) newLines.push(line.slice(2));
      else if (line.startsWith('+')) newLines.push(line.slice(1));
      else {
        const clean = line.startsWith(' ') ? line.slice(1) : line;
        oldLines.push(clean);
        newLines.push(clean);
      }
    }
    if (oldLines.length > 0 && newLines.length > 0) {
      return buildLcsDiffRows(oldLines, newLines, 3);
    }
  }

  const rows: ParsedDiffRow[] = [];
  let oldNum = 1;
  let newNum = 1;

  for (const line of lines) {
    if (line.startsWith('--- ') || line.startsWith('+++ ') || line.startsWith('diff --git') || line.startsWith('index ')) {
      continue;
    }
    if (line.startsWith('@@')) {
      const m = line.match(/@@\s*-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s*@@(.*)/);
      if (m) {
        oldNum = parseInt(m[1], 10) || 1;
        newNum = parseInt(m[2], 10) || 1;
      }
      rows.push({ kind: 'hunk', text: line });
      continue;
    }
    if (line.startsWith('+')) {
      rows.push({ kind: 'add', newLine: newNum++, text: line.slice(1) });
    } else if (line.startsWith('-')) {
      rows.push({ kind: 'del', oldLine: oldNum++, text: line.slice(1) });
    } else {
      const stripped = line.startsWith(' ') ? line.slice(1) : line;
      rows.push({ kind: 'ctx', oldLine: oldNum++, newLine: newNum++, text: stripped });
    }
  }
  return rows;
};

interface ArtifactCanvasPaneProps {
  artifact: Artifact | null;
  onClose: () => void;
  isDark?: boolean;
  width?: number;
  onWidthChange?: (width: number) => void;
  isResizing?: boolean;
  onResizingChange?: (resizing: boolean) => void;
}

const MIN_CANVAS_WIDTH = 380;
const DEFAULT_CANVAS_WIDTH = typeof window !== 'undefined' ? Math.min(960, Math.max(520, Math.round(window.innerWidth * 0.48))) : 640;

export const detectArtifactType = (
  language: string,
  content: string
): 'code' | 'html' | 'svg' | 'markdown' | 'react' => {
  const lang = (language || '').toLowerCase().trim();
  const trimmed = content.trim();

  if (lang === 'html' || trimmed.startsWith('<!DOCTYPE') || (trimmed.startsWith('<html') && trimmed.includes('</html>'))) {
    return 'html';
  }
  if (lang === 'svg' || (trimmed.startsWith('<svg') && trimmed.includes('</svg>'))) {
    return 'svg';
  }
  if (lang === 'markdown' || lang === 'md') {
    return 'markdown';
  }
  if (['tsx', 'jsx', 'react'].includes(lang)) {
    return 'react';
  }
  if (trimmed.startsWith('<') && trimmed.endsWith('>') && (trimmed.includes('class=') || trimmed.includes('className='))) {
    return 'html';
  }
  return 'code';
};

export const ArtifactCanvasPane: React.FC<ArtifactCanvasPaneProps> = ({
  artifact,
  onClose,
  isDark = true,
  width: externalWidth,
  onWidthChange,
  isResizing: externalIsResizing,
  onResizingChange,
}) => {
  if (!artifact) return null;

  const [internalWidth, setInternalWidth] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('grokki_canvas_width');
      if (saved) {
        const parsed = parseInt(saved, 10);
        if (parsed >= MIN_CANVAS_WIDTH && parsed <= (typeof window !== 'undefined' ? window.innerWidth - 100 : 2000)) {
          return parsed;
        }
      }
    } catch (_) {}
    return DEFAULT_CANVAS_WIDTH;
  });
  const [internalIsResizing, setInternalIsResizing] = useState(false);

  const canvasWidth = externalWidth !== undefined ? externalWidth : internalWidth;
  const setCanvasWidth = (w: number) => {
    setInternalWidth(w);
    onWidthChange?.(w);
  };

  const isResizing = externalIsResizing !== undefined ? externalIsResizing : internalIsResizing;
  const setIsResizing = (r: boolean) => {
    setInternalIsResizing(r);
    onResizingChange?.(r);
  };

  const handleResizeStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);

    let rafId: number | null = null;
    let latestClientX = e.clientX;

    const onMouseMove = (moveEvent: MouseEvent) => {
      latestClientX = moveEvent.clientX;
      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          rafId = null;
          const newWidth = window.innerWidth - latestClientX;
          const maxAllowedWidth = Math.max(MIN_CANVAS_WIDTH, window.innerWidth - 120);
          const clamped = Math.min(maxAllowedWidth, Math.max(MIN_CANVAS_WIDTH, newWidth));
          setCanvasWidth(clamped);
        });
      }
    };

    const onMouseUp = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      setIsResizing(false);
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';

      try {
        const finalWidth = window.innerWidth - latestClientX;
        const maxAllowedWidth = Math.max(MIN_CANVAS_WIDTH, window.innerWidth - 120);
        const clamped = Math.min(maxAllowedWidth, Math.max(MIN_CANVAS_WIDTH, finalWidth));
        localStorage.setItem('grokki_canvas_width', String(clamped));
      } catch (_) {}
    };

    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleResetWidth = () => {
    const defaultW = Math.min(960, Math.max(520, Math.round(window.innerWidth * 0.48)));
    setCanvasWidth(defaultW);
    try {
      localStorage.setItem('grokki_canvas_width', String(defaultW));
    } catch (_) {}
  };

  const [selectedDiffIdx, setSelectedDiffIdx] = useState(0);
  const [diffMenuOpen, setDiffMenuOpen] = useState(false);

  // Sync selected diff file index when artifact changes
  useEffect(() => {
    setDiffMenuOpen(false);
    if (artifact.changedFiles && artifact.changedFiles.length > 0) {
      const matchIdx = artifact.changedFiles.findIndex(
        (f) => f.path === artifact.filePath || f.relativePath === artifact.filePath || f.name === artifact.title
      );
      setSelectedDiffIdx(matchIdx >= 0 ? matchIdx : 0);
    } else {
      setSelectedDiffIdx(0);
    }
  }, [artifact.id, artifact.filePath, artifact.title, artifact.changedFiles]);

  const activeChangedFile =
    artifact.type === 'diff' && artifact.changedFiles && artifact.changedFiles.length > 0
      ? artifact.changedFiles[selectedDiffIdx] || artifact.changedFiles[0]
      : null;

  const displayTitle = activeChangedFile?.name || artifact.title || 'Canvas';
  const displayDirPath = activeChangedFile?.dirPath ?? artifact.dirPath;
  const displayLanguage = activeChangedFile?.language || artifact.language;
  const displayDiff = activeChangedFile?.diff ?? artifact.diff ?? '';
  const displayContent = activeChangedFile?.content ?? artifact.content;
  const displayAdded = activeChangedFile?.addedLines ?? artifact.addedLines ?? 0;
  const displayRemoved = activeChangedFile?.removedLines ?? artifact.removedLines ?? 0;
  const displayStatus = activeChangedFile?.status ?? artifact.status;

  const artifactType = useMemo(
    () => artifact.type || detectArtifactType(displayLanguage, displayContent),
    [artifact.type, displayLanguage, displayContent]
  );

  const isDiffMode = artifactType === 'diff';
  const parsedDiffRows = useMemo(
    () => (isDiffMode ? parseUnifiedDiff(displayDiff, displayContent, displayStatus) : []),
    [isDiffMode, displayDiff, displayContent, displayStatus]
  );

  const canPreview = ['html', 'svg', 'markdown', 'react'].includes(artifactType);
  const [activeTab, setActiveTab] = useState<'preview' | 'code' | 'diff'>(
    isDiffMode ? 'diff' : canPreview ? 'preview' : 'code'
  );
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>(isDark ? 'dark' : 'light');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [svgZoom, setSvgZoom] = useState(1);
  const [wrapCode, setWrapCode] = useState(false);

  // Inline Find-in-Code / Diff state
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [findCaseSensitive, setFindCaseSensitive] = useState(false);
  const [findWholeWord, setFindWholeWord] = useState(false);
  const [findRegex, setFindRegex] = useState(false);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const matchRowRefs = useRef<Record<number, HTMLDivElement | null>>({});

  // Build safe RegExp for search matching
  const findPattern = useMemo(() => {
    const q = findQuery;
    if (!q) return null;
    try {
      let src = findRegex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (findWholeWord) src = `\\b(?:${src})\\b`;
      return new RegExp(src, findCaseSensitive ? 'g' : 'gi');
    } catch {
      return null;
    }
  }, [findQuery, findCaseSensitive, findWholeWord, findRegex]);

  // Compute matching row indices for active view (diff or code)
  const matchingRowIndices = useMemo(() => {
    if (!findPattern) return [];
    const indices: number[] = [];
    if (activeTab === 'diff') {
      parsedDiffRows.forEach((row, idx) => {
        if (row.kind === 'hunk') return;
        findPattern.lastIndex = 0;
        if (findPattern.test(row.text)) indices.push(idx);
      });
    } else if (activeTab === 'code') {
      const lines = (displayContent || '').split('\n');
      lines.forEach((line, idx) => {
        findPattern.lastIndex = 0;
        if (findPattern.test(line)) indices.push(idx);
      });
    }
    return indices;
  }, [findPattern, activeTab, parsedDiffRows, displayContent]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [findQuery, findCaseSensitive, findWholeWord, findRegex, activeTab, selectedDiffIdx, artifact.id]);

  // Auto-scroll to focused match row
  useEffect(() => {
    if (!isFindOpen || matchingRowIndices.length === 0) return;
    const clampedIdx = ((activeMatchIdx % matchingRowIndices.length) + matchingRowIndices.length) % matchingRowIndices.length;
    const rowIdx = matchingRowIndices[clampedIdx];
    const el = matchRowRefs.current[rowIdx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [isFindOpen, activeMatchIdx, matchingRowIndices]);

  // Focus input when Find bar opens
  useEffect(() => {
    if (isFindOpen) {
      setTimeout(() => {
        findInputRef.current?.focus();
        findInputRef.current?.select();
      }, 20);
    }
  }, [isFindOpen]);

  const stepMatch = (delta: number) => {
    if (matchingRowIndices.length === 0) return;
    setActiveMatchIdx((prev) => (prev + delta + matchingRowIndices.length) % matchingRowIndices.length);
  };

  // Highlight search matches inside plain text (preserves readability over syntax)
  const renderSearchHighlightedText = (text: string, isFocusedRow: boolean) => {
    if (!findPattern || !text) return escapeHtml(text || ' ');
    findPattern.lastIndex = 0;
    let out = '';
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = findPattern.exec(text)) !== null) {
      if (m[0].length === 0) {
        findPattern.lastIndex++;
        continue;
      }
      out += escapeHtml(text.slice(last, m.index));
      out += `<mark class="${
        isFocusedRow
          ? 'bg-amber-400 text-neutral-950 rounded-[2px] px-[1px] font-semibold'
          : 'bg-amber-400/35 dark:bg-amber-400/30 text-inherit rounded-[2px] px-[1px]'
      }">${escapeHtml(m[0])}</mark>`;
      last = m.index + m[0].length;
    }
    out += escapeHtml(text.slice(last));
    return out;
  };

  // Sync active tab, zoom & theme when artifact changes
  useEffect(() => {
    if (artifactType === 'diff') setActiveTab('diff');
    else if (canPreview) setActiveTab('preview');
    else setActiveTab('code');
    setSvgZoom(1);
    setPreviewTheme(isDark ? 'dark' : 'light');
  }, [artifact.id, artifactType, canPreview, isDark]);

  // Handle Copy
  const handleCopy = () => {
    navigator.clipboard.writeText(isDiffMode ? (displayDiff || displayContent) : displayContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Handle Download
  const handleDownload = () => {
    const extMap: Record<string, string> = {
      html: 'html',
      svg: 'svg',
      markdown: 'md',
      md: 'md',
      react: 'tsx',
      tsx: 'tsx',
      jsx: 'jsx',
      javascript: 'js',
      js: 'js',
      typescript: 'ts',
      ts: 'ts',
      python: 'py',
      py: 'py',
      css: 'css',
      json: 'json',
      sql: 'sql',
    };
    const ext = extMap[artifact.language.toLowerCase()] || 'txt';
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(artifact.title || 'artifact').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build clean, high-contrast HTML srcDoc with Tailwind CSS and typography reset
  const srcDoc = useMemo(() => {
    if (artifactType !== 'html' && artifactType !== 'react') return '';

    const content = artifact.content.trim();
    const isDarkCanvas = previewTheme === 'dark';
    const bg = isDarkCanvas ? '#0b0d14' : '#ffffff';
    const fg = isDarkCanvas ? '#f1f5f9' : '#0f172a';
    const cardBg = isDarkCanvas ? '#131622' : '#f8fafc';
    const borderCol = isDarkCanvas ? '#202638' : '#e2e8f0';

    const baseReset = `
      <script src="https://cdn.tailwindcss.com"></script>
      <style id="grokki-canvas-theme">
        :root {
          color-scheme: ${previewTheme};
        }
        body {
          margin: 0;
          padding: 24px;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          background-color: ${bg} !important;
          color: ${fg} !important;
          min-height: 100vh;
          box-sizing: border-box;
          line-height: 1.6;
        }
        h1, h2, h3, h4, h5, h6 {
          color: ${fg} !important;
          font-weight: 700;
          letter-spacing: -0.025em;
          margin-top: 0;
          margin-bottom: 0.65rem;
        }
        h1 { font-size: 1.85rem; }
        h2 { font-size: 1.45rem; }
        h3 { font-size: 1.25rem; }
        p, span, li, td, th {
          color: ${isDarkCanvas ? '#cbd5e1' : '#334155'};
          margin-top: 0;
          margin-bottom: 0.75rem;
        }
        a {
          color: #38bdf8;
          text-decoration: underline;
        }
        button {
          font-family: inherit;
        }
        pre, code {
          font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        }
        .card, [class*="card"] {
          background-color: ${cardBg};
          border: 1px solid ${borderCol};
        }
      </style>
    `;

    if (content.toLowerCase().startsWith('<!doctype') || content.toLowerCase().startsWith('<html')) {
      if (content.includes('<head>')) {
        return content.replace('<head>', `<head>${baseReset}`);
      }
      return `${baseReset}${content}`;
    }

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  ${baseReset}
</head>
<body>
  ${content}
</body>
</html>`;
  }, [artifact.content, artifactType, previewTheme]);

  // Viewport width styling for preview window
  const viewportWidth = {
    desktop: 'w-full',
    tablet: 'w-[768px] max-w-full',
    mobile: 'w-[375px] max-w-full',
  }[viewport];

  // Code lines & highlighted syntax
  const codeLines = useMemo(() => artifact.content.split('\n'), [artifact.content]);
  const highlightedCode = useMemo(
    () => highlightCode(artifact.content, artifact.language),
    [artifact.content, artifact.language]
  );

  // Clean artifact icon
  const renderArtifactIcon = () => {
    switch (artifactType) {
      case 'html':
        return <Globe className="w-4 h-4 text-sky-400" />;
      case 'react':
        return <Code2 className="w-4 h-4 text-cyan-400" />;
      case 'svg':
        return <Shapes className="w-4 h-4 text-amber-400" />;
      case 'markdown':
        return <FileText className="w-4 h-4 text-emerald-400" />;
      default:
        return <Terminal className="w-4 h-4 text-purple-400" />;
    }
  };

  return (
    <motion.aside
      initial={isFullscreen ? { opacity: 0 } : { width: 0, opacity: 0 }}
      animate={isFullscreen ? { width: '100vw', opacity: 1 } : { width: canvasWidth, opacity: 1 }}
      exit={isFullscreen ? { opacity: 0 } : { width: 0, opacity: 0 }}
      transition={
        isResizing || isFullscreen
          ? { duration: 0 }
          : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
      }
      style={
        isFullscreen
          ? { position: 'fixed', inset: 0, width: '100vw', height: '100vh', zIndex: 9999 }
          : undefined
      }
      className={`${
        isFullscreen
          ? 'bg-white dark:bg-[#0d0f17]'
          : 'relative h-full flex-shrink-0 bg-[#f3f4f8] dark:bg-[#0e0f14]'
      } text-gray-900 dark:text-gray-100 flex flex-col overflow-hidden select-none`}
    >
      {/* Left Edge Drag-to-Resize Handle */}
      {!isFullscreen && (
        <div
          onMouseDown={handleResizeStart}
          onDoubleClick={handleResetWidth}
          title="Drag to resize canvas (double-click to reset)"
          className={`absolute top-0 left-0 bottom-0 w-1.5 cursor-col-resize z-50 transition-colors ${
            isResizing ? 'bg-blue-500/60' : 'hover:bg-blue-500/35 bg-transparent'
          }`}
        />
      )}
      {isResizing && <div className="fixed inset-0 z-40 cursor-col-resize" />}

      {/* Top Header Bar */}
      <div className="flex items-center justify-between px-3.5 h-11 border-b border-gray-200/70 dark:border-white/[0.06] shrink-0">
        <div className="flex items-center gap-2 min-w-0 relative">
          <div className="flex items-center justify-center shrink-0">
            {isDiffMode ? <FileDiff className="w-4 h-4 text-sky-500 dark:text-sky-400" /> : renderArtifactIcon()}
          </div>
          {isDiffMode && artifact.changedFiles && artifact.changedFiles.length > 1 ? (
            <button
              type="button"
              onClick={() => setDiffMenuOpen((v) => !v)}
              className="flex items-center gap-1.5 min-w-0 px-1.5 py-1 -ml-1 rounded-md hover:bg-gray-200/60 dark:hover:bg-white/[0.06] bg-transparent border-none cursor-pointer transition-colors"
            >
              <span className="text-[12.5px] font-semibold text-gray-900 dark:text-gray-100 truncate tracking-tight">
                {displayTitle}
              </span>
              {displayDirPath && (
                <span className="text-[11px] text-gray-400 dark:text-gray-500 truncate max-w-[160px] hidden sm:inline">
                  {displayDirPath}
                </span>
              )}
              <ChevronDown className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform ${diffMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          ) : (
            <div className="flex items-baseline gap-2 min-w-0">
              <h2 className="text-[12.5px] font-semibold text-gray-900 dark:text-gray-100 truncate tracking-tight">
                {displayTitle}
              </h2>
              {isDiffMode && displayDirPath ? (
                <span className="text-[11px] text-gray-400 dark:text-gray-500 truncate max-w-[200px] hidden sm:inline">
                  {displayDirPath}
                </span>
              ) : !isDiffMode ? (
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono shrink-0">
                  {codeLines.length}L
                </span>
              ) : null}
            </div>
          )}

          {isDiffMode && (
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold shrink-0 ml-1">
              {displayAdded > 0 && <span className="text-emerald-600 dark:text-emerald-400">+{displayAdded}</span>}
              {displayRemoved > 0 && <span className="text-rose-600 dark:text-rose-400">-{displayRemoved}</span>}
              {displayStatus === 'created' && (
                <span className="text-[10px] font-sans font-medium px-1.5 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-400">
                  New
                </span>
              )}
            </div>
          )}

          {/* Changed files switcher dropdown */}
          {diffMenuOpen && artifact.changedFiles && artifact.changedFiles.length > 1 && (
            <div className="absolute left-0 top-full mt-1.5 z-50 w-72 max-h-64 overflow-y-auto rounded-xl bg-white dark:bg-[#14161f] border border-gray-200 dark:border-white/[0.1] p-1">
              {artifact.changedFiles.map((f, idx) => (
                <button
                  key={f.path}
                  type="button"
                  onClick={() => {
                    setSelectedDiffIdx(idx);
                    setDiffMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left text-[12px] border-none cursor-pointer transition-colors ${
                    idx === selectedDiffIdx
                      ? 'bg-gray-100 dark:bg-white/[0.08] text-gray-900 dark:text-white font-medium'
                      : 'bg-transparent text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{f.name}</div>
                    {f.dirPath && <div className="text-[10.5px] text-gray-400 dark:text-gray-500 truncate">{f.dirPath}</div>}
                  </div>
                  <div className="flex items-center gap-1 font-mono text-[11px] shrink-0">
                    {f.addedLines > 0 && <span className="text-emerald-600 dark:text-emerald-400">+{f.addedLines}</span>}
                    {f.removedLines > 0 && <span className="text-rose-600 dark:text-rose-400">-{f.removedLines}</span>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* View Switcher Tabs (Preview vs Code) */}
        <div className="flex items-center gap-1.5">
          {canPreview && (
            <div className="flex items-center p-0.5 rounded-lg bg-gray-200/60 dark:bg-white/[0.05] border border-gray-200/80 dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setActiveTab('preview')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border-none ${
                  activeTab === 'preview'
                    ? 'bg-white dark:bg-white/12 text-gray-900 dark:text-white'
                    : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Eye className="w-3 h-3" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border-none ${
                  activeTab === 'code'
                    ? 'bg-white dark:bg-white/12 text-gray-900 dark:text-white'
                    : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Code2 className="w-3 h-3" />
                <span>Code</span>
              </button>
            </div>
          )}

          {/* Action Icons */}
          <div className="flex items-center gap-0.5 ml-1 text-gray-500 dark:text-gray-400">
            {(activeTab === 'diff' || activeTab === 'code') && (
              <button
                type="button"
                onClick={() => setIsFindOpen((v) => !v)}
                title="Find in code (Ctrl+F)"
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer border-none ${
                  isFindOpen
                    ? 'bg-gray-200/80 dark:bg-white/[0.12] text-gray-900 dark:text-white'
                    : 'bg-transparent hover:bg-gray-200/70 dark:hover:bg-white/[0.08] hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              title="Copy Code"
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-200/70 dark:hover:bg-white/[0.08] hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer bg-transparent border-none"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              title="Download Artifact"
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-200/70 dark:hover:bg-white/[0.08] hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer bg-transparent border-none"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              title={isFullscreen ? 'Restore Window' : 'Fullscreen'}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-gray-200/70 dark:hover:bg-white/[0.08] hover:text-gray-900 dark:hover:text-white transition-colors cursor-pointer bg-transparent border-none"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              title="Close Canvas"
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-red-50 dark:hover:bg-white/[0.08] hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer bg-transparent border-none"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Find Bar (Diff & Code views) */}
      {isFindOpen && (activeTab === 'diff' || activeTab === 'code') && (
        <div className="px-3 py-2 border-b border-gray-200/70 dark:border-white/[0.07] bg-gray-50/90 dark:bg-[#10121a] flex items-center gap-2 shrink-0 select-none">
          <div className="flex-1 flex items-center gap-1.5 h-8 px-3 rounded-full bg-white dark:bg-[#171923] border border-gray-200 dark:border-white/[0.1] focus-within:border-sky-500/60 transition-colors">
            <input
              ref={findInputRef}
              type="text"
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  stepMatch(e.shiftKey ? -1 : 1);
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  setIsFindOpen(false);
                }
              }}
              placeholder="Find"
              className="flex-1 min-w-0 bg-transparent border-none outline-none text-[12px] text-gray-900 dark:text-gray-100 placeholder:text-gray-400 dark:placeholder:text-zinc-500"
            />

            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setFindCaseSensitive((v) => !v)}
                title="Match Case"
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono cursor-pointer border-none transition-colors ${
                  findCaseSensitive
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold'
                    : 'bg-transparent text-gray-400 dark:text-zinc-500 hover:text-gray-800 dark:hover:text-zinc-200'
                }`}
              >
                Aa
              </button>
              <button
                type="button"
                onClick={() => setFindWholeWord((v) => !v)}
                title="Match Whole Word"
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono cursor-pointer border-none transition-colors underline decoration-1 underline-offset-2 ${
                  findWholeWord
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold'
                    : 'bg-transparent text-gray-400 dark:text-zinc-500 hover:text-gray-800 dark:hover:text-zinc-200'
                }`}
              >
                ab
              </button>
              <button
                type="button"
                onClick={() => setFindRegex((v) => !v)}
                title="Use Regular Expression"
                className={`px-1.5 py-0.5 rounded text-[11px] font-mono cursor-pointer border-none transition-colors ${
                  findRegex
                    ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300 font-semibold'
                    : 'bg-transparent text-gray-400 dark:text-zinc-500 hover:text-gray-800 dark:hover:text-zinc-200'
                }`}
              >
                .*
              </button>
            </div>
          </div>

          <span className="text-[11px] font-mono text-gray-500 dark:text-zinc-400 tabular-nums shrink-0 min-w-[68px] text-center">
            {!findQuery
              ? ''
              : matchingRowIndices.length > 0
              ? `${(activeMatchIdx % matchingRowIndices.length) + 1} of ${matchingRowIndices.length}`
              : 'No Results'}
          </span>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => stepMatch(-1)}
              disabled={matchingRowIndices.length === 0}
              title="Previous Match (Shift+Enter)"
              className="w-6 h-6 rounded-md flex items-center justify-center text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-white/[0.08] disabled:opacity-30 bg-transparent border-none cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => stepMatch(1)}
              disabled={matchingRowIndices.length === 0}
              title="Next Match (Enter)"
              className="w-6 h-6 rounded-md flex items-center justify-center text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-white/[0.08] disabled:opacity-30 bg-transparent border-none cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFindOpen(false);
                setFindQuery('');
              }}
              title="Close Find (Esc)"
              className="w-6 h-6 rounded-md flex items-center justify-center text-gray-500 dark:text-zinc-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/70 dark:hover:bg-white/[0.08] bg-transparent border-none cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 min-h-0 relative overflow-hidden bg-white dark:bg-[#0d0f17] flex flex-col">
        {/* PREVIEW TAB */}
        {activeTab === 'preview' && (
          <div className="flex-1 flex flex-col h-full min-h-0 relative">
            {/* HTML / React Live Sandbox Preview */}
            {(artifactType === 'html' || artifactType === 'react') && (
              <div className="flex-1 flex flex-col h-full min-h-0">
                {/* Minimal Preview Toolbar */}
                <div className="flex items-center justify-between px-3.5 py-1.5 bg-gray-50/60 dark:bg-[#10121a] border-b border-gray-200/70 dark:border-white/[0.06] shrink-0 text-xs">
                  <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500 truncate">
                    {artifact.title || 'Preview'}
                  </span>

                  {/* Viewport and Canvas controls */}
                  <div className="flex items-center gap-1.5">
                    <div className="flex items-center p-0.5 rounded-md bg-gray-200/60 dark:bg-white/[0.05]">
                      <button
                        type="button"
                        onClick={() => setViewport('desktop')}
                        className={`p-1 rounded cursor-pointer transition-colors border-none ${
                          viewport === 'desktop' ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white' : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                        title="Desktop View (100%)"
                      >
                        <Monitor className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewport('tablet')}
                        className={`p-1 rounded cursor-pointer transition-colors border-none ${
                          viewport === 'tablet' ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white' : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                        title="Tablet View (768px)"
                      >
                        <Tablet className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewport('mobile')}
                        className={`p-1 rounded cursor-pointer transition-colors border-none ${
                          viewport === 'mobile' ? 'bg-white dark:bg-white/15 text-gray-900 dark:text-white' : 'bg-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                        }`}
                        title="Mobile View (375px)"
                      >
                        <Smartphone className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setPreviewTheme((t) => (t === 'light' ? 'dark' : 'light'))}
                      className="p-1.5 rounded-md hover:bg-gray-200/70 dark:hover:bg-white/[0.08] text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-colors bg-transparent border-none"
                      title={`Switch to ${previewTheme === 'light' ? 'Dark' : 'Light'} Canvas`}
                    >
                      {previewTheme === 'light' ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3 text-amber-500 dark:text-amber-400" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setPreviewKey((k) => k + 1)}
                      title="Reload Preview"
                      className="p-1.5 rounded-md hover:bg-gray-200/70 dark:hover:bg-white/[0.08] text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white cursor-pointer transition-colors bg-transparent border-none"
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Sandboxed iframe workspace */}
                <div className={`flex-1 w-full h-full flex items-center justify-center overflow-auto ${
                  viewport === 'desktop' ? 'p-0' : 'p-4 bg-gray-100/70 dark:bg-[#090a0f]'
                }`}>
                  <iframe
                    key={previewKey}
                    title={artifact.title}
                    srcDoc={srcDoc}
                    sandbox="allow-scripts allow-modals allow-forms"
                    className={`h-full transition-all duration-200 ${
                      viewport === 'desktop'
                        ? 'border-0 rounded-none'
                        : 'rounded-lg border border-gray-200 dark:border-white/[0.08]'
                    } ${
                      previewTheme === 'light' ? 'bg-white' : 'bg-[#0f1117]'
                    } ${viewportWidth}`}
                  />
                </div>
              </div>
            )}

            {/* SVG Live Vector Preview */}
            {artifactType === 'svg' && (
              <div className="flex-1 flex flex-col h-full min-h-0 relative">
                <div className="absolute top-3 right-3 z-20 flex items-center gap-1 p-1 rounded-lg bg-white/95 dark:bg-[#141721]/90 border border-gray-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setSvgZoom((z) => Math.max(0.25, z - 0.25))}
                    className="p-1 rounded text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white cursor-pointer bg-transparent border-none"
                    title="Zoom Out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[11px] font-mono font-medium px-1 text-gray-700 dark:text-gray-300">
                    {Math.round(svgZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setSvgZoom((z) => Math.min(3, z + 0.25))}
                    className="p-1 rounded text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white cursor-pointer bg-transparent border-none"
                    title="Zoom In"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setSvgZoom(1)}
                    className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/15 cursor-pointer border-none"
                  >
                    Reset
                  </button>
                </div>

                <div className="flex-1 flex items-center justify-center p-6 overflow-auto bg-gray-50/60 dark:bg-[#0a0b10]">
                  <div
                    style={{ transform: `scale(${svgZoom})`, transformOrigin: 'center center' }}
                    className="transition-transform duration-150 max-w-full max-h-full flex items-center justify-center rounded-xl p-6 bg-white dark:bg-[#13151f] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-gray-100"
                    dangerouslySetInnerHTML={{ __html: artifact.content }}
                  />
                </div>
              </div>
            )}

            {/* Markdown Document Preview */}
            {artifactType === 'markdown' && (
              <div className="flex-1 p-6 overflow-y-auto bg-white dark:bg-[#0d0f17]">
                <div
                  className="max-w-3xl mx-auto prose dark:prose-invert prose-sm text-gray-800 dark:text-gray-200"
                  dangerouslySetInnerHTML={{ __html: marked.parse(artifact.content) as string }}
                />
              </div>
            )}
          </div>
        )}

        {/* DIFF TAB (Unified Red/Green Diff Viewer) */}
        {activeTab === 'diff' && (
          <div className="flex-1 flex flex-col h-full min-h-0 font-mono text-xs">
            <div className="flex items-center justify-between px-4 py-1.5 bg-gray-50/80 dark:bg-[#11131b] border-b border-gray-200/80 dark:border-white/[0.06] select-none shrink-0 text-gray-500 dark:text-gray-400">
              <span className="text-[11px] truncate">
                {activeChangedFile?.relativePath || artifact.filePath || displayTitle}
              </span>
              <button
                type="button"
                onClick={() => setWrapCode((w) => !w)}
                className={`text-[11px] px-2 py-0.5 rounded cursor-pointer transition-colors bg-transparent border-none ${
                  wrapCode
                    ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400 font-semibold'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {wrapCode ? 'Wrap: On' : 'Wrap: Off'}
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-white dark:bg-[#090a0f] py-2 select-text">
              {parsedDiffRows.length === 0 ? (
                <div className="p-8 text-center text-xs text-gray-400 dark:text-gray-500 font-sans">
                  No diff lines available for this file.
                </div>
              ) : (
                <div className="min-w-fit">
                  {parsedDiffRows.map((row, idx) => {
                    if (row.kind === 'hunk') {
                      const prevRow = idx > 0 ? parsedDiffRows[idx - 1] : null;
                      const m = row.text.match(/@@\s*-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s*@@/);
                      const nextLineNum = m ? parseInt(m[2], 10) : null;
                      const prevLineNum = prevRow?.newLine ?? prevRow?.oldLine ?? 0;
                      const skipped =
                        nextLineNum && prevLineNum > 0 && nextLineNum > prevLineNum + 1
                          ? nextLineNum - prevLineNum - 1
                          : null;

                      if (idx === 0 && (!nextLineNum || nextLineNum <= 1)) return null;

                      return (
                        <div
                          key={idx}
                          className="relative flex items-center justify-center my-2 px-4 select-none"
                        >
                          <div className="absolute inset-x-0 top-1/2 border-t border-gray-200/70 dark:border-white/[0.06]" />
                          <span className="relative z-10 px-2.5 py-0.5 rounded-md text-[11px] font-sans font-medium bg-gray-100 dark:bg-[#161820] text-gray-500 dark:text-zinc-400 border border-gray-200/80 dark:border-white/[0.08]">
                            {skipped ? `+${skipped} more lines` : `Line ${nextLineNum ?? ''}`}
                          </span>
                        </div>
                      );
                    }
                    const isAdd = row.kind === 'add';
                    const isDel = row.kind === 'del';

                    // Pair adjacent del/add lines for crisp inline word-level highlighting
                    let counterpartText: string | null = null;
                    if (isDel && parsedDiffRows[idx + 1]?.kind === 'add') {
                      counterpartText = parsedDiffRows[idx + 1].text;
                    } else if (isAdd && parsedDiffRows[idx - 1]?.kind === 'del') {
                      counterpartText = parsedDiffRows[idx - 1].text;
                    }

                    const isMatchRow = Boolean(findPattern && matchingRowIndices.includes(idx));
                    const isFocusedMatchRow =
                      isMatchRow &&
                      matchingRowIndices.length > 0 &&
                      matchingRowIndices[activeMatchIdx % matchingRowIndices.length] === idx;

                    const highlightedLine = !row.text
                      ? ' '
                      : isMatchRow
                      ? renderSearchHighlightedText(row.text, isFocusedMatchRow)
                      : counterpartText !== null && (isAdd || isDel)
                      ? highlightWordChanges(row.text, counterpartText, isAdd ? 'add' : 'del', displayLanguage || 'text')
                      : highlightCode(row.text, displayLanguage || 'text');

                    return (
                      <div
                        key={idx}
                        ref={(el) => {
                          if (isMatchRow) matchRowRefs.current[idx] = el;
                        }}
                        className={`flex items-stretch leading-[20px] text-[12px] font-mono ${
                          isFocusedMatchRow
                            ? 'ring-1 ring-inset ring-amber-400/60 '
                            : ''
                        }${
                          isAdd
                            ? 'bg-emerald-500/[0.14] dark:bg-[#0e2a17]'
                            : isDel
                            ? 'bg-rose-500/[0.14] dark:bg-[#2d1216]'
                            : 'bg-transparent'
                        }`}
                      >
                        <span
                          className={`select-none w-12 pr-3 text-right shrink-0 text-[11px] leading-[20px] tabular-nums bg-white dark:bg-[#090a0f] ${
                            isAdd
                              ? 'text-emerald-700/80 dark:text-zinc-500 border-r-[3px] border-emerald-500'
                              : isDel
                              ? 'text-rose-700/80 dark:text-zinc-500 border-r-[3px] border-rose-500'
                              : 'text-gray-400 dark:text-zinc-600 border-r-[3px] border-transparent'
                          }`}
                        >
                          {isAdd ? row.newLine : isDel ? row.oldLine : row.newLine ?? row.oldLine ?? ''}
                        </span>
                        <code
                          className={`flex-1 pl-3.5 pr-4 py-0 m-0 leading-[20px] text-gray-800 dark:text-gray-100 bg-transparent ${
                            wrapCode ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                          }`}
                          dangerouslySetInnerHTML={{ __html: highlightedLine }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* CODE TAB */}
        {activeTab === 'code' && (
          <div className="flex-1 flex flex-col h-full min-h-0 font-mono text-xs">
            {/* Code toolbar */}
            <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-[#12141c] border-b border-gray-200 dark:border-[#1c202c] select-none shrink-0 text-gray-600 dark:text-gray-400">
              <span className="text-[11px] font-medium font-mono">Syntax: {artifact.language}</span>
              <button
                type="button"
                onClick={() => setWrapCode((w) => !w)}
                className={`text-[11px] px-2 py-0.5 rounded cursor-pointer transition-colors ${
                  wrapCode
                    ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-700 dark:text-sky-400 font-semibold'
                    : 'hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {wrapCode ? 'Wrap: On' : 'Wrap: Off'}
              </button>
            </div>

            {/* Code Editor Body with Line Numbers & Rich Syntax Highlighting */}
            <div className="flex-1 overflow-auto bg-white dark:bg-[#0a0b10] py-3 select-text">
              {findPattern ? (
                <div className="min-w-fit">
                  {codeLines.map((line, i) => {
                    const isMatchRow = matchingRowIndices.includes(i);
                    const isFocusedMatchRow =
                      isMatchRow &&
                      matchingRowIndices.length > 0 &&
                      matchingRowIndices[activeMatchIdx % matchingRowIndices.length] === i;
                    const rendered = isMatchRow
                      ? renderSearchHighlightedText(line, isFocusedMatchRow)
                      : highlightCode(line, artifact.language || 'text') || ' ';
                    return (
                      <div
                        key={i}
                        ref={(el) => {
                          if (isMatchRow) matchRowRefs.current[i] = el;
                        }}
                        className={`flex items-stretch leading-[20px] text-[12px] font-mono ${
                          isFocusedMatchRow ? 'bg-amber-400/10 ring-1 ring-inset ring-amber-400/50' : ''
                        }`}
                      >
                        <span className="select-none w-12 pr-3 text-right shrink-0 text-[11px] leading-[20px] text-gray-400 dark:text-gray-500 border-r border-gray-200 dark:border-[#1c202c]">
                          {i + 1}
                        </span>
                        <code
                          className={`flex-1 pl-3.5 pr-4 leading-[20px] text-gray-800 dark:text-gray-100 ${
                            wrapCode ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                          }`}
                          dangerouslySetInnerHTML={{ __html: rendered }}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 flex">
                  {/* Line Numbers Column */}
                  <div className="select-none pr-4 text-right text-gray-400 dark:text-gray-500 font-mono text-xs border-r border-gray-200 dark:border-[#1c202c] shrink-0">
                    {codeLines.map((_, i) => (
                      <div key={i} className="leading-5">
                        {i + 1}
                      </div>
                    ))}
                  </div>

                  {/* Code Text Content with Rich Prism Syntax Highlighting */}
                  <pre
                    className={`flex-1 pl-4 m-0 font-mono text-xs text-gray-800 dark:text-gray-100 leading-5 outline-none grokki-code-pre ${
                      wrapCode ? 'whitespace-pre-wrap break-all' : 'whitespace-pre'
                    }`}
                  >
                    <code dangerouslySetInnerHTML={{ __html: highlightedCode }} />
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
};

export default ArtifactCanvasPane;
