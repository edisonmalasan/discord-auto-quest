import { describe, expect, it } from 'vitest';
import { parseReleaseNotes } from './release-notes';

const restrictedScheme = ['java', 'scr', 'ipt', ':'].join('');

describe('parseReleaseNotes', () => {
  it('returns an empty list for empty or whitespace-only input', () => {
    expect(parseReleaseNotes('')).toEqual([]);
    expect(parseReleaseNotes('   \n\t\r\n  ')).toEqual([]);
  });

  it('parses headings, paragraphs, rules, and ordered/unordered lists', () => {
    const md = [
      '# Release 1.5.0',
      '',
      '## Highlights',
      '',
      '### Fixes',
      '',
      'A short summary',
      'across two lines.',
      '',
      '---',
      '',
      '- First bullet',
      '* Second bullet',
      '',
      '1. First step',
      '2) Second step',
    ].join('\n');

    expect(parseReleaseNotes(md)).toEqual([
      { type: 'heading', level: 1, children: [{ type: 'text', text: 'Release 1.5.0' }] },
      { type: 'heading', level: 2, children: [{ type: 'text', text: 'Highlights' }] },
      { type: 'heading', level: 3, children: [{ type: 'text', text: 'Fixes' }] },
      { type: 'paragraph', children: [{ type: 'text', text: 'A short summary across two lines.' }] },
      { type: 'rule' },
      {
        type: 'list',
        ordered: false,
        items: [
          [{ type: 'text', text: 'First bullet' }],
          [{ type: 'text', text: 'Second bullet' }],
        ],
      },
      {
        type: 'list',
        ordered: true,
        items: [
          [{ type: 'text', text: 'First step' }],
          [{ type: 'text', text: 'Second step' }],
        ],
      },
    ]);
  });

  it('parses bold, italic, inline code, and safe HTTPS links', () => {
    const md =
      'Added **bold**, *italic*, `npm run build`, and [notes](https://github.com/edisonmalasan/discord-auto-quest/releases).';

    expect(parseReleaseNotes(md)).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Added ' },
          { type: 'strong', children: [{ type: 'text', text: 'bold' }] },
          { type: 'text', text: ', ' },
          { type: 'em', children: [{ type: 'text', text: 'italic' }] },
          { type: 'text', text: ', ' },
          { type: 'code', text: 'npm run build' },
          { type: 'text', text: ', and ' },
          {
            type: 'link',
            children: [{ type: 'text', text: 'notes' }],
            href: 'https://github.com/edisonmalasan/discord-auto-quest/releases',
          },
          { type: 'text', text: '.' },
        ],
      },
    ]);
  });

  it('handles autolinks with balanced parentheses and trailing punctuation', () => {
    const md = 'See https://example.com/docs/item_(v2).';
    expect(parseReleaseNotes(md)).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'See ' },
          {
            type: 'link',
            children: [{ type: 'text', text: 'https://example.com/docs/item_(v2)' }],
            href: 'https://example.com/docs/item_(v2)',
          },
          { type: 'text', text: '.' },
        ],
      },
    ]);
  });

  it('rejects unsafe URL schemes and credentialed URLs as plain text', () => {
    const md = [
      `[bad1](${restrictedScheme}alert(1))`,
      '[bad2](http://example.com/insecure)',
      '[bad3](data:text/html,hello)',
      '[bad4](https://user:pass@example.com/secret)',
      '[bad5](not a url)',
    ].join(' ');

    const blocks = parseReleaseNotes(md);
    expect(blocks).toHaveLength(1);
    const para = blocks[0];
    expect(para.type).toBe('paragraph');
    if (para.type === 'paragraph') {
      expect(para.children.every((node) => node.type === 'text')).toBe(true);
    }
  });

  it('keeps raw HTML tags as literal text and handles unclosed markers gracefully', () => {
    const md = '<img src=x onerror=alert(1)> **unclosed *em `code [link](unclosed';
    const blocks = parseReleaseNotes(md);
    expect(blocks).toEqual([
      {
        type: 'paragraph',
        children: [{ type: 'text', text: md }],
      },
    ]);
  });

  it('does not italicize underscores inside snake_case identifiers', () => {
    const blocks = parseReleaseNotes('Updated check_for_updates and set_notification_preferences.');
    expect(blocks).toEqual([
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Updated check_for_updates and set_notification_preferences.' },
        ],
      },
    ]);
  });

  it('parses nested inline formatting in link labels, preserves trailing # in headings, and supports fenced code blocks', () => {
    const md = [
      '## Support for C#',
      '',
      'Upgrade to [**v1.5.0**](https://example.com/v150) or [`nightly`](https://example.com/nightly).',
      '',
      '```sh',
      'npm run build',
      '```',
    ].join('\n');

    expect(parseReleaseNotes(md)).toEqual([
      { type: 'heading', level: 2, children: [{ type: 'text', text: 'Support for C#' }] },
      {
        type: 'paragraph',
        children: [
          { type: 'text', text: 'Upgrade to ' },
          {
            type: 'link',
            children: [{ type: 'strong', children: [{ type: 'text', text: 'v1.5.0' }] }],
            href: 'https://example.com/v150',
          },
          { type: 'text', text: ' or ' },
          {
            type: 'link',
            children: [{ type: 'code', text: 'nightly' }],
            href: 'https://example.com/nightly',
          },
          { type: 'text', text: '.' },
        ],
      },
      { type: 'codeblock', text: 'npm run build' },
    ]);
  });
});
