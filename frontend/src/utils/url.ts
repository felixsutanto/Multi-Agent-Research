// Source URLs come from web search results. Only http(s) URLs are rendered as
// links, so a "javascript:" URL in a result can never run in the page.
export function isSafeUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
}
