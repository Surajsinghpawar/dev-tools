export interface TextCountMetrics {
  characters: number;
  charactersNoSpaces: number;
  words: number;
  uniqueWords: number;
  lines: number;
  nonEmptyLines: number;
  sentences: number;
  paragraphs: number;
  utf8Bytes: number;
  readingTimeLabel: string;
  speakingTimeLabel: string;
  topWords: Array<{ word: string; count: number }>;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'be', 'it', 'that', 'this', 'as',
]);

function formatDurationMinutes(minutes: number): string {
  if (minutes <= 0) return '0s';
  const secs = Math.max(1, Math.round(minutes * 60));
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return s ? `${m}m ${s}s` : `${m}m`;
}

export function analyzeTextMetrics(text: string, excludeStopWords = true): TextCountMetrics {
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const utf8Bytes = new TextEncoder().encode(text).length;

  const linesArr = text ? text.replace(/\r\n?/g, '\n').split('\n') : [];
  const lines = linesArr.length;
  const nonEmptyLines = linesArr.filter(l => l.trim().length > 0).length;

  const wordTokens = text.toLowerCase().match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [];
  const words = wordTokens.length;
  const freq = new Map<string, number>();
  const distinct = new Set<string>();
  for (const w of wordTokens) {
    distinct.add(w);
    if (excludeStopWords && STOP_WORDS.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }
  const topWords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  const sentences = text.trim()
    ? text.split(/[.!?]+(?:\s|$)/).filter(s => s.trim().length > 0).length
    : 0;
  const paragraphs = text.trim()
    ? text.replace(/\r\n?/g, '\n').split(/\n\s*\n/).filter(p => p.trim().length > 0).length
    : 0;

  return {
    characters,
    charactersNoSpaces,
    words,
    uniqueWords: distinct.size,
    lines,
    nonEmptyLines,
    sentences,
    paragraphs,
    utf8Bytes,
    readingTimeLabel: formatDurationMinutes(words / 225),
    speakingTimeLabel: formatDurationMinutes(words / 135),
    topWords,
  };
}
