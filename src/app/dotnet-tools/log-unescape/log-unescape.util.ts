export type LogToolMode =
  | 'unescape'
  | 'escape-json'
  | 'escape-csharp'
  | 'escape-csharp-verbatim'
  | 'escape-csharp-raw'
  | 'escape-java'
  | 'escape-sql'
  | 'escape-regex';

export interface LogProcessOptions {
  collapseFrameworkFrames?: boolean;
}

export interface FormattedStackResult {
  output: string;
  frameCount: number;
  collapsedCount: number;
  extractedJsonFields: Array<{ key: string; value: string }>;
}

const FRAMEWORK_FRAME_RE = /^\s*at\s+(?:org\.springframework\.|org\.apache\.(?:catalina|coyote|tomcat)\.|org\.hibernate\.|java\.(?:base|sql|lang\.reflect)\/|jdk\.internal\.|sun\.reflect\.|com\.zaxxer\.hikari\.|reactor\.core\.|io\.netty\.|System\.|Microsoft\.)/;

export function unescapeEscapedText(raw: string): string {
  return raw
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, '\t')
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\\/g, '\\');
}

function collectLogFields(obj: Record<string, unknown>): Array<{ key: string; value: string }> {
  const out: Array<{ key: string; value: string }> = [];
  const candidates: Array<[string, string[]]> = [
    ['Timestamp', ['Timestamp', '@t', '@timestamp', 'timestamp', 'time']],
    ['Level', ['Level', '@l', 'level', 'severity']],
    ['Logger', ['logger_name', 'logger', 'SourceContext', 'thread_name']],
    ['TraceId', ['TraceId', '@tr', 'traceId', 'trace_id', 'spanId', 'OperationId']],
    ['Message', ['RenderedMessage', '@m', '@mt', 'Message', 'message', 'msg']],
    ['Exception', ['Exception', '@x', 'exception', 'stack_trace', 'stackTrace', 'throwable', 'error']],
  ];
  for (const [label, keys] of candidates) {
    for (const k of keys) {
      if (Object.hasOwn(obj, k) && obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
        out.push({
          key: label,
          value: typeof obj[k] === 'string' ? unescapeEscapedText(obj[k] as string) : JSON.stringify(obj[k], null, 2),
        });
        break;
      }
    }
  }
  return out;
}

function foldFrameworkFrames(lines: string[]): { lines: string[]; collapsedCount: number } {
  const out: string[] = [];
  let hiddenRun = 0;
  let totalCollapsed = 0;

  const flushHidden = () => {
    if (hiddenRun > 0) {
      out.push(`   ... (${hiddenRun} framework / JDK frames folded)`);
      totalCollapsed += hiddenRun;
      hiddenRun = 0;
    }
  };

  for (const line of lines) {
    if (FRAMEWORK_FRAME_RE.test(line)) {
      hiddenRun++;
    } else {
      flushHidden();
      out.push(line);
    }
  }
  flushHidden();
  return { lines: out, collapsedCount: totalCollapsed };
}

/** Unescapes JSON/Serilog/Spring logs & stack traces or escapes text for JSON/C# literals. */
export function processLogOrString(
  raw: string,
  mode: LogToolMode,
  options?: LogProcessOptions
): FormattedStackResult {
  if (!raw.trim()) return { output: '', frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };

  if (mode === 'escape-json') {
    return { output: JSON.stringify(raw), frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  if (mode === 'escape-csharp' || mode === 'escape-java') {
    const escaped = raw
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\r/g, '\\r')
      .replace(/\n/g, '\\n')
      .replace(/\t/g, '\\t');
    return { output: `"${escaped}"`, frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  if (mode === 'escape-csharp-verbatim') {
    return { output: `@"${raw.replace(/"/g, '""')}"`, frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  if (mode === 'escape-csharp-raw') {
    let maxQuotes = 2;
    const runs = raw.match(/"+/g);
    if (runs) {
      for (const r of runs) if (r.length > maxQuotes) maxQuotes = r.length;
    }
    const fence = '"'.repeat(Math.max(3, maxQuotes + 1));
    return { output: `${fence}\n${raw}\n${fence}`, frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  if (mode === 'escape-sql') {
    return { output: `'${raw.replace(/'/g, "''")}'`, frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  if (mode === 'escape-regex') {
    return { output: raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), frameCount: 0, collapsedCount: 0, extractedJsonFields: [] };
  }

  const trimmed = raw.trim();
  const extractedJsonFields: Array<{ key: string; value: string }> = [];
  let text = trimmed;

  if (trimmed.startsWith('@"') && trimmed.endsWith('"') && trimmed.length >= 3) {
    text = trimmed.slice(2, -1).replace(/""/g, '"');
  } else if (/^"{3,}/.test(trimmed) && trimmed.endsWith('"'.repeat(trimmed.match(/^"+/)?.[0].length ?? 3))) {
    const fence = trimmed.match(/^"+/)?.[0] ?? '"""';
    text = trimmed.slice(fence.length, -fence.length).replace(/^\r?\n/, '').replace(/\r?\n$/, '');
  } else if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    text = trimmed.slice(1, -1).replace(/''/g, "'");
  } else if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      const unquoted = JSON.parse(trimmed);
      if (typeof unquoted === 'string') {
        text = unquoted;
      }
    } catch {
      text = unescapeEscapedText(trimmed);
    }
  } else if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed);
      if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
        const fields = collectLogFields(obj as Record<string, unknown>);
        extractedJsonFields.push(...fields);
        const sections = fields.map(f => `[${f.key}]\n${f.value}`);
        text = sections.length ? sections.join('\n\n') : JSON.stringify(obj, null, 2);
      }
    } catch {
      text = unescapeEscapedText(trimmed);
    }
  } else {
    text = unescapeEscapedText(trimmed);
  }

  let normalized = text.replace(/\r\n?/g, '\n');
  const frameMatches = normalized.match(/^\s*at\s+.+$/gm);
  let collapsedCount = 0;

  if (options?.collapseFrameworkFrames) {
    const folded = foldFrameworkFrames(normalized.split('\n'));
    normalized = folded.lines.join('\n');
    collapsedCount = folded.collapsedCount;
  }

  return {
    output: normalized,
    frameCount: frameMatches?.length ?? 0,
    collapsedCount,
    extractedJsonFields,
  };
}
