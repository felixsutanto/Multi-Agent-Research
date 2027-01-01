// A small, safe subset of markdown for the LLM-written report.
//
// The report text comes from an LLM that read scraped web pages, so it is
// treated as untrusted. Nothing here produces HTML strings: the parser returns
// plain data, and React renders it as text, which escapes everything.

export interface ReportSection {
  id: string;
  // null for the text before the first "## " heading; the UI gives it a label
  title: string | null;
  blocks: MarkdownBlock[];
}

export type MarkdownBlock =
  | { kind: 'heading'; level: number; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; items: string[] };

export type InlineToken =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'emphasis'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'citation'; number: number };

const SECTION_HEADING_LEVEL = 2;
const HEADING_PATTERN = /^(#{1,6})\s+(.+)$/;
const LIST_ITEM_PATTERN = /^\s*(?:[-*]|\d+\.)\s+(.+)$/;
// Order matters: **strong** must be tried before *emphasis*.
const INLINE_PATTERN = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[\d+\])/g;

// Splits the report at "## " headings. Text before the first heading, and the
// "# Title" line, go into the first section.
export function splitReportIntoSections(report: string): ReportSection[] {
  const sections: ReportSection[] = [];
  let currentSection = createSection(null, 0);

  for (const block of parseBlocks(report)) {
    const isSectionHeading = block.kind === 'heading' && block.level === SECTION_HEADING_LEVEL;
    if (!isSectionHeading) {
      currentSection.blocks.push(block);
      continue;
    }

    if (currentSection.blocks.length > 0) {
      sections.push(currentSection);
    }
    currentSection = createSection(block.text, sections.length);
  }

  sections.push(currentSection);
  return sections;
}

export function parseBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];

  function flushParagraph(): void {
    if (paragraphLines.length > 0) {
      blocks.push({ kind: 'paragraph', text: paragraphLines.join(' ') });
      paragraphLines = [];
    }
  }

  function flushList(): void {
    if (listItems.length > 0) {
      blocks.push({ kind: 'list', items: listItems });
      listItems = [];
    }
  }

  for (const line of markdown.split('\n')) {
    const headingMatch = HEADING_PATTERN.exec(line);
    const listItemMatch = LIST_ITEM_PATTERN.exec(line);

    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({ kind: 'heading', level: headingMatch[1].length, text: headingMatch[2].trim() });
    } else if (listItemMatch) {
      flushParagraph();
      listItems.push(listItemMatch[1].trim());
    } else if (line.trim() === '') {
      flushParagraph();
      flushList();
    } else {
      flushList();
      paragraphLines.push(line.trim());
    }
  }

  flushParagraph();
  flushList();
  return blocks;
}

export function tokenizeInline(text: string): InlineToken[] {
  return text
    .split(INLINE_PATTERN)
    .filter((part) => part !== '')
    .map(toInlineToken);
}

function toInlineToken(part: string): InlineToken {
  if (part.startsWith('**') && part.endsWith('**')) {
    return { kind: 'strong', text: part.slice(2, -2) };
  }
  if (part.startsWith('*') && part.endsWith('*') && part.length > 1) {
    return { kind: 'emphasis', text: part.slice(1, -1) };
  }
  if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
    return { kind: 'code', text: part.slice(1, -1) };
  }

  const citationMatch = /^\[(\d+)\]$/.exec(part);
  if (citationMatch) {
    return { kind: 'citation', number: Number.parseInt(citationMatch[1], 10) };
  }

  return { kind: 'text', text: part };
}

function createSection(title: string | null, index: number): ReportSection {
  return { id: `section-${index}`, title, blocks: [] };
}
