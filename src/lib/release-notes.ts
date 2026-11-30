export type ReleaseNoteInline =
  | { type: 'text'; text: string }
  | { type: 'strong'; children: ReleaseNoteInline[] }
  | { type: 'em'; children: ReleaseNoteInline[] }
  | { type: 'code'; text: string }
  | { type: 'link'; children: ReleaseNoteInline[]; href: string };

export type ReleaseNoteBlock =
  | { type: 'heading'; level: 1 | 2 | 3; children: ReleaseNoteInline[] }
  | { type: 'paragraph'; children: ReleaseNoteInline[] }
  | { type: 'list'; ordered: boolean; items: ReleaseNoteInline[][] }
  | { type: 'codeblock'; text: string }
  | { type: 'rule' };

function validateSafeHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username !== '' || parsed.password !== '') return null;
    if (!parsed.hostname) return null;
    return parsed.href;
  } catch {
    return null;
  }
}

function pushText(nodes: ReleaseNoteInline[], text: string): void {
  if (!text) return;
  const last = nodes[nodes.length - 1];
  if (last && last.type === 'text') {
    last.text += text;
  } else {
    nodes.push({ type: 'text', text });
  }
}

function findClosingDelimiter(input: string, start: number, delimiter: string): number {
  let i = start;
  while (i < input.length) {
    if (input[i] === '\\' && i + 1 < input.length) {
      i += 2;
      continue;
    }
    if (input[i] === '`') {
      const codeEnd = input.indexOf('`', i + 1);
      if (codeEnd !== -1) {
        i = codeEnd + 1;
        continue;
      }
    }
    if (input.startsWith(delimiter, i)) {
      return i;
    }
    i++;
  }
  return -1;
}

function parseLinkAt(
  input: string,
  start: number,
): { node: ReleaseNoteInline; nextIndex: number } | null {
  // Find closing ']'
  let depth = 1;
  let i = start + 1;
  while (i < input.length && depth > 0) {
    if (input[i] === '\\' && i + 1 < input.length) {
      i += 2;
      continue;
    }
    if (input[i] === '[') depth++;
    else if (input[i] === ']') depth--;
    i++;
  }
  if (depth !== 0) return null;

  const labelEnd = i - 1;
  if (input[i] !== '(') return null;

  const urlStart = i + 1;
  let parenDepth = 1;
  let j = urlStart;
  while (j < input.length && parenDepth > 0) {
    if (input[j] === '\\' && j + 1 < input.length) {
      j += 2;
      continue;
    }
    if (input[j] === '(') parenDepth++;
    else if (input[j] === ')') parenDepth--;
    j++;
  }
  if (parenDepth !== 0) return null;

  const rawLabel = input.slice(start + 1, labelEnd).trim();
  const rawUrl = input.slice(urlStart, j - 1).trim();
  const safeHref = validateSafeHttpsUrl(rawUrl);

  if (!safeHref) {
    return {
      node: { type: 'text', text: rawLabel || input.slice(start, j) },
      nextIndex: j,
    };
  }

  return {
    node: {
      type: 'link',
      children: rawLabel ? parseInline(rawLabel) : [{ type: 'text', text: safeHref }],
      href: safeHref,
    },
    nextIndex: j,
  };
}

function parseAutolinkAt(
  input: string,
  start: number,
): { node: ReleaseNoteInline; nextIndex: number } | null {
  if (!input.startsWith('https://', start)) return null;
  if (start > 0 && /[A-Za-z0-9]/.test(input[start - 1])) return null;

  let end = start;
  while (end < input.length && !/[\s<>"']/.test(input[end])) {
    end++;
  }

  let candidate = input.slice(start, end);
  // Trim trailing sentence punctuation; keep balanced parentheses inside URLs.
  while (candidate.length > 'https://'.length) {
    const last = candidate[candidate.length - 1];
    if (last === '.' || last === ',' || last === ';' || last === ':' || last === '!' || last === '?') {
      candidate = candidate.slice(0, -1);
      end--;
      continue;
    }
    if (last === ')') {
      const opens = (candidate.match(/\(/g) ?? []).length;
      const closes = (candidate.match(/\)/g) ?? []).length;
      if (closes > opens) {
        candidate = candidate.slice(0, -1);
        end--;
        continue;
      }
    }
    break;
  }

  const safeHref = validateSafeHttpsUrl(candidate);
  if (!safeHref) return null;

  return {
    node: { type: 'link', children: [{ type: 'text', text: candidate }], href: safeHref },
    nextIndex: end,
  };
}

function isWordChar(ch: string | undefined): boolean {
  return ch !== undefined && /[A-Za-z0-9]/.test(ch);
}

/** Parse inline Markdown spans (code, links, strong, emphasis) into AST nodes. */
export function parseInline(input: string): ReleaseNoteInline[] {
  const nodes: ReleaseNoteInline[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    // Backslash escape
    if (ch === '\\' && i + 1 < input.length) {
      pushText(nodes, input[i + 1]);
      i += 2;
      continue;
    }

    // Inline code
    if (ch === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1 && end > i + 1) {
        nodes.push({ type: 'code', text: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
      pushText(nodes, ch);
      i++;
      continue;
    }

    // Markdown link [label](url)
    if (ch === '[') {
      const link = parseLinkAt(input, i);
      if (link) {
        if (link.node.type === 'text') {
          pushText(nodes, link.node.text);
        } else {
          nodes.push(link.node);
        }
        i = link.nextIndex;
        continue;
      }
      pushText(nodes, ch);
      i++;
      continue;
    }

    // Bare https:// autolink
    if (ch === 'h' && input.startsWith('https://', i)) {
      const auto = parseAutolinkAt(input, i);
      if (auto) {
        nodes.push(auto.node);
        i = auto.nextIndex;
        continue;
      }
    }

    // Strong (**...** or __...__)
    if ((ch === '*' || ch === '_') && input[i + 1] === ch) {
      const delim = ch + ch;
      const end = findClosingDelimiter(input, i + 2, delim);
      if (end !== -1 && end > i + 2) {
        nodes.push({
          type: 'strong',
          children: parseInline(input.slice(i + 2, end)),
        });
        i = end + 2;
        continue;
      }
      pushText(nodes, delim);
      i += 2;
      continue;
    }

    // Emphasis (*...* or _..._)
    if (ch === '*' || ch === '_') {
      const canOpen = ch === '*' || !isWordChar(input[i - 1]);
      if (canOpen) {
        const end = findClosingDelimiter(input, i + 1, ch);
        const canClose = end !== -1 && (ch === '*' || !isWordChar(input[end + 1]));
        if (canClose && end > i + 1) {
          nodes.push({
            type: 'em',
            children: parseInline(input.slice(i + 1, end)),
          });
          i = end + 1;
          continue;
        }
      }
      pushText(nodes, ch);
      i++;
      continue;
    }

    pushText(nodes, ch);
    i++;
  }

  return nodes;
}

/**
 * Parse release notes Markdown into structured AST blocks.
 * Raw HTML is never interpreted; it remains plain text.
 */
export function parseReleaseNotes(markdown: string): ReleaseNoteBlock[] {
  const normalized = markdown.replace(/\r\n?/g, '\n').trim();
  if (!normalized) return [];

  const lines = normalized.split('\n');
  const blocks: ReleaseNoteBlock[] = [];
  let paragraphLines: string[] = [];
  let listState: { ordered: boolean; items: ReleaseNoteInline[][] } | null = null;
  let fenceLines: string[] | null = null;

  function flushParagraph(): void {
    if (!paragraphLines.length) return;
    blocks.push({
      type: 'paragraph',
      children: parseInline(paragraphLines.join(' ')),
    });
    paragraphLines = [];
  }

  function flushList(): void {
    if (!listState) return;
    blocks.push({
      type: 'list',
      ordered: listState.ordered,
      items: listState.items,
    });
    listState = null;
  }

  for (const line of lines) {
    const trimmed = line.trim();

    if (fenceLines !== null) {
      if (trimmed.startsWith('```')) {
        blocks.push({ type: 'codeblock', text: fenceLines.join('\n') });
        fenceLines = null;
      } else {
        fenceLines.push(line);
      }
      continue;
    }

    if (trimmed.startsWith('```')) {
      flushParagraph();
      flushList();
      fenceLines = [];
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    if (/^(?:[-*_])(?:\s*[-*_]){2,}$/.test(trimmed)) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'rule' });
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      const level = Math.min(3, headingMatch[1].length) as 1 | 2 | 3;
      blocks.push({
        type: 'heading',
        level,
        children: parseInline(headingMatch[2]),
      });
      continue;
    }

    const unorderedMatch = line.match(/^\s*[-*+]\s+(.+)$/);
    if (unorderedMatch) {
      flushParagraph();
      if (listState && listState.ordered) flushList();
      if (!listState) listState = { ordered: false, items: [] };
      listState.items.push(parseInline(unorderedMatch[1].trim()));
      continue;
    }

    const orderedMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (orderedMatch) {
      flushParagraph();
      if (listState && !listState.ordered) flushList();
      if (!listState) listState = { ordered: true, items: [] };
      listState.items.push(parseInline(orderedMatch[1].trim()));
      continue;
    }

    flushList();
    paragraphLines.push(trimmed);
  }

  if (fenceLines !== null && fenceLines.length) {
    blocks.push({ type: 'codeblock', text: fenceLines.join('\n') });
  }
  flushParagraph();
  flushList();

  return blocks;
}
