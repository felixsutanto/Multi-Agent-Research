import type { ReactNode } from 'react';
import type { Citation } from '@/types/research';
import { tokenizeInline, type InlineToken, type MarkdownBlock } from '@/utils/markdown';
import { isSafeUrl } from '@/utils/url';

interface MarkdownContentProps {
  blocks: MarkdownBlock[];
  citations: Citation[];
}

// Renders parsed markdown as React elements. Text always goes through React,
// which escapes it, so LLM output can never inject HTML or scripts.
export function MarkdownContent({ blocks, citations }: MarkdownContentProps): ReactNode {
  return (
    <div className="mt-3 max-w-[68ch] space-y-4 font-serif text-reading text-ink">
      {blocks.map((block, index) => (
        <MarkdownBlockView key={index} block={block} citations={citations} />
      ))}
    </div>
  );
}

interface MarkdownBlockViewProps {
  block: MarkdownBlock;
  citations: Citation[];
}

function MarkdownBlockView({ block, citations }: MarkdownBlockViewProps): ReactNode {
  switch (block.kind) {
    case 'heading':
      return (
        <h4 className="pt-2 font-sans text-base font-semibold text-ink">
          <InlineText text={block.text} citations={citations} />
        </h4>
      );
    case 'paragraph':
      return (
        <p>
          <InlineText text={block.text} citations={citations} />
        </p>
      );
    case 'list':
      return (
        <ul className="list-disc space-y-1.5 pl-6 marker:text-ink-faint">
          {block.items.map((item, index) => (
            <li key={index}>
              <InlineText text={item} citations={citations} />
            </li>
          ))}
        </ul>
      );
    default: {
      const exhaustiveCheck: never = block;
      throw new Error(`Unknown markdown block: ${JSON.stringify(exhaustiveCheck)}`);
    }
  }
}

interface InlineTextProps {
  text: string;
  citations: Citation[];
}

function InlineText({ text, citations }: InlineTextProps): ReactNode {
  return tokenizeInline(text).map((token, index) => (
    <InlineTokenView key={index} token={token} citations={citations} />
  ));
}

interface InlineTokenViewProps {
  token: InlineToken;
  citations: Citation[];
}

function InlineTokenView({ token, citations }: InlineTokenViewProps): ReactNode {
  switch (token.kind) {
    case 'text':
      return token.text;
    case 'strong':
      return <strong className="font-semibold">{token.text}</strong>;
    case 'emphasis':
      return <em>{token.text}</em>;
    case 'code':
      return <code className="rounded-xs bg-sunken px-1 py-0.5 font-mono text-[0.85em]">{token.text}</code>;
    case 'citation':
      return <CitationLink number={token.number} citations={citations} />;
    default: {
      const exhaustiveCheck: never = token;
      throw new Error(`Unknown inline token: ${JSON.stringify(exhaustiveCheck)}`);
    }
  }
}

interface CitationLinkProps {
  number: number;
  citations: Citation[];
}

function CitationLink({ number, citations }: CitationLinkProps): ReactNode {
  const citation = citations.find((candidate) => candidate.id === number);
  if (citation === undefined || !isSafeUrl(citation.url)) {
    return `[${number}]`;
  }

  return (
    <a
      href={citation.url}
      target="_blank"
      rel="noopener noreferrer"
      title={citation.title}
      aria-label={`[${number}] ${citation.title}`}
      className="mx-0.5 rounded-xs bg-mark px-1 align-[0.15em] font-mono text-[0.75em] font-medium text-mark-ink no-underline hover:outline hover:outline-1 hover:outline-mark-ink"
    >
      {number}
    </a>
  );
}
