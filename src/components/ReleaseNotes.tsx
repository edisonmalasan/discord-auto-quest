import { Fragment, type ReactNode } from 'react';
import { openUrl } from '@tauri-apps/plugin-opener';
import { toAppError } from '../lib/ipc';
import {
  parseReleaseNotes,
  type ReleaseNoteBlock,
  type ReleaseNoteInline,
} from '../lib/release-notes';

interface ReleaseNotesProps {
  notes: string;
  onLinkError?: (message: string) => void;
}

function renderInlines(
  nodes: ReleaseNoteInline[],
  onLinkError?: (message: string) => void,
  insideLink = false,
): ReactNode[] {
  return nodes.map((node, index) => {
    switch (node.type) {
      case 'text':
        return <Fragment key={index}>{node.text}</Fragment>;
      case 'strong':
        return <strong key={index}>{renderInlines(node.children, onLinkError, insideLink)}</strong>;
      case 'em':
        return <em key={index}>{renderInlines(node.children, onLinkError, insideLink)}</em>;
      case 'code':
        return <code key={index}>{node.text}</code>;
      case 'link':
        if (insideLink) {
          return <Fragment key={index}>{renderInlines(node.children, onLinkError, true)}</Fragment>;
        }
        return (
          <a
            key={index}
            href={node.href}
            target="_blank"
            rel="noreferrer noopener"
            onClick={(event) => {
              event.preventDefault();
              void openUrl(node.href).catch((failure) => {
                onLinkError?.(toAppError(failure).message);
              });
            }}
          >
            {renderInlines(node.children, onLinkError, true)}
          </a>
        );
    }
  });
}

function renderBlock(
  block: ReleaseNoteBlock,
  index: number,
  onLinkError?: (message: string) => void,
): ReactNode {
  switch (block.type) {
    case 'heading':
      if (block.level === 3) {
        return <h5 key={index}>{renderInlines(block.children, onLinkError)}</h5>;
      }
      return <h4 key={index}>{renderInlines(block.children, onLinkError)}</h4>;
    case 'paragraph':
      return <p key={index}>{renderInlines(block.children, onLinkError)}</p>;
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag key={index}>
          {block.items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInlines(item, onLinkError)}</li>
          ))}
        </Tag>
      );
    }
    case 'codeblock':
      return (
        <pre key={index}>
          <code>{block.text}</code>
        </pre>
      );
    case 'rule':
      return <hr key={index} />;
  }
}

/** Render parsed release notes as structured HTML with safe HTTPS links. */
export function ReleaseNotes({ notes, onLinkError }: ReleaseNotesProps) {
  const blocks = parseReleaseNotes(notes);
  if (!blocks.length) return null;

  return (
    <div className="release-notes">
      {blocks.map((block, index) => renderBlock(block, index, onLinkError))}
    </div>
  );
}
