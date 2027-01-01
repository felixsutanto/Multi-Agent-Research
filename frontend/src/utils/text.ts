const WORDS_PER_MINUTE = 200;
const ELLIPSIS = '...';

export function countWords(text: string): number {
  const trimmedText = text.trim();
  if (trimmedText === '') {
    return 0;
  }

  return trimmedText.split(/\s+/).length;
}

export function calculateReadingMinutes(text: string): number {
  return Math.max(1, Math.ceil(countWords(text) / WORDS_PER_MINUTE));
}

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength)}${ELLIPSIS}`;
}

export function toPercent(score: number): number {
  return Math.round(score * 100);
}

// Drops markdown syntax so a report can be previewed as one plain line.
export function toPlainText(markdown: string): string {
  return markdown
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// "https://www.example.com/a/b" -> "example.com"
export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
